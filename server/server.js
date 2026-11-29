import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import mime from "mime";
import fetch from "node-fetch";
import { StringDecoder } from "string_decoder";

const Request = globalThis.Request || fetch.Request;
const Response = globalThis.Response || fetch.Response;

import FromWhatWGReadableStream from "./private/streams/fromreadable.js";

import { App } from "../app.js";
import {
  IndexController,
  FeedController,
  SleepController,
  WeeController,
  PoopController,
} from "../controllers/_.js";
import {
  IndexView,
  FeedView,
  SleepView,
  WeeView,
  PoopView,
} from "../views/_.js";
import { Log, Feed, Sleep, Wee, Poop } from "../models/_.js";

import { StaticController } from "../controllers/server/static.js";
import { NotFoundException } from "../controllers/exception/notfound.js";

export const app = new App();

app.registerRoute(
  IndexController.route,
  new IndexController(new IndexView(), Log),
);
app.registerRoute(
  FeedController.route,
  new FeedController(new FeedView(), Feed),
);
app.registerRoute(
  SleepController.route,
  new SleepController(new SleepView(), Sleep),
);
app.registerRoute(
  PoopController.route,
  new PoopController(new PoopView(), Poop),
);
app.registerRoute(WeeController.route, new WeeController(new WeeView(), Wee));
app.registerRoute(
  StaticController.route,
  new StaticController(["./build/client/"]),
);

const render = async (url, request, res) => {
  const controller = app.resolve(url);
  const view = controller.getView(url, request);

  if (!view) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  try {
    const output = await view;
    if (
      output instanceof Response ||
      (output && typeof output.status === "number" && output.headers)
    ) {
      const headers = Object.fromEntries(output.headers.entries());
      const body = Buffer.from(await output.arrayBuffer());
      res.writeHead(output.status, headers);
      res.end(body);
    } else if (typeof output === "string" || output instanceof Buffer) {
      res.writeHead(200, {
        "Content-Type":
          mime.getType(url.pathname) || "text/html; charset=utf-8",
      });
      res.end(output);
    } else if (output && typeof output.getReader === "function") {
      res.writeHead(200, {
        "Content-Type":
          mime.getType(url.pathname) || "text/html; charset=utf-8",
      });
      res.flushHeaders();
      const stream = new FromWhatWGReadableStream({}, output);
      stream.pipe(res, { end: true });
    } else {
      // Sometimes the output doesn't exist.
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
    }
  } catch (ex) {
    if (ex instanceof NotFoundException) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(ex.toString());
    } else {
      console.error(ex);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      }
      res.end("Internal Server Error");
    }
  }
};

export const createServer = () =>
  http.createServer((req, res) => {
    const { method, headers } = req;
    const host = req.headers.host || "localhost";
    const url = new URL(req.url, `http://${host}`);

    if (method === "POST" || method === "PUT") {
      const decoder = new StringDecoder("utf-8");
      let buffer = "";
      // Parse the input data.
      req.on("data", (chunk) => {
        buffer += decoder.write(chunk);
      });

      req.on("end", () => {
        buffer += decoder.end();
        const request = new Request(url, {
          method,
          headers,
          body: buffer,
        });
        render(url, request, res);
      });
    } else {
      const request = new Request(url, {
        method,
        headers,
      });
      render(url, request, res);
    }
  });

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const server = createServer();
  const port = process.env.PORT || 8080;

  server.listen(port, () => {
    console.log(`Server running at on ${port}`);
  });
}
