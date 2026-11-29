import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { Log } from "../models/log.js";
import { Feed } from "../models/feed.js";
import { Sleep } from "../models/sleep.js";
import { Wee } from "../models/wee.js";
import { Poop, DEFAULT_POOP_COLOR } from "../models/poop.js";

describe("Models", () => {
  it("Log tracks startTime, endTime, notes, and duration", () => {
    const start = new Date("2023-01-01T10:00:00Z");
    const end = new Date("2023-01-01T10:45:00Z");
    const log = new Log({
      id: 7,
      startTime: start,
      endTime: end,
      type: "feed",
      notes: "Took 120ml",
      isDuration: true,
    });

    assert.equal(log.id, 7);
    assert.equal(log.hasFinished, true);
    assert.equal(log.duration, 45 * 60 * 1000);
    assert.equal(log.notes, "Took 120ml");
    assert.equal(log.isDuration, true);
  });

  it("Log reports unfinished duration against current time", () => {
    const start = new Date(Date.now() - 5000);
    const log = new Log({ startTime: start, isDuration: true });

    assert.equal(log.hasFinished, false);
    assert.ok(log.duration >= 4500);
  });

  it("Feed and Sleep default isDuration to true and set type", () => {
    const feed = new Feed({ startTime: "2023-01-01T10:00:00Z" });
    const sleep = new Sleep({ startTime: "2023-01-01T12:00:00Z" });

    assert.equal(feed.type, "feed");
    assert.equal(feed.isDuration, true);
    assert.equal(sleep.type, "sleep");
    assert.equal(sleep.isDuration, true);
  });

  it("Wee sets type to wee and isDuration to false", () => {
    const wee = new Wee({ startTime: "2023-01-01T11:00:00Z" });

    assert.equal(wee.type, "wee");
    assert.equal(wee.isDuration, false);
  });

  it("Poop defaults colour to yellowish DEFAULT_POOP_COLOR (#55)", () => {
    const defaultPoop = new Poop({ startTime: "2023-01-01T11:00:00Z" });
    assert.equal(defaultPoop.type, "poop");
    assert.equal(defaultPoop.color, DEFAULT_POOP_COLOR);
    assert.match(defaultPoop.color, /^#[0-9a-f]{6}$/i);

    const emptyColorPoop = new Poop({ color: "" });
    assert.equal(emptyColorPoop.color, DEFAULT_POOP_COLOR);

    const customPoop = new Poop({ color: "#6b4c1b" });
    assert.equal(customPoop.color, "#6b4c1b");
  });
});
