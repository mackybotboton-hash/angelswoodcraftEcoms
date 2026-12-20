import {
  placeholderThumbSvg,
  getCachedProducts,
  getCachedCategories,
  dataSignature
} from "../data.js";
import { createSearchSkeletons, appendRetryBust } from "./media.js";

export function normalizeSearchText(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesProductQuery(product, categoryName, query) {
  const qNorm = normalizeSearchText(query);
  if (!qNorm) return true;
  const tokens = qNorm.split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = normalizeSearchText(`${(product && product.name) || ""} ${categoryName || ""}`);
  return tokens.every((tok) => haystack.includes(tok));
}

export function mountSearchOverlay({ getProducts, getCategories, isBlocked, onOpenChange } = {}) {
  const overlay = document.createElement("div");
  overlay.className = "search-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Search products");
  overlay.setAttribute("aria-hidden", "true");
  overlay.inert = true;

  const dialog = document.createElement("div");
  dialog.className = "search-dialog";

  const bar = document.createElement("div");
  bar.className = "search-bar";

  const input = document.createElement("input");
  input.type = "search";
  input.className = "search-input";
  input.placeholder = "Search hand-carved magkuno crafts...";
  input.setAttribute("aria-label", "Search products by name or category");

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "search-close";
  closeBtn.setAttribute("aria-label", "Close search");
  closeBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;

  const resultsEl = document.createElement("div");
  resultsEl.className = "search-results";
  resultsEl.setAttribute("role", "listbox");

  bar.append(input, closeBtn);
  dialog.append(bar, resultsEl);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  let openState = false;
  let lastTrigger = null;
  let activeIndex = -1;
  let renderedLinks = [];
  const seedProducts = getCachedProducts().data;
  const seedCats = getCachedCategories().data;
  let cachedProducts = Array.isArray(seedProducts) ? seedProducts : [];
  let catNameById = new Map((Array.isArray(seedCats) ? seedCats : []).map((c) => [c.id, c.name]));
  let hasLoaded = cachedProducts.length > 0;
  let lastDataSig = dataSignature({ p: cachedProducts, c: Array.from(catNameById.entries()) });

  function renderResults(query) {
    resultsEl.textContent = "";
    renderedLinks = [];
    activeIndex = -1;

    if (!hasLoaded) {
      resultsEl.appendChild(createSearchSkeletons(4));
      return;
    }

    const matches = cachedProducts
      .filter((p) => p && p.published !== false)
      .filter((p) => matchesProductQuery(p, catNameById.get(p.category_id) || "", query))
      .slice(0, 8);

    if (!matches.length) {
      const empty = document.createElement("div");
      empty.className = "search-empty";
      const msg = document.createElement("p");
      msg.textContent = "No products found";
      const shopLink = document.createElement("a");
      shopLink.href = "/shop";
      shopLink.textContent = "Browse all crafts in Shop";
      empty.append(msg, shopLink);
      resultsEl.appendChild(empty);
      return;
    }

    matches.forEach((p, idx) => {
      const a = document.createElement("a");
      a.className = "search-result";
      a.href = `/product/${encodeURIComponent(p.slug || p.id)}`;
      a.setAttribute("role", "option");
      a.setAttribute("aria-selected", "false");

      const thumbBox = document.createElement("div");
      thumbBox.className = "media-frame is-loading";
      thumbBox.style.width = "52px";
      thumbBox.style.height = "44px";
      thumbBox.style.borderRadius = "10px";

      const img = document.createElement("img");
      img.className = "search-thumb media-img";
      img.width = 52;
      img.height = 44;
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = "";
      const src = p.cutout_thumb_url || p.cutout_url || fallback;
      let retriedThumb = false;
      img.addEventListener("load", () => {
        thumbBox.classList.remove("is-loading");
        img.classList.add("is-loaded");
      });
      img.addEventListener("error", () => {
        if (!retriedThumb && src && !/^data:/i.test(src) && src !== fallback) {
          retriedThumb = true;
          img.src = appendRetryBust(src);
          return;
        }
        img.src = fallback;
        thumbBox.classList.remove("is-loading");
        img.classList.add("is-loaded");
      });
      img.src = src;
      if (img.complete && img.naturalWidth > 0) {
        thumbBox.classList.remove("is-loading");
        img.classList.add("is-loaded");
      }
      thumbBox.appendChild(img);

      const info = document.createElement("div");
      const title = document.createElement("div");
      title.className = "search-title";
      title.textContent = p.name;

      const cat = document.createElement("div");
      cat.className = "search-cat";
      cat.textContent = catNameById.get(p.category_id) || "Magkuno Woodcraft";

      info.append(title, cat);
      a.append(thumbBox, info);
      resultsEl.appendChild(a);
      renderedLinks.push(a);
    });
  }

  function highlight(nextIdx) {
    if (!renderedLinks.length) return;
    activeIndex = ((nextIdx % renderedLinks.length) + renderedLinks.length) % renderedLinks.length;
    renderedLinks.forEach((el, i) => {
      const active = i === activeIndex;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  async function refreshData() {
    try {
      const [products, categories] = await Promise.all([
        getProducts ? getProducts() : Promise.resolve(cachedProducts),
        getCategories ? getCategories() : Promise.resolve([])
      ]);
      const nextProducts = Array.isArray(products) ? products : cachedProducts;
      const nextCats = new Map((Array.isArray(categories) ? categories : []).map((c) => [c.id, c.name]));
      const nextSig = dataSignature({ p: nextProducts, c: Array.from(nextCats.entries()) });
      if (nextSig !== lastDataSig || !hasLoaded) {
        cachedProducts = nextProducts;
        catNameById = nextCats;
        lastDataSig = nextSig;
        hasLoaded = true;
        if (openState) renderResults(input.value);
      }
    } catch {
      // Keep cached/default search results usable.
    }
  }

  function open(triggerEl) {
    if (openState) return;
    openState = true;
    lastTrigger = triggerEl || document.activeElement;
    overlay.inert = false;
    overlay.setAttribute("aria-hidden", "false");
    overlay.classList.add("is-open");
    if (onOpenChange) onOpenChange(true);
    renderResults(input.value);
    refreshData();
    input.focus({ preventScroll: true });
    input.select();
  }

  function close() {
    if (!openState) return;
    openState = false;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    overlay.inert = true;
    if (onOpenChange) onOpenChange(false);
    const trigger = lastTrigger;
    lastTrigger = null;
    if (trigger && typeof trigger.focus === "function") {
      trigger.focus({ preventScroll: true });
    }
  }

  input.addEventListener("input", () => renderResults(input.value));
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  window.addEventListener("keydown", (e) => {
    if (openState) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        highlight(activeIndex + 1);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        highlight(activeIndex <= 0 ? renderedLinks.length - 1 : activeIndex - 1);
        return;
      }
      if (e.key === "Enter" && renderedLinks.length) {
        const target = activeIndex >= 0 ? renderedLinks[activeIndex] : renderedLinks[0];
        if (target && target.href) {
          e.preventDefault();
          window.location.href = target.href;
        }
        return;
      }
      if (e.key === "Tab") {
        const focusables = [input, closeBtn, ...renderedLinks];
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = (e.target && e.target.tagName) || "";
      const isField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);
      if (isField) return;
      if (isBlocked && isBlocked()) return;
      e.preventDefault();
      open(document.activeElement);
    }
  });

  return { open, close, isOpen: () => openState };
}
