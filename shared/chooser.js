import { getCachedSettings } from "../data.js";
import { initResilience } from "./resilience.js";

const MARKETPLACES = [
  {
    key: "shopee",
    label: "Shopee",
    icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M8.5 8a3.5 3.5 0 0 1 7 0"/><path d="M14 12.2c-.6-.6-3.2-.8-3.4.9-.2 1.7 3.8 1.2 3.6 3.1-.2 1.7-3 1.7-4 .7"/></svg>`
  },
  {
    key: "tiktok",
    label: "TikTok Shop",
    icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4v10.5a3.5 3.5 0 1 1-3-3.46"/><path d="M14 4c.9 2.4 2.7 4 5 4.2"/></svg>`
  },
  {
    key: "lazada",
    label: "Lazada",
    icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-8.4-9.2C2.5 7 5.2 4.5 8.2 5.4c1.6.5 2.9 1.6 3.8 3 .9-1.4 2.2-2.5 3.8-3 3-.9 5.7 1.6 4.6 5.4C19 15.6 12 20 12 20z"/></svg>`
  }
];

export function mountChooser({ getSettings, trackMarketplaceClick, onOpenChange, onRetry } = {}) {
  initResilience();

  const chooserEl = document.createElement("div");
  chooserEl.className = "chooser";
  chooserEl.setAttribute("role", "dialog");
  chooserEl.setAttribute("aria-modal", "true");
  chooserEl.setAttribute("aria-labelledby", "shared-chooser-title");
  chooserEl.setAttribute("aria-describedby", "shared-chooser-subtitle");
  chooserEl.setAttribute("aria-hidden", "true");
  chooserEl.inert = true;
  chooserEl.hidden = true;

  const panel = document.createElement("div");
  panel.className = "chooser-panel";
  panel.setAttribute("role", "document");

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "chooser-close";
  closeBtn.setAttribute("aria-label", "Close marketplace chooser");
  closeBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;

  const titleEl = document.createElement("h2");
  titleEl.className = "chooser-title";
  titleEl.id = "shared-chooser-title";
  titleEl.textContent = "Where would you like to shop?";

  const subtitleEl = document.createElement("p");
  subtitleEl.className = "chooser-subtitle";
  subtitleEl.id = "shared-chooser-subtitle";

  const listEl = document.createElement("div");
  listEl.className = "mp-list";

  const visitBox = document.createElement("div");
  visitBox.className = "chooser-visit";

  const affEl = document.createElement("p");
  affEl.className = "chooser-aff";
  affEl.hidden = true;

  panel.append(closeBtn, titleEl, subtitleEl, listEl, visitBox, affEl);
  chooserEl.appendChild(panel);
  document.body.appendChild(chooserEl);

  let openState = false;
  let lastTrigger = null;
  let prevDocOverflow = "";
  let currentProduct = null;

  function renderVisitFooter(settings) {
    const addr = (settings && settings.address) || "Bretania, San Agustin";
    visitBox.textContent = "";
    visitBox.appendChild(document.createTextNode(`Prefer to see it in person? Visit our shop in ${addr} `));
    const a = document.createElement("a");
    a.href = "/contact";
    a.textContent = "Get store info";
    visitBox.appendChild(a);

    const note = settings && typeof settings.affiliate_note === "string" ? settings.affiliate_note.trim() : "";
    if (note) {
      affEl.textContent = note;
      affEl.hidden = false;
    } else {
      affEl.textContent = "";
      affEl.hidden = true;
    }
  }

  renderVisitFooter(getCachedSettings().data);

  function renderContent(product, { loading = false, error = null } = {}) {
    currentProduct = product || null;
    subtitleEl.textContent = "";
    subtitleEl.appendChild(document.createTextNode("Available on official stores for "));
    const strong = document.createElement("strong");
    strong.textContent = (product && product.name) || "this craft";
    subtitleEl.appendChild(strong);

    listEl.textContent = "";

    if (loading) {
      const msg = document.createElement("p");
      msg.className = "mp-loading";
      msg.setAttribute("role", "status");
      msg.textContent = "Loading marketplaces...";
      listEl.appendChild(msg);
      return;
    }

    if (error) {
      const box = document.createElement("div");
      box.className = "mp-error-box";
      box.setAttribute("role", "alert");
      const msg = document.createElement("p");
      msg.style.margin = "0";
      msg.textContent = String(error);
      box.appendChild(msg);
      if (typeof onRetry === "function") {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "mp-retry-btn";
        retryBtn.textContent = "Retry";
        retryBtn.addEventListener("click", () => onRetry(currentProduct));
        box.appendChild(retryBtn);
      }
      listEl.appendChild(box);
      return;
    }

    const links = (product && product.links) || {};
    for (const mp of MARKETPLACES) {
      const url = typeof links[mp.key] === "string" ? links[mp.key].trim() : "";
      if (!url || !/^https:\/\//i.test(url)) continue;

      const a = document.createElement("a");
      a.className = "mp-btn";
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";

      const mark = document.createElement("span");
      mark.className = "mp-mark";
      mark.innerHTML = mp.icon;
      const lbl = document.createElement("span");
      lbl.className = "mp-label";
      lbl.textContent = mp.label;
      const ext = document.createElement("span");
      ext.className = "mp-ext-wrap";
      ext.innerHTML = `<svg class="mp-ext" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M9 7h8v8"/></svg>`;

      a.append(mark, lbl, ext);
      a.addEventListener("click", () => {
        if (trackMarketplaceClick && product) trackMarketplaceClick(product.id, mp.key);
        close();
      });
      listEl.appendChild(a);
    }

    if (!listEl.children.length) {
      const none = document.createElement("p");
      none.className = "chooser-visit";
      none.style.marginTop = "0";
      none.style.borderTop = "none";
      none.textContent = "Marketplace links for this craft are not listed yet.";
      listEl.appendChild(none);
    }
  }

  function open(product, triggerEl, opts = {}) {
    if (!product && !opts.loading && !opts.error) return;
    renderContent(product, opts);

    if (getSettings) {
      getSettings().then(renderVisitFooter).catch(() => {});
    }

    openState = true;
    lastTrigger = triggerEl || document.activeElement;
    prevDocOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    chooserEl.hidden = false;
    chooserEl.inert = false;
    chooserEl.setAttribute("aria-hidden", "false");
    void chooserEl.offsetWidth;
    chooserEl.classList.add("is-open");
    if (onOpenChange) onOpenChange(true);

    const first = listEl.querySelector(".mp-btn, .mp-retry-btn") || closeBtn;
    if (first && typeof first.focus === "function") {
      first.focus({ preventScroll: true });
    }
  }

  function updateProduct(product, opts = {}) {
    if (!openState) return;
    renderContent(product, opts);
    const active = document.activeElement;
    if (!active || !chooserEl.contains(active)) {
      const first = listEl.querySelector(".mp-btn, .mp-retry-btn") || closeBtn;
      if (first && typeof first.focus === "function") {
        first.focus({ preventScroll: true });
      }
    }
  }

  function close() {
    if (!openState) return;
    openState = false;
    document.documentElement.style.overflow = prevDocOverflow;
    chooserEl.classList.remove("is-open");
    chooserEl.setAttribute("aria-hidden", "true");
    chooserEl.inert = true;
    chooserEl.hidden = true;
    if (onOpenChange) onOpenChange(false);
    const t = lastTrigger;
    lastTrigger = null;
    if (t && typeof t.focus === "function") {
      t.focus({ preventScroll: true });
    }
  }

  closeBtn.addEventListener("click", close);
  chooserEl.addEventListener("click", (e) => {
    if (e.target === chooserEl) close();
  });

  window.addEventListener("keydown", (e) => {
    if (!openState) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab") {
      const focusables = [closeBtn, ...listEl.querySelectorAll(".mp-btn, .mp-retry-btn"), visitBox.querySelector("a")].filter(Boolean);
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
  });

  return {
    open,
    updateProduct,
    close,
    isOpen: () => openState,
    getCurrentProductId: () => (currentProduct && currentProduct.id) || null
  };
}
