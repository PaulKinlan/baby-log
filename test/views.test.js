import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { BaseView } from "../views/base.js";
import { DurationBaseView } from "../views/duration.js";
import { PoopView } from "../views/poop.js";
import { WeeView } from "../views/wee.js";
import { FeedView } from "../views/feed.js";
import { body } from "../views/partials/body.js";
import { Feed } from "../models/feed.js";
import { Poop, DEFAULT_POOP_COLOR } from "../models/poop.js";
import { Wee } from "../models/wee.js";

const renderToString = async (streamOrPromise) => {
  const stream = await streamOrPromise;
  return new Response(stream).text();
};

describe("Views and A11Y", () => {
  it("all links in body partial have title attributes and #remove-nav is accessible (#34)", async () => {
    const rendered = await renderToString(
      body({ type: "All", header: "All" }, ""),
    );
    const links = rendered.match(/<a\b[^>]*>/g) || [];
    assert.ok(links.length >= 11);
    for (const link of links) {
      assert.match(link, /\btitle="[^"]+"/);
    }
    assert.match(rendered, /href="#remove-nav"[^>]*\btitle="/);
    assert.match(rendered, /href="#remove-nav"[^>]*\baria-label="/);
    assert.match(rendered, /href="#add-nav"[^>]*\baria-label="/);
  });

  it("CSS hides footer #remove-nav out of tab order unless nav:target is active (#32)", async () => {
    const css = await readFile(
      new URL("../client/styles/main.css", import.meta.url),
      "utf8",
    );
    assert.match(
      css,
      /footer\s*>\s*a\[href~="#remove-nav"\]\s*\{[^}]*display:\s*none;/,
    );
    assert.match(
      css,
      /footer\s+nav:target\s*~\s*a\[href~="#remove-nav"\]\s*\{[^}]*display:\s*flex;/,
    );
    assert.match(
      css,
      /footer\s+nav:target\s*~\s*a\[href~="#add-nav"\]\s*\{[^}]*display:\s*none;/,
    );
  });

  it("BaseView.get and DurationBaseView.get handle notFound without throwing (#19)", async () => {
    const baseView = new BaseView();
    const durationView = new DurationBaseView();

    const baseHtml = await renderToString(
      baseView.get(new Poop(), { notFound: true }),
    );
    const durationHtml = await renderToString(
      durationView.get(new Feed(), { notFound: true }),
    );

    assert.match(baseHtml, /name="data-loaded"/);
    assert.match(durationHtml, /name="data-loaded"/);
  });

  it("WeeView.get sets header to Wee rather than Poop", async () => {
    const weeView = new WeeView();
    const htmlOut = await renderToString(
      weeView.get(new Wee({ startTime: new Date("2023-05-09T09:00:00Z") }), {
        notFound: false,
      }),
    );
    assert.match(htmlOut, /<h2>Wee<\/h2>/);
  });

  it("BaseView.edit preserves and escapes notes and binds textarea to editForm", async () => {
    const poopView = new PoopView();
    const poop = new Poop({
      id: 4,
      startTime: new Date("2023-05-09T09:00:00Z"),
      notes: `<script>alert("x")</script> & <more>`,
    });

    const htmlOut = await renderToString(
      poopView.edit(poop, { notFound: false, referrer: "/poops" }),
    );

    assert.match(
      htmlOut,
      /<textarea[^>]*form="editForm"[^>]*name="notes"[^>]*>[\s\S]*&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; &amp; &lt;more&gt;<\/textarea/,
    );
    assert.match(
      htmlOut,
      /data-confirm="Are you sure you want to delete this poop\?"/,
    );
    assert.match(htmlOut, /<button[^>]*class="delete"[^>]*title="Delete poop"/);
  });

  it("PoopView defaults colour input to yellowish on create and edit when missing (#55)", async () => {
    const poopView = new PoopView();
    const createHtml = await renderToString(
      poopView.create(new Poop(), { referrer: "/poops" }),
    );
    assert.match(
      createHtml,
      new RegExp(`<input[^>]*type="color"[^>]*value="${DEFAULT_POOP_COLOR}"`),
    );

    const editMissingHtml = await renderToString(
      poopView.edit(new Poop({ id: 5, startTime: new Date() }), {
        notFound: false,
        referrer: "/poops",
      }),
    );
    assert.match(
      editMissingHtml,
      new RegExp(`<input[^>]*type="color"[^>]*value="${DEFAULT_POOP_COLOR}"`),
    );

    const editCustomHtml = await renderToString(
      poopView.edit(
        new Poop({ id: 6, startTime: new Date(), color: "#556b2f" }),
        { notFound: false, referrer: "/poops" },
      ),
    );
    assert.match(editCustomHtml, /<input[^>]*type="color"[^>]*value="#556b2f"/);
  });

  it("DurationBaseView sets min attributes for time validation (#37) and accessible labels (#34)", async () => {
    const feedView = new FeedView();
    const createHtml = await renderToString(
      feedView.create(new Feed(), { referrer: "/feeds" }),
    );
    assert.match(createHtml, /<input[^>]*id="startDate"[^>]*required/);
    assert.match(createHtml, /<input[^>]*id="startTime"[^>]*required/);
    assert.match(
      createHtml,
      /<input[^>]*id="endDate"[^>]*min="\d{4}-\d{2}-\d{2}"/,
    );
    assert.match(createHtml, /<textarea[^>]*id="notes"[^>]*name="notes"/);

    const editHtml = await renderToString(
      feedView.edit(
        new Feed({
          id: 9,
          startTime: new Date(2023, 4, 9, 10, 15, 0),
          endTime: new Date(2023, 4, 9, 10, 45, 0),
          notes: "Normal feed",
        }),
        { notFound: false, referrer: "/feeds" },
      ),
    );
    assert.match(editHtml, /<input[^>]*id="endDate"[^>]*min="2023-05-09"/);
    assert.match(editHtml, /<input[^>]*id="endTime"[^>]*min="10:15"/);
    assert.match(
      editHtml,
      /data-confirm="Are you sure you want to delete this feed\?"/,
    );
  });
});
