import { BaseController } from "./base.js";
import { NotFoundException } from "./exception/notfound.js";
import { getFormData } from "./helpers/formData.js";

const validateAndParseTimes = (values) => {
  const startTime = new Date(`${values["startDate"]}T${values["startTime"]}`);
  if (Number.isNaN(startTime.getTime())) {
    return { error: "Start time is invalid." };
  }

  const hasEndDate = Boolean(values["endDate"]);
  const hasEndTime = Boolean(values["endTime"]);
  if (hasEndDate !== hasEndTime) {
    return {
      error:
        "Both end date and end time are required when specifying an end time.",
    };
  }

  let endTime;
  if (hasEndDate && hasEndTime) {
    endTime = new Date(`${values["endDate"]}T${values["endTime"]}`);
    if (Number.isNaN(endTime.getTime())) {
      return { error: "End time is invalid." };
    }
    if (endTime < startTime) {
      return { error: "End time cannot be before start time." };
    }
  }

  return { startTime, endTime };
};

const validationErrorResponse = (message) =>
  new Response(
    `<!DOCTYPE html><html lang="en"><head><title>Invalid Entry</title></head><body><p role="alert">${message}</p></body></html>`,
    {
      status: 400,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    },
  );

export class DurationController extends BaseController {
  static get route() {
    return "^/$";
  }

  async post(url, request) {
    const formData = await getFormData(request);
    const redirectTo = formData.get("return-url");
    const values = this.extractValues(formData);

    const parsed = validateAndParseTimes(values);
    if (parsed.error) {
      return validationErrorResponse(parsed.error);
    }

    values["startTime"] = parsed.startTime;
    values["endTime"] = parsed.endTime;

    let model = new this.Model();
    Object.keys(values).forEach((key) => (model[key] = values[key]));

    await model.put();

    return this.redirect(redirectTo || this.constructor.route);
  }

  async put(url, id, request) {
    // Get the Data.
    const model = await this.Model.get(parseInt(id, 10));

    if (!!model == false) throw new NotFoundException(`${id} not found`);

    const formData = await getFormData(request);
    const redirectTo = formData.get("return-url");
    const values = this.extractValues(formData);

    const parsed = validateAndParseTimes(values);
    if (parsed.error) {
      return validationErrorResponse(parsed.error);
    }

    values["startTime"] = parsed.startTime;
    values["endTime"] = parsed.endTime;

    Object.keys(values).forEach((key) => (model[key] = values[key]));

    await model.put();

    return this.redirect(redirectTo || this.constructor.route);
  }
}
