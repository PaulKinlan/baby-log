import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { App } from "../app.js";
import { FeedController } from "../controllers/feed.js";
import { PoopController } from "../controllers/poop.js";
import { NotFoundController } from "../controllers/notfound.js";
import { NotFoundException } from "../controllers/exception/notfound.js";
import { StaticController } from "../controllers/server/static.js";
import { FeedView } from "../views/feed.js";
import { PoopView } from "../views/poop.js";
import { Feed } from "../models/feed.js";
import { Poop } from "../models/poop.js";

const makePostRequest = (url, params) => {
  const body = new URLSearchParams(params).toString();
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
};

describe("App routing", () => {
  it("resolves registered routes and falls back to NotFoundController", () => {
    const app = new App();
    const feedController = new FeedController(new FeedView(), Feed);
    app.registerRoute(FeedController.route, feedController);

    assert.equal(
      app.resolve(new URL("http://localhost/feeds")),
      feedController,
    );
    assert.ok(
      app.resolve(new URL("http://localhost/unknown-route")) instanceof
        NotFoundController,
    );
  });
});

describe("BaseController", () => {
  it("get renders gracefully with notFound when item does not exist (#19)", async () => {
    class MissingPoopModel extends Poop {
      static async get() {
        return undefined;
      }
    }

    const controller = new PoopController(new PoopView(), MissingPoopModel);
    const stream = await controller.get(
      new URL("http://localhost/poops/999/"),
      "999",
    );
    const htmlOut = await new Response(stream).text();
    assert.match(htmlOut, /name="data-loaded"/);
  });
});

describe("DurationController validation (#37)", () => {
  const makeModelClass = () => {
    const saved = [];
    class MockFeed extends Feed {
      static async get(id) {
        if (id === 42) {
          return new MockFeed({
            id: 42,
            startTime: new Date("2023-05-09T10:00"),
          });
        }
        return undefined;
      }
      async put() {
        saved.push(this);
        return this;
      }
    }
    return { MockFeed, saved };
  };

  it("rejects endTime before startTime on POST and does not save", async () => {
    const { MockFeed, saved } = makeModelClass();
    const controller = new FeedController(new FeedView(), MockFeed);

    const res = await controller.post(
      new URL("http://localhost/feeds"),
      makePostRequest("http://localhost/feeds", {
        "return-url": "/feeds",
        startDate: "2023-05-09",
        startTime: "10:30",
        endDate: "2023-05-09",
        endTime: "10:00",
      }),
    );

    assert.ok(res instanceof Response);
    assert.equal(res.status, 400);
    assert.equal(saved.length, 0);
    assert.match(await res.text(), /End time cannot be before start time/i);
  });

  it("rejects endDate before startDate on PUT and does not save", async () => {
    const { MockFeed, saved } = makeModelClass();
    const controller = new FeedController(new FeedView(), MockFeed);

    const res = await controller.put(
      new URL("http://localhost/feeds/42/edit"),
      "42",
      makePostRequest("http://localhost/feeds/42/edit", {
        "return-url": "/feeds",
        startDate: "2023-05-09",
        startTime: "10:00",
        endDate: "2023-05-08",
        endTime: "23:00",
      }),
    );

    assert.equal(res.status, 400);
    assert.equal(saved.length, 0);
  });

  it("rejects partial endDate without endTime", async () => {
    const { MockFeed, saved } = makeModelClass();
    const controller = new FeedController(new FeedView(), MockFeed);

    const res = await controller.post(
      new URL("http://localhost/feeds"),
      makePostRequest("http://localhost/feeds", {
        "return-url": "/feeds",
        startDate: "2023-05-09",
        startTime: "10:00",
        endDate: "2023-05-09",
        endTime: "",
      }),
    );

    assert.equal(res.status, 400);
    assert.equal(saved.length, 0);
  });

  it("throws NotFoundException on PUT for missing record", async () => {
    const { MockFeed } = makeModelClass();
    const controller = new FeedController(new FeedView(), MockFeed);

    await assert.rejects(
      () =>
        controller.put(
          new URL("http://localhost/feeds/999/edit"),
          "999",
          makePostRequest("http://localhost/feeds/999/edit", {
            startDate: "2023-05-09",
            startTime: "10:00",
          }),
        ),
      NotFoundException,
    );
  });

  it("accepts overnight durations and ongoing durations and returns 302 redirect", async () => {
    const { MockFeed, saved } = makeModelClass();
    const controller = new FeedController(new FeedView(), MockFeed);

    const overnight = await controller.post(
      new URL("http://localhost/feeds"),
      makePostRequest("http://localhost/feeds", {
        "return-url": "/feeds",
        startDate: "2023-05-09",
        startTime: "22:00",
        endDate: "2023-05-10",
        endTime: "06:00",
      }),
    );
    assert.equal(overnight.status, 302);
    assert.equal(overnight.headers.get("location"), "/feeds");
    assert.equal(saved.length, 1);
    assert.ok(saved[0].endTime > saved[0].startTime);

    const ongoing = await controller.post(
      new URL("http://localhost/feeds"),
      makePostRequest("http://localhost/feeds", {
        "return-url": "/",
        startDate: "2023-05-09",
        startTime: "12:00",
        endDate: "",
        endTime: "",
      }),
    );
    assert.equal(ongoing.status, 302);
    assert.equal(ongoing.headers.get("location"), "/");
    assert.equal(saved.length, 2);
    assert.equal(saved[1].endTime, undefined);
  });
});

describe("StaticController path safety", () => {
  it("prevents directory traversal outside static roots", async () => {
    const staticController = new StaticController(["./client/"]);
    const normalizedResult = await staticController.get(
      new URL("http://localhost/../package.json"),
    );
    assert.equal(normalizedResult, undefined);

    const rawTraversalResult = await staticController.get({
      pathname: "/../package.json",
    });
    assert.equal(rawTraversalResult, undefined);
  });
});
