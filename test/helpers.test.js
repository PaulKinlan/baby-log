import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { correctISOTime, getDate, getTime } from "../views/helpers/timezone.js";
import { aggregate } from "../views/helpers/aggregate.js";
import html from "../views/lib/florawg.js";
import { Feed } from "../models/feed.js";
import { Poop } from "../models/poop.js";

const renderToString = async (streamOrPromise) => {
  const stream = await streamOrPromise;
  return new Response(stream).text();
};

describe("Timezone helpers", () => {
  it("formats dates and times cleanly and ignores invalid/empty inputs", () => {
    assert.equal(correctISOTime(undefined), undefined);
    assert.equal(correctISOTime(new Date("invalid")), undefined);
    assert.equal(getDate(undefined), undefined);
    assert.equal(getDate(new Date("invalid")), undefined);
    assert.equal(getTime(undefined), undefined);
    assert.equal(getTime(new Date("invalid")), undefined);

    const local = new Date(2023, 4, 9, 7, 5, 0);
    assert.equal(getDate(local), "2023-05-09");
    assert.equal(getTime(local), "07:05");

    const isoLocal = correctISOTime(local);
    assert.match(isoLocal, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    assert.equal(getDate(isoLocal), "2023-05-09");
    assert.equal(getTime(isoLocal), "07:05");
  });
});

describe("Aggregate helper", () => {
  it("renders accessible edit/delete controls (#34) and delete confirmation metadata (#33)", async () => {
    const items = [
      new Feed({
        id: 11,
        startTime: new Date("2023-05-09T09:00:00Z"),
        endTime: new Date("2023-05-09T09:30:00Z"),
      }),
      new Poop({
        id: 12,
        startTime: new Date("2023-05-09T10:15:00Z"),
      }),
    ];

    const rendered = await renderToString(
      html`${aggregate(items, { referrer: "/" })}`,
    );

    assert.match(rendered, /href="\/feeds\/11\/edit"/);
    assert.match(rendered, /aria-label="Edit feed/);
    assert.match(rendered, /title="Edit feed/);
    assert.match(rendered, /title="Delete feed"/);
    assert.match(rendered, /aria-label="Delete feed \(/);
    assert.match(
      rendered,
      /data-confirm="Are you sure you want to delete this feed\?"/,
    );
    assert.match(
      rendered,
      /data-confirm="Are you sure you want to delete this poop\?"/,
    );
    // All images inside aggregate rows have explicit alt attributes (#34)
    const imgTags = rendered.match(/<img\b[^>]*>/g) || [];
    assert.ok(imgTags.length >= 4);
    for (const img of imgTags) {
      assert.match(img, /\balt="/);
    }
  });
});
