import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { createServer } from "../server/server.js";

describe("HTTP Server integration", () => {
  let server;
  let baseUrl;

  before(async () => {
    server = createServer();
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("serves index page with accessible header and footer nav", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /<h2>All<\/h2>/);
    assert.match(html, /href="#remove-nav"[^>]*title="Close"/);
  });

  it("serves poop new form with yellowish default color (#55)", async () => {
    const res = await fetch(`${baseUrl}/poops/new`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /value="#d4a017"/);
  });

  it("handles missing items in GET /wees/999/ and GET /feeds/999/ without crashing (#19)", async () => {
    const weeRes = await fetch(`${baseUrl}/wees/999/`);
    assert.equal(weeRes.status, 200);
    const weeHtml = await weeRes.text();
    assert.match(weeHtml, /<h2>Wee<\/h2>/);
    assert.match(weeHtml, /name="data-loaded"/);

    const feedRes = await fetch(`${baseUrl}/feeds/999/`);
    assert.equal(feedRes.status, 200);
    const feedHtml = await feedRes.text();
    assert.match(feedHtml, /<h2>Feed<\/h2>/);
    assert.match(feedHtml, /name="data-loaded"/);
  });

  it("validates POST /feeds endTime against startTime (#37)", async () => {
    const invalidRes = await fetch(`${baseUrl}/feeds`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        "return-url": "/feeds",
        startDate: "2023-05-09",
        startTime: "15:00",
        endDate: "2023-05-09",
        endTime: "14:00",
      }).toString(),
      redirect: "manual",
    });
    assert.equal(invalidRes.status, 400);
    assert.match(
      await invalidRes.text(),
      /End time cannot be before start time/,
    );

    const validRes = await fetch(`${baseUrl}/feeds`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        "return-url": "/feeds",
        startDate: "2023-05-09",
        startTime: "14:00",
        endDate: "2023-05-09",
        endTime: "14:30",
      }).toString(),
      redirect: "manual",
    });
    assert.equal(validRes.status, 302);
    assert.equal(validRes.headers.get("location"), "/feeds");
  });

  it("serves built CSS and blocks traversal / missing routes with 404", async () => {
    const cssRes = await fetch(`${baseUrl}/styles/main.css`);
    assert.equal(cssRes.status, 200);
    const css = await cssRes.text();
    assert.match(css, /footer\s*>\s*a\[href~="#remove-nav"\]/);

    const traversalRes = await fetch(`${baseUrl}/../package.json`);
    assert.equal(traversalRes.status, 404);

    const missingRes = await fetch(`${baseUrl}/missing-asset.txt`);
    assert.equal(missingRes.status, 404);
  });
});
