globalThis.CleanInFeatures = globalThis.CleanInFeatures || {};

globalThis.CleanInFeatures.hideSidebar = globalThis.CleanInFeatures.hideSidebar || (() => {
  const ROOT_SELECTOR = 'aside, [role="complementary"], .scaffold-layout__aside';
  const NEWS_CONTENT = 'a[href*="/news/story/"]';
  const PUZZLE_CONTENT = '#feedRightNavGamesComponentRef, a[href*="/games/"]';
  const WIDGET_CONTENT = `iframe, ${NEWS_CONTENT}, ${PUZZLE_CONTENT}, footer, a[href*="/help/linkedin"]`;
  const MAX_WIDTH = 420;
  const MAX_HEIGHT = 900;
  const FILTER_KEYS = {
    suggested: 'hideSuggested',
    'promoted-by': 'hidePromotedBy',
    news: 'hideLinkedInNews',
    puzzles: 'hidePuzzles',
    ad: 'hideSidebarAds',
  };
  let observer;
  let frame;
  let currentSettings;

  function start(settings) {
    stop();
    apply(settings);
    observer = new MutationObserver((mutations) => {
      if (!mutations.some(({ target, addedNodes }) =>
        (target.nodeType === 1 ? target : target.parentElement)?.closest(ROOT_SELECTOR) ||
        [...addedNodes].some((node) => node.nodeType === 1 &&
          (node.matches(ROOT_SELECTOR) || node.querySelector(ROOT_SELECTOR))))) return;
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        if (isFeedPage()) apply(currentSettings);
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href', 'src'] });
  }

  function stop() {
    observer?.disconnect();
    observer = undefined;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }

  function apply(settings) {
    currentSettings = settings;
    // Widgets may be moved or replaced as the sidebar hydrates. Recalculate their
    // boundaries with the original layout visible before applying the new filters.
    clearExisting();
    const cards = new Map();
    findWidgets(['LinkedIn News'], NEWS_CONTENT, 'news', cards);
    findWidgets(['Today’s puzzles', "Today's puzzles", 'LinkedIn Puzzle Games'], PUZZLE_CONTENT, 'puzzles', cards);
    findAds(cards);
    cards.forEach((key, card) => applyCard(card, key, settings));
  }

  function findWidgets(labels, selector, key, cards) {
    for (const root of roots()) {
      for (const content of root.querySelectorAll(selector)) {
        let current = content;
        while (current && current !== root) {
          if (labels.some((label) => text(current).includes(label))) {
            cards.set(cardContainer(current), key);
            break;
          }
          current = current.parentElement;
        }
      }
    }
  }

  function roots() {
    return [...document.querySelectorAll(ROOT_SELECTOR)].filter((root) => {
      const rect = root.getBoundingClientRect();
      return root.getAttribute('aria-label') !== 'Sidebar' && rect.width > 0 && rect.width <= MAX_WIDTH && !isFeedRoot(root);
    });
  }

  function isFeedRoot(root) {
    return Boolean(root.closest('[data-component-type="LazyColumn"], [role="feed"]') || root.querySelector('[data-activity-urn], .feed-shared-update-v2, .occludable-update'));
  }

  function reasonable(element) {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.width <= MAX_WIDTH && rect.height > 0 && rect.height <= MAX_HEIGHT;
  }

  function isVisibleElement(element) {
    if (!element || !(element instanceof Element)) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function findAds(cards) {
    for (const root of roots()) {
      for (const frame of root.querySelectorAll('iframe')) {
        if (isVisibleElement(frame)) cards.set(cardContainer(frame), 'ad');
      }
      for (const label of root.querySelectorAll('p, span, div')) {
        const key = filterKey(text(label));
        if (!key || [...label.children].some((child) => filterKey(text(child)) === key)) continue;
        const card = cardContainer(label);
        if (reasonable(card) && !cards.has(card)) cards.set(card, key);
      }
    }
  }

  function isFeedPage() {
    return location.hostname === 'www.linkedin.com' && (location.pathname === '/' || /^\/feed(?:\/|$)/.test(location.pathname));
  }

  function filterKey(label) {
    if (label.length > 80) return null;
    if (label.startsWith('Promoted by')) return 'promoted-by';
    if (label === 'Promoted') return 'ad';
    if (label === 'Suggested' || label.startsWith('Suggested for')) return 'suggested';
    return null;
  }

  function hasLabel(card, predicate) {
    return [...card.querySelectorAll('p, span, div')].some((element) => {
      const label = text(element);
      return label && label.length <= 80 && predicate(label);
    });
  }

  function cardContainer(element) {
    const root = element.closest(ROOT_SELECTOR);
    let current = element;
    let best = element;
    while (current && current !== root && current !== document.body) {
      if (reasonable(current)) best = current;
      if (current.matches('section, article') || parseFloat(getComputedStyle(current).borderTopLeftRadius) >= 4) return best;
      const parent = current.parentElement;
      if (!parent || parent === root || (!reasonable(parent) && parent.getAttribute('data-display-contents') !== 'true')) break;
      if ([...parent.querySelectorAll(WIDGET_CONTENT)].some((content) => !current.contains(content))) break;
      if ([...parent.children].some((sibling) => sibling !== current && (sibling.matches('footer') || hasLabel(sibling, (label) => label === 'Promoted' || label === 'LinkedIn News' || label === 'LinkedIn Puzzle Games' || label === 'Today’s puzzles')))) break;
      current = parent;
    }
    return best;
  }

  function clearExisting() {
    document.querySelectorAll('[data-lfr-hidden="news"], [data-lfr-hidden="puzzles"], [data-lfr-hidden="ad"], [data-lfr-hidden="suggested"], [data-lfr-hidden="promoted"], [data-lfr-hidden="promoted-by"]').forEach((card) => {
      if (!card.closest(ROOT_SELECTOR)) return;
      clear(card);
    });
  }

  function applyCard(element, key, settings) {
    const action = CleanInFeatures.getFilterAction(settings, FILTER_KEYS[key]);
    if (action === 'show') return;
    element.dataset.lfrHidden = key;
    style(element, key, action);
  }

  function style(element, key, action) {
    clearFilteredElementStyle(element);
    if (action === 'hide') {
      element.style.display = 'none';
      return;
    }
    const colors = {
      suggested: ['2px solid rgba(0, 100, 255, 0.4)', 'rgba(0, 100, 255, 0.06)'],
      'promoted-by': ['2px solid rgba(128, 0, 255, 0.4)', 'rgba(128, 0, 255, 0.06)'],
      news: ['2px solid rgba(0, 153, 102, 0.4)', 'rgba(0, 153, 102, 0.06)'],
      puzzles: ['2px solid rgba(204, 122, 0, 0.4)', 'rgba(204, 122, 0, 0.06)'],
      ad: ['2px solid rgba(220, 0, 0, 0.4)', 'rgba(220, 0, 0, 0.06)'],
    }[key];
    element.style.opacity = '0.4';
    element.style.outline = colors[0];
    element.style.backgroundColor = colors[1];
  }

  function clear(element) {
    delete element.dataset.lfrHidden;
    clearFilteredElementStyle(element);
  }

  function text(element) {
    return (element.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function clearFilteredElementStyle(element) {
    element.style.display = '';
    element.style.transition = '';
    element.style.opacity = '';
    element.style.visibility = '';
    element.style.outline = '';
    element.style.backgroundColor = '';
    element.style.backgroundImage = '';
    element.style.boxShadow = '';
    element.style.filter = '';
    element.style.pointerEvents = '';
  }

  return { apply, start, stop };
})();
