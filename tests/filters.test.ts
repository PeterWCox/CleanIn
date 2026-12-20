import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readSettings, type Settings } from "../src/popup/settings";

const sources = ["hideFeed", "hideSidebar"].map((feature) =>
  readFileSync(resolve(`public/features/${feature}.js`), "utf8"),
);

function loadFilters() {
  const context = {
    document,
    location,
    Element,
    Node,
    CSSStyleSheet,
    MutationObserver,
    HTMLVideoElement,
    getComputedStyle,
    setTimeout,
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16),
    cancelAnimationFrame: clearTimeout,
  };
  for (const source of sources) runInNewContext(source, context);
  return runInNewContext("CleanInFeatures", context) as {
    hideFeed: {
      apply(settings: Settings, animate?: boolean): void;
      clearMediaFilters(): void;
    };
    hideSidebar: { apply(settings: Settings): void };
  };
}

const element = (id: string) => document.getElementById(id)!;

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const visible = this.style.display !== "none";
      return new DOMRect(0, 0, visible ? 250 : 0, visible ? 240 : 0);
    },
  );
});

afterEach(() => {
  document.body.replaceChildren();
  document.adoptedStyleSheets = [];
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("keeps simultaneous fade, hide and show choices in the feed after rapid updates", () => {
  vi.useFakeTimers();
  document.body.innerHTML = `<main data-component-type="LazyColumn">
    <article id="suggested"><p>Suggested</p></article>
    <article id="promoted"><p>Promoted</p></article>
    <article id="promoted-by"><p>Promoted by Example</p></article>
  </main>`;
  const { hideFeed } = loadFilters();
  hideFeed.apply(
    readSettings({ filterActions: { hideSuggested: "hide" } }),
    true,
  );
  hideFeed.apply(
    readSettings({
      filterActions: {
        hideSuggested: "fade",
        hidePromoted: "hide",
        hidePromotedBy: "show",
      },
    }),
  );
  vi.advanceTimersByTime(300);
  expect(element("suggested").style.opacity).toBe("0.4");
  expect(element("suggested").style.display).toBe("");
  expect(element("promoted").style.display).toBe("none");
  expect(element("promoted-by").dataset.lfrHidden).toBeUndefined();
});

it("fades media independently and preserves click-to-show for collapsed attachments", () => {
  document.body.innerHTML = `<main data-component-type="LazyColumn">
    <article><p>Example photo</p><figure id="photo"><img src="/feedshare-shrink/photo.jpg"></figure></article>
    <article><p>Example video</p><video id="video"></video></article>
    <article><p>Starting a new position</p><figure id="artwork" class="update-components-image"><img alt="View celebration image"></figure></article>
  </main>`;
  const { hideFeed } = loadFilters();
  try {
    hideFeed.apply(
      readSettings({
        transparentMode: true,
        filterActions: {
          hidePhotos: "fade",
          hideVideos: "hide",
          hideNewPositionPosts: "hide",
        },
      }),
    );
    expect(element("photo").hasAttribute("data-cleanin-faded-media")).toBe(
      true,
    );
    expect(element("video").hasAttribute("data-cleanin-hidden-media")).toBe(
      true,
    );
    expect(element("artwork").hasAttribute("data-cleanin-hidden-media")).toBe(
      false,
    );
    const marker = element("video").previousElementSibling as HTMLElement;
    expect(marker.textContent).toBe("Show");
    marker.click();
    expect(element("video").hasAttribute("data-cleanin-hidden-media")).toBe(
      false,
    );

    hideFeed.apply(
      readSettings({
        filterActions: {
          hideNewPositionPosts: "fade",
          hideVideos: "hide",
          hidePhotos: "hide",
        },
      }),
    );
    expect(element("photo").hasAttribute("data-cleanin-faded-media")).toBe(
      false,
    );
    expect(element("artwork").hasAttribute("data-cleanin-faded-media")).toBe(
      false,
    );
    expect(element("video").previousElementSibling).toBe(marker);
    expect(marker.getAttribute("aria-expanded")).toBe("true");
  } finally {
    hideFeed.clearMediaFilters();
  }
});

it("updates sidebar actions independently even after a widget is hidden", () => {
  document.body.innerHTML = `<aside><div>
    <section id="news">LinkedIn News <a href="/news/story/story/">News item</a></section>
    <section id="puzzles">Today’s puzzles <a href="/games/game/">Game</a></section>
    <section id="ad"><iframe></iframe></section>
  </div></aside>`;
  const { hideSidebar } = loadFilters();
  hideSidebar.apply(
    readSettings({
      filterActions: {
        hideLinkedInNews: "hide",
        hidePuzzles: "fade",
        hideSidebarAds: "show",
      },
    }),
  );
  expect(element("news").style.display).toBe("none");
  expect(element("puzzles").style.opacity).toBe("0.4");
  expect(element("ad").style.visibility).toBe("");

  hideSidebar.apply(
    readSettings({
      filterActions: {
        hideLinkedInNews: "fade",
        hidePuzzles: "show",
        hideSidebarAds: "hide",
      },
    }),
  );
  expect(element("news").style.display).toBe("");
  expect(element("news").style.opacity).toBe("0.4");
  expect(element("puzzles").style.opacity).toBe("");
  expect(element("ad").style.display).toBe("none");
});


it.each([1, 2, 5])("collapses the entire %i-photo attachment with its overlays and restores it", (count) => {
  document.body.innerHTML = `<main><article><p id="caption">Keep post text</p>
    <div id="attachment" style="aspect-ratio: 0.8; overflow: hidden">
      <div id="grid">${Array.from({ length: count }, (_, i) => `<div><a href="/"><figure><img src="/feedshare-shrink/${i}.jpg"></figure></a></div>`).join("")}</div>
      <button aria-label="This image has content credentials."></button>
      <button aria-label="View tagged entities"></button>
    </div><div id="reactions"><button>Comment</button></div>
  </article></main>`;
  const { hideFeed } = loadFilters();
  try {
    hideFeed.apply(readSettings({ hidePhotos: true }));
    const attachment = element("attachment");
    const marker = attachment.previousElementSibling as HTMLElement;
    expect(attachment.hasAttribute("data-cleanin-hidden-media")).toBe(true);
    expect(document.querySelectorAll("[data-cleanin-media-marker]")).toHaveLength(1);
    expect(marker.textContent).toBe("Show");
    expect(element("caption").hasAttribute("data-cleanin-hidden-media")).toBe(false);
    expect(element("reactions").hasAttribute("data-cleanin-hidden-media")).toBe(false);
    marker.click();
    expect(attachment.hasAttribute("data-cleanin-hidden-media")).toBe(false);
    expect(marker.getAttribute("aria-expanded")).toBe("true");
    marker.click();
    expect(attachment.hasAttribute("data-cleanin-hidden-media")).toBe(true);
    hideFeed.clearMediaFilters();
    expect(attachment.hasAttribute("data-cleanin-hidden-media")).toBe(false);
    expect(attachment.getAttribute("style")).toContain("aspect-ratio: 0.8");
    expect(document.querySelectorAll("[data-cleanin-media-marker]")).toHaveLength(0);
  } finally {
    hideFeed.clearMediaFilters();
  }
});

it("filters milestone artwork and its caption while keeping post text visible", () => {
  document.body.innerHTML = `<main data-component-type="LazyColumn">
    <article id="education"><p>Back to academics!</p><div id="education-art" style="display:flex;flex-direction:column;align-items:center"><a style="aspect-ratio: 1.66667"><figure><img alt="View celebration image"></figure></a><a href="/feed/update/urn:li:activity:123"><p>Celebrating an educational milestone</p></a></div></article>
    <article id="position"><p>Starting a new position</p><figure id="position-art"><img alt="View celebration image"></figure></article>
    <article id="ordinary"><p>Starting a new position</p><figure id="photo"><img src="/feedshare-shrink/photo.jpg"></figure></article>
  </main>`;
  const { hideFeed } = loadFilters();
  try {
    hideFeed.apply(readSettings({ hidePhotos: true }));
    expect(
      element("education-art").hasAttribute("data-cleanin-hidden-media"),
    ).toBe(false);
    hideFeed.apply(readSettings({ filterActions: { hideMilestones: "hide" } }));
    for (const id of ["education-art", "position-art"]) {
      expect(element(id).hasAttribute("data-cleanin-hidden-media")).toBe(true);
    }
    for (const id of ["education", "position", "ordinary", "photo"]) {
      expect(element(id).hasAttribute("data-cleanin-hidden-media")).toBe(false);
      expect(element(id).style.display).toBe("");
    }
    const marker = element("education-art")
      .previousElementSibling as HTMLElement;
    expect(marker.textContent).toBe("Show");
    expect(marker.parentElement).toBe(element("education"));
    marker.click();
    expect(marker.textContent).toBe("Hide");
    expect(
      element("education-art").hasAttribute("data-cleanin-hidden-media"),
    ).toBe(false);
    hideFeed.apply(readSettings({ filterActions: { hideMilestones: "fade" } }));
    expect(
      element("education-art").hasAttribute("data-cleanin-faded-media"),
    ).toBe(true);
    expect(
      element("position-art").hasAttribute("data-cleanin-faded-media"),
    ).toBe(true);
    expect(element("education").style.opacity).toBe("");
    hideFeed.apply(readSettings({}));
    expect(
      element("education-art").hasAttribute("data-cleanin-faded-media"),
    ).toBe(false);
    expect(
      document.querySelectorAll("[data-cleanin-media-marker]"),
    ).toHaveLength(0);
  } finally {
    hideFeed.clearMediaFilters();
  }
});


it("controls link previews independently while preserving inline links and post text", () => {
  document.body.innerHTML = `<main><article><p id="text">Post text <a id="inline" href="https://example.com">Read more</a></p>
    <a id="preview" href="https://www.linkedin.com/safety/go/?url=https%3A%2F%2Fexample.com"><div><figure><img src="/feedshare-shrink/preview.jpg"></figure><div><p>Article title</p><p>example.com</p></div></div></a>
    <div id="reactions"><button>Comment</button></div>
  </article></main>`;
  const { hideFeed } = loadFilters();
  try {
    hideFeed.apply(readSettings({ filterActions: { hidePhotos: "hide" } }));
    expect(document.querySelectorAll("[data-cleanin-media-marker]")).toHaveLength(0);
    hideFeed.apply(readSettings({ filterActions: { hideLinks: "hide", hidePhotos: "hide" } }));
    const preview = element("preview");
    const marker = preview.previousElementSibling as HTMLElement;
    expect(preview.hasAttribute("data-cleanin-hidden-media")).toBe(true);
    expect(marker.textContent).toBe("Show");
    expect(document.querySelectorAll("[data-cleanin-media-marker]")).toHaveLength(1);
    for (const id of ["text", "inline", "reactions"]) expect(element(id).hasAttribute("data-cleanin-hidden-media")).toBe(false);
    marker.click();
    expect(marker.textContent).toBe("Hide");
    expect(preview.hasAttribute("data-cleanin-hidden-media")).toBe(false);
    marker.click();
    expect(preview.hasAttribute("data-cleanin-hidden-media")).toBe(true);
    hideFeed.apply(readSettings({ filterActions: { hideLinks: "fade" } }));
    expect(preview.hasAttribute("data-cleanin-hidden-media")).toBe(false);
    expect(preview.hasAttribute("data-cleanin-faded-media")).toBe(true);
    expect(document.querySelectorAll("[data-cleanin-media-marker]")).toHaveLength(0);
    hideFeed.apply(readSettings({}));
    expect(preview.hasAttribute("data-cleanin-faded-media")).toBe(false);
  } finally { hideFeed.clearMediaFilters(); }
});

it("filters a LinkedIn newsletter cover and summary as one link preview", () => {
  document.body.innerHTML = `<main><article>
    <p>Post text <a id="inline" href="/pulse/article/">Read more</a></p>
    <div id="newsletter">
      <a href="/pulse/article/"><figure><img src="/feedshare-shrink/cover.jpg"></figure></a>
      <a href="/pulse/article/"><div><p>Newsletter name</p><p>Article title</p></div></a>
    </div>
  </article></main>`;
  const { hideFeed } = loadFilters();
  const newsletter = element("newsletter");
  try {
    hideFeed.apply(readSettings({ filterActions: { hidePhotos: "hide" } }));
    expect(document.querySelectorAll("[data-cleanin-media-marker]")).toHaveLength(0);

    hideFeed.apply(readSettings({ filterActions: { hideLinks: "hide", hidePhotos: "hide" } }));
    expect(newsletter.hasAttribute("data-cleanin-hidden-media")).toBe(true);
    expect(element("inline").closest("[data-cleanin-hidden-media]")).toBeNull();
    expect(document.querySelectorAll("[data-cleanin-media-marker]")).toHaveLength(1);
    (newsletter.previousElementSibling as HTMLElement).click();
    expect(newsletter.hasAttribute("data-cleanin-hidden-media")).toBe(false);

    hideFeed.apply(readSettings({ filterActions: { hideLinks: "fade" } }));
    expect(newsletter.hasAttribute("data-cleanin-faded-media")).toBe(true);
  } finally { hideFeed.clearMediaFilters(); }
});


it("recognizes promoted partnership posts without hiding ordinary posts", () => {
  document.body.innerHTML = `<main data-component-type="LazyColumn">
    <article id="partnership"><p><span>Promoted • Partnership with <a>Oracle</a></span></p></article>
    <article id="ordinary"><p>We announced a partnership with Oracle.</p></article>
  </main>`;
  const { hideFeed } = loadFilters();
  hideFeed.apply(readSettings({ hidePromoted: true }));
  expect(element("partnership").style.display).toBe("none");
  expect(element("ordinary").style.display).toBe("");
});

it("filters the current puzzle card and native sidebar ad independently of news and footer", () => {
  document.body.innerHTML = `<aside aria-label="Aside"><div>
    <div><section id="news">LinkedIn News <a href="/news/story/story/">News</a></section>
    <section id="games"><div data-display-contents="true"><div id="feedRightNavGamesComponentRef"><p>LinkedIn Puzzle Games</p><button>Solve Zip</button></div></div></section></div>
    <section id="ad"><div><p>Promoted</p><button>Follow</button></div></section>
    <footer id="footer"><a href="/help/linkedin">Help Center</a></footer>
  </div></aside>`;
  const { hideSidebar } = loadFilters();
  hideSidebar.apply(readSettings({ filterActions: { hideLinkedInNews: "show", hidePuzzles: "hide", hideSidebarAds: "hide" } }));
  expect(element("games").style.display).toBe("none");
  expect(element("ad").style.display).toBe("none");
  expect(element("news").style.display).toBe("");
  expect(element("footer").style.display).toBe("");
  hideSidebar.apply(readSettings({ filterActions: { hideLinkedInNews: "hide", hidePuzzles: "show", hideSidebarAds: "show" } }));
  expect(element("news").style.display).toBe("none");
  expect(element("games").style.display).toBe("");
  expect(element("ad").style.display).toBe("");
});


it("recalculates sidebar card boundaries when new widgets hydrate", () => {
  document.body.innerHTML = `<aside aria-label="Aside"><div id="rail">
    <div id="news" style="border-radius:8px"><p>LinkedIn News</p><a href="/news/story/story/">News</a></div>
  </div></aside>`;
  const { hideSidebar } = loadFilters();
  hideSidebar.apply(readSettings({}));
  expect(element("news").style.display).toBe("none");
  expect(element("rail").style.display).toBe("");
  element("rail").insertAdjacentHTML("beforeend", `<div id="games" style="border-radius:8px"><div data-display-contents="true"><div id="feedRightNavGamesComponentRef"><p>LinkedIn Puzzle Games</p></div></div></div><footer id="footer">About</footer>`);
  hideSidebar.apply(readSettings({ filterActions: { hideLinkedInNews: "show", hidePuzzles: "hide" } }));
  expect(element("news").style.display).toBe("");
  expect(element("games").style.display).toBe("none");
  expect(element("footer").style.display).toBe("");
});

it("finds the modern right rail even before layout measurements are available", () => {
  vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockImplementation(() => new DOMRect(0, 0, 0, 0));
  document.body.innerHTML = `<aside aria-label="Aside"><div>
    <div><div id="news" style="border-radius:8px"><p>LinkedIn News</p><a href="/news/story/story/">News</a></div>
    <div id="games" style="border-radius:8px"><div id="feedRightNavGamesComponentRef"><p>LinkedIn Puzzle Games</p></div></div></div>
    <div><div id="ad"><iframe></iframe></div><footer id="footer">About</footer></div>
  </div></aside>`;
  const { hideSidebar } = loadFilters();
  const settings = readSettings({});
  hideSidebar.apply(settings);
  hideSidebar.apply(settings);
  for (const id of ["news", "games", "ad"]) expect(element(id).style.display).toBe("none");
  expect(element("footer").style.display).toBe("");
});
