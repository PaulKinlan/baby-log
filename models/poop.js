import { Log } from "./log.js";

export const DEFAULT_POOP_COLOR = "#d4a017";

export class Poop extends Log {
  constructor(data = {}, key) {
    super(data, key);
    this.type = "poop";
    this.color = data.color || DEFAULT_POOP_COLOR;
  }
}
