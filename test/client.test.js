import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  validateDurationInputs,
  setupDeleteConfirmation,
  setupServiceWorkerUpdates,
} from "../client/client.js";

const makeInput = (name, value = "") => ({
  name,
  value,
  min: "",
  validationMessage: "",
  setCustomValidity(msg) {
    this.validationMessage = msg;
  },
  removeAttribute(attr) {
    if (attr === "min") this.min = "";
  },
});

const makeEventTarget = () => {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type, event) {
      for (const fn of listeners.get(type) || []) {
        fn(event);
      }
    },
  };
};

describe("Client duration validation (#37)", () => {
  it("rejects endTime before startTime on the same day", () => {
    const startDate = makeInput("startDate", "2023-05-09");
    const startTime = makeInput("startTime", "14:30");
    const endDate = makeInput("endDate", "2023-05-09");
    const endTime = makeInput("endTime", "13:00");

    const ok = validateDurationInputs({
      startDate,
      startTime,
      endDate,
      endTime,
    });
    assert.equal(ok, false);
    assert.equal(endDate.min, "2023-05-09");
    assert.equal(endTime.min, "14:30");
    assert.match(
      endTime.validationMessage,
      /End time cannot be before start time/,
    );
  });

  it("allows overnight sleeps where endDate > startDate and endTime < startTime", () => {
    const startDate = makeInput("startDate", "2023-05-09");
    const startTime = makeInput("startTime", "22:00");
    const endDate = makeInput("endDate", "2023-05-10");
    const endTime = makeInput("endTime", "06:00");

    const ok = validateDurationInputs({
      startDate,
      startTime,
      endDate,
      endTime,
    });
    assert.equal(ok, true);
    assert.equal(endDate.min, "2023-05-09");
    assert.equal(endTime.min, "");
    assert.equal(endTime.validationMessage, "");
    assert.equal(endDate.validationMessage, "");
  });

  it("rejects endDate earlier than startDate", () => {
    const startDate = makeInput("startDate", "2023-05-09");
    const startTime = makeInput("startTime", "10:00");
    const endDate = makeInput("endDate", "2023-05-08");
    const endTime = makeInput("endTime", "12:00");

    const ok = validateDurationInputs({
      startDate,
      startTime,
      endDate,
      endTime,
    });
    assert.equal(ok, false);
    assert.match(
      endTime.validationMessage,
      /End time cannot be before start time/,
    );
  });

  it("rejects partial end date/time and allows both empty", () => {
    const startDate = makeInput("startDate", "2023-05-09");
    const startTime = makeInput("startTime", "10:00");
    const endDate = makeInput("endDate", "2023-05-09");
    const endTime = makeInput("endTime", "");

    assert.equal(
      validateDurationInputs({ startDate, startTime, endDate, endTime }),
      false,
    );
    assert.match(endTime.validationMessage, /enter an end time/i);

    endDate.value = "";
    assert.equal(
      validateDurationInputs({ startDate, startTime, endDate, endTime }),
      true,
    );
    assert.equal(endTime.validationMessage, "");
    assert.equal(endDate.validationMessage, "");
  });
});

describe("Client delete confirmation (#33)", () => {
  it("prevents submission when confirm returns false and allows when true", () => {
    const doc = makeEventTarget();
    let confirmResult = false;
    let promptSeen = "";
    const win = {
      confirm(msg) {
        promptSeen = msg;
        return confirmResult;
      },
    };

    setupDeleteConfirmation(doc, win);

    let prevented = false;
    doc.dispatch("submit", {
      target: {
        dataset: { confirm: "Are you sure you want to delete this feed?" },
      },
      preventDefault() {
        prevented = true;
      },
    });
    assert.equal(promptSeen, "Are you sure you want to delete this feed?");
    assert.equal(prevented, true);

    confirmResult = true;
    prevented = false;
    doc.dispatch("submit", {
      target: {
        dataset: { confirm: "Are you sure you want to delete this feed?" },
      },
      preventDefault() {
        prevented = true;
      },
    });
    assert.equal(prevented, false);
  });
});

describe("Client SW update reload (#53)", () => {
  const setupMockEnv = ({ controller = {} } = {}) => {
    const doc = makeEventTarget();
    const prepended = [];
    const created = [];
    doc.querySelector = (selector) => {
      if (selector === "main") {
        return {
          prepend(el) {
            prepended.push(el);
          },
        };
      }
      if (selector === ".sw-update-banner") {
        return prepended[0] || null;
      }
      return null;
    };
    doc.createElement = (tag) => {
      const el = {
        tag,
        className: "",
        children: [],
        attributes: {},
        setAttribute(k, v) {
          this.attributes[k] = v;
        },
        appendChild(child) {
          this.children.push(child);
        },
        addEventListener(type, fn) {
          this[`on_${type}`] = fn;
        },
      };
      created.push(el);
      return el;
    };

    const sw = makeEventTarget();
    sw.controller = controller;
    let registeredUrl = null;
    sw.register = (url) => {
      registeredUrl = url;
    };

    let reloaded = 0;
    const win = {
      location: {
        reload() {
          reloaded += 1;
        },
      },
    };

    const state = setupServiceWorkerUpdates({ serviceWorker: sw }, doc, win);
    return {
      doc,
      sw,
      state,
      prepended,
      getReloads: () => reloaded,
      getRegisteredUrl: () => registeredUrl,
    };
  };

  it("does not reload on initial SW claim when there was no prior controller", () => {
    const env = setupMockEnv({ controller: null });
    assert.equal(env.getRegisteredUrl(), "/sw.js");
    env.sw.dispatch("controllerchange", {});
    assert.equal(env.getReloads(), 0);
  });

  it("reloads immediately on controllerchange when user is not editing", () => {
    const env = setupMockEnv({ controller: { scriptURL: "/sw.js" } });
    env.sw.dispatch("controllerchange", {});
    assert.equal(env.getReloads(), 1);
  });

  it("defers reload and shows update banner when user has unsaved form edits", () => {
    const env = setupMockEnv({ controller: { scriptURL: "/sw.js" } });
    env.doc.dispatch("input", {
      target: {
        closest(selector) {
          return selector === ".form" ? {} : null;
        },
      },
    });
    assert.equal(env.state.isDirty, true);

    env.sw.dispatch("controllerchange", {});
    assert.equal(env.getReloads(), 0);
    assert.equal(env.state.pendingReload, true);
    assert.equal(env.prepended.length, 1);
    assert.equal(env.prepended[0].className, "sw-update-banner");
  });
});
