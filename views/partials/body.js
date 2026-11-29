import html from "../lib/florawg.js";
import { assets } from "../../assets.js";

export const body = (data, items) => {
  return html`
    <header class="${data.type.toLowerCase()}">
      <img src="${assets["/images/icons/ui/logo.svg"]}" alt="" />
      <nav aria-label="Activity categories">
        <a href="/" class="all" title="View all activities">All</a>
        <a href="/feeds" class="feed" title="View all feeds">Feeds</a>
        <a href="/sleeps" class="sleep" title="View all sleeps">Sleeps</a>
        <a href="/poops" class="poop" title="View all poops">Poops</a>
        <a href="/wees" class="wee" title="View all wees">Wees</a>
      </nav>
    </header>
    <main>
      <header>
        <h2>${data.header}</h2>
      </header>
      <section>${items}</section>
    </main>
    <footer>
      <nav id="add-nav" aria-label="Add activity">
        <a href="/feeds/new" title="Add a feed" aria-label="Add a feed">🍼</a>
        <a href="/sleeps/new" title="Add a Sleep" aria-label="Add a Sleep"
          >💤</a
        >
        <a href="/poops/new" title="Add a Poop" aria-label="Add a Poop">💩</a>
        <a href="/wees/new" title="Add a Wee" aria-label="Add a Wee">⛲️</a>
      </nav>
      <a href="#remove-nav" title="Close" aria-label="Close add menu"
        ><img src="${assets["/images/icons/ui/remove_white_18dp.svg"]}" alt=""
      /></a>
      <a href="#add-nav" title="Add" aria-label="Add activity"
        ><img src="${assets["/images/icons/ui/add_white_18dp.svg"]}" alt=""
      /></a>
    </footer>
  `;
};
