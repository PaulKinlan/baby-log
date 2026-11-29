import { head } from "./partials/head.js";
import { body } from "./partials/body.js";
import html from "./lib/florawg.js";
import { aggregate } from "./helpers/aggregate.js";
import { sanitize } from "./helpers/sanitize.js";
import { correctISOTime, getDate, getTime } from "./helpers/timezone.js";
import { assets } from "../assets.js";

if ("navigator" in globalThis === false) {
  globalThis.navigator = {
    language: "en-GB",
  };
}

export class BaseView {
  async getAll(data, extras) {
    return html`${head(data, body(data, html`${aggregate(data, extras)}`))}`;
  }

  async get(data, extras) {
    const lang = navigator.language;
    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    };

    return html`${head(
      data,
      body(
        data,
        html`${extras.notFound
            ? html`<input
                type="hidden"
                name="data-loaded"
                value="${!!extras.notFound === false}"
              />`
            : ""}
          <div>
            Start time:
            ${extras.notFound == false && data.startTime
              ? data.startTime.toLocaleString(lang, options)
              : ""}
          </div>
          <div>
            End time:
            ${!!data.endTime ? data.endTime.toLocaleString(lang, options) : ""}
          </div>`,
      ),
    )}`;
  }

  async create(data, extras) {
    const nowLocal = correctISOTime(new Date());
    return html`${head(
      data,
      body(
        data,
        html`<div class="form">
          <form method="POST" action="/${data.type}s">
            <input type="hidden" name="return-url" value="${extras.referrer}" />
            <div>
              <label for="startDate"
                >Start time:
                <input
                  type="date"
                  id="startDate"
                  name="startDate"
                  pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}"
                  placeholder="YYYY-MM-DD"
                  required
                  value="${getDate(nowLocal)}"
                />
                <input
                  type="time"
                  id="startTime"
                  name="startTime"
                  aria-label="Start time"
                  pattern="[0-9]{2}:[0-9]{2}"
                  placeholder="HH:MM"
                  required
                  value="${getTime(nowLocal)}"
                />
              </label>
            </div>
            ${!!extras.fieldsTemplates ? extras.fieldsTemplates : undefined}
            <div class="notes">
              <label for="notes">Notes:</label>
              <textarea id="notes" name="notes"></textarea>
            </div>
            <div class="controls">
              <input type="submit" value="Save" />
            </div>
          </form>
        </div>`,
      ),
    )}`;
  }

  async edit(data, extras) {
    const startLocal = correctISOTime(
      extras.notFound == false ? data.startTime : undefined,
    );
    return html`${head(
      data,
      body(
        data,
        html`${extras.notFound
            ? html`<input
                type="hidden"
                name="data-loaded"
                value="${!!extras.notFound === false}"
              />`
            : ""}
          <div class="form">
            <form
              method="POST"
              id="deleteForm"
              action="/${data.type}s/${data.id}/delete"
              data-confirm="Are you sure you want to delete this ${data.type}?"
            >
              <input
                type="hidden"
                name="return-url"
                value="${extras.referrer}"
              />
            </form>
            <form
              method="POST"
              id="editForm"
              action="/${data.type}s/${data.id}/edit"
            >
              <input
                type="hidden"
                name="return-url"
                value="${extras.referrer}"
              />
            </form>
            <div>
              <div>
                <label for="startDate"
                  >Start time:
                  <input
                    type="date"
                    id="startDate"
                    name="startDate"
                    form="editForm"
                    required
                    value="${getDate(startLocal)}"
                  />
                  <input
                    type="time"
                    id="startTime"
                    name="startTime"
                    aria-label="Start time"
                    form="editForm"
                    required
                    value="${getTime(startLocal)}"
                  />
                </label>
              </div>
              ${!!extras.fieldsTemplates ? extras.fieldsTemplates : undefined}
              <div class="notes">
                <label for="notes">Notes:</label>
                <textarea id="notes" form="editForm" name="notes">
${sanitize(data.notes)}</textarea
                >
              </div>
              <div class="controls">
                <button
                  type="submit"
                  form="deleteForm"
                  class="delete"
                  title="Delete ${data.type}"
                  aria-label="Delete ${data.type}"
                >
                  <img
                    src="${assets["/images/icons/ui/delete_24px.svg"]}"
                    alt=""
                  />
                </button>
                <input type="submit" form="editForm" value="Save" />
              </div>
            </div>
          </div> `,
      ),
    )}`;
  }
}
