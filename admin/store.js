// Central Owner Center state, hash router, scroll restoration, and 6s timeout loader.
import {
  getProducts,
  getCategories,
  getSettings,
  getNav,
  getPages,
  getPosts,
  getClickCounts
} from "../data.js";
import { renderBrandLockup, applyBrandHead } from "../shared/chrome.js";
import { confirmSheet, el, friendlyError, svgIcon } from "./ui.js";

export const APP_VERSION = "2.0.0 — Dec 2026";
export const FETCH_TIMEOUT_MS = 6000;

export const state = {
  user: null,
  products: [],
  categories: [],
  settings: { brand_name: "Angels Woodcraft", logo_shape: "circle", show_brand_text: true },
  navItems: [],
  pages: [],
  posts: [],
  countsMap: new Map(),
  loading: false,
  loadError: "",
  dirty: false,
  productFilters: {
    status: "all",
    q: "",
    categoryId: "",
    sort: "newest"
  }
};

export function setDirty(val) {
  state.dirty = Boolean(val);
}

export function getProductClicks(productId) {
  const c = state.countsMap.get(productId) || { shopee: 0, tiktok: 0, lazada: 0 };
  const shopee = Number(c.shopee) || 0;
  const tiktok = Number(c.tiktok) || 0;
  const lazada = Number(c.lazada) || 0;
  return { shopee, tiktok, lazada, total: shopee + tiktok + lazada };
}

export function updateDraftBadge() {
  const badge = document.getElementById("nav-drafts-badge");
  if (!badge) return;
  const drafts = state.products.filter((p) => p && p.published === false).length;
  if (drafts > 0) {
    badge.textContent = String(drafts);
    badge.hidden = false;
  } else {
    badge.textContent = "0";
    badge.hidden = true;
  }
}

export function syncBrandChrome() {
  const loginBrand = document.getElementById("login-brand");
  const sidebarBrand = document.getElementById("sidebar-brand");
  if (loginBrand) renderBrandLockup(loginBrand, state.settings, { sizePx: 42 });
  if (sidebarBrand) renderBrandLockup(sidebarBrand, state.settings, { sizePx: 38 });
  applyBrandHead(state.settings);
}

function withTimeout(promise, ms = FETCH_TIMEOUT_MS) {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms / 1000}s`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export async function loadAllData({ forceRefresh = false } = {}) {
  state.loading = true;
  state.loadError = "";
  try {
    const [products, categories, settings, navItems, countsMap, pages, posts] = await withTimeout(
      Promise.all([
        getProducts({ includeDrafts: true, forceRefresh }),
        getCategories({ forceRefresh }),
        getSettings({ forceRefresh }),
        getNav({ forceRefresh }),
        getClickCounts(),
        getPages({ includeDrafts: true, forceRefresh }),
        getPosts({ includeDrafts: true, forceRefresh })
      ])
    );
    state.products = Array.isArray(products) ? products : [];
    state.categories = Array.isArray(categories) ? categories : [];
    state.settings = settings || state.settings;
    state.navItems = Array.isArray(navItems) ? navItems : [];
    state.countsMap = countsMap instanceof Map ? countsMap : new Map();
    state.pages = Array.isArray(pages) ? pages : [];
    state.posts = Array.isArray(posts) ? posts : [];
    syncBrandChrome();
    updateDraftBadge();
  } catch (err) {
    state.loadError = friendlyError(err);
  } finally {
    state.loading = false;
  }
}

export function parseRoute(rawHash = window.location.hash) {
  const clean = String(rawHash || "#/home").replace(/^#/, "").replace(/\/+$/, "") || "/home";
  const path = clean.startsWith("/") ? clean : `/${clean}`;
  const parts = path.split("/").filter(Boolean);
  const seg0 = parts[0] || "home";

  if (seg0 === "home") return { name: "home", tab: "home", subscreen: false, hash: "#/home", depth: 0 };
  if (seg0 === "products") {
    if (!parts[1]) return { name: "products", tab: "products", subscreen: false, hash: "#/products", depth: 0 };
    if (parts[1] === "new") return { name: "product-editor", tab: "products", subscreen: true, id: null, isNew: true, hash: "#/products/new", depth: 1 };
    return { name: "product-editor", tab: "products", subscreen: true, id: decodeURIComponent(parts[1]), isNew: false, hash: `#/products/${parts[1]}`, depth: 1 };
  }
  if (seg0 === "content") {
    if (!parts[1]) return { name: "content", tab: "content", subscreen: false, hash: "#/content", depth: 0 };
    if (parts[1] === "categories") return { name: "categories", tab: "content", subscreen: true, hash: "#/content/categories", depth: 1 };
    if (parts[1] === "nav") return { name: "nav", tab: "content", subscreen: true, hash: "#/content/nav", depth: 1 };
    if (parts[1] === "pages") {
      if (!parts[2]) return { name: "pages", tab: "content", subscreen: true, hash: "#/content/pages", depth: 1 };
      if (parts[2] === "new") return { name: "page-editor", tab: "content", subscreen: true, slug: null, isNew: true, hash: "#/content/pages/new", depth: 2 };
      return { name: "page-editor", tab: "content", subscreen: true, slug: decodeURIComponent(parts[2]), isNew: false, hash: `#/content/pages/${parts[2]}`, depth: 2 };
    }
    if (parts[1] === "journal") {
      if (!parts[2]) return { name: "journal", tab: "content", subscreen: true, hash: "#/content/journal", depth: 1 };
      if (parts[2] === "new") return { name: "journal-editor", tab: "content", subscreen: true, id: null, isNew: true, hash: "#/content/journal/new", depth: 2 };
      return { name: "journal-editor", tab: "content", subscreen: true, id: decodeURIComponent(parts[2]), isNew: false, hash: `#/content/journal/${parts[2]}`, depth: 2 };
    }
  }
  if (seg0 === "brand") {
    if (!parts[1]) return { name: "brand", tab: "brand", subscreen: false, hash: "#/brand", depth: 0 };
    return { name: `brand-${parts[1]}`, tab: "brand", subscreen: true, section: parts[1], hash: `#/brand/${parts[1]}`, depth: 1 };
  }
  if (seg0 === "me") return { name: "me", tab: "me", subscreen: false, hash: "#/me", depth: 0 };
  return { name: "home", tab: "home", subscreen: false, hash: "#/home", depth: 0 };
}

export function setTopbar({ visible = false, title = "", statusText = "", statusKind = "draft", backHash = "#/home", onBack = null, actionNode = null } = {}) {
  const bar = document.getElementById("app-topbar");
  const backBtn = document.getElementById("topbar-back");
  const titleEl = document.getElementById("topbar-title");
  const statusEl = document.getElementById("topbar-status");
  const actionSlot = document.getElementById("topbar-action");
  if (!bar || !backBtn || !titleEl || !statusEl || !actionSlot) return;

  bar.hidden = !visible;
  if (!visible) return;

  backBtn.textContent = "";
  backBtn.appendChild(svgIcon("back", 22));
  backBtn.onclick = () => {
    if (typeof onBack === "function") onBack();
    else navigate(backHash);
  };

  titleEl.textContent = title;
  if (statusText) {
    statusEl.textContent = statusText;
    statusEl.className = `status-chip ${statusKind}`;
    statusEl.hidden = false;
  } else {
    statusEl.hidden = true;
  }
  actionSlot.textContent = "";
  if (actionNode) actionSlot.appendChild(actionNode);
}

export function setEditorBar({ visible = false, statusText = "", statusKind = "muted", buttons = [] } = {}) {
  const bar = document.getElementById("editor-bar");
  if (!bar) return;
  bar.hidden = !visible;
  bar.textContent = "";
  if (!visible) return;

  if (statusText) {
    bar.appendChild(el("div", { class: `editor-bar-status msg ${statusKind}`, "aria-live": "polite" }, statusText));
  }
  if (buttons.length) {
    const row = el("div", { class: "editor-bar-row" });
    if (buttons.length === 1) row.style.gridTemplateColumns = "1fr";
    buttons.forEach((b) => row.appendChild(b));
    bar.appendChild(row);
  }
}

export function updateEditorBarStatus(text, kind = "muted") {
  const bar = document.getElementById("editor-bar");
  if (!bar || bar.hidden) return;
  let st = bar.querySelector(".editor-bar-status");
  if (!st) {
    st = el("div", { class: "editor-bar-status msg", "aria-live": "polite" });
    bar.prepend(st);
  }
  st.className = `editor-bar-status msg ${kind}`;
  st.textContent = text;
}

const scrollByHash = new Map();
let currentHash = "#/home";
let currentDepth = 0;
let suppressHashGuard = false;
let routeRenderer = null;

export function navigate(targetHash, { replace = false } = {}) {
  const normalized = targetHash.startsWith("#") ? targetHash : `#${targetHash}`;
  if (replace) {
    window.history.replaceState(null, "", normalized);
    handleRouteChange();
  } else {
    window.location.hash = normalized;
  }
}

export async function handleRouteChange() {
  if (!routeRenderer) return;
  const nextHash = window.location.hash || "#/home";
  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/home");
  }

  if (suppressHashGuard) {
    suppressHashGuard = false;
    return;
  }

  if (state.dirty && nextHash !== currentHash) {
    const ok = await confirmSheet({
      title: "Discard unsaved changes?",
      message: "You have edits that have not been saved yet.",
      confirmLabel: "Discard",
      cancelLabel: "Keep editing",
      danger: true
    });
    if (!ok) {
      suppressHashGuard = true;
      window.location.hash = currentHash;
      return;
    }
    setDirty(false);
  }

  scrollByHash.set(currentHash, window.scrollY || 0);
  const route = parseRoute(nextHash);
  const direction = route.depth > currentDepth ? "forward" : (route.depth < currentDepth ? "back" : "none");
  const isReturning = direction === "back";
  currentHash = route.hash;
  currentDepth = route.depth;

  document.body.classList.toggle("is-subscreen", route.subscreen);

  // Highlight active nav tab
  document.querySelectorAll("#app-nav .nav-item").forEach((a) => {
    const active = a.getAttribute("data-nav") === route.tab;
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  const screen = document.getElementById("app-screen");
  if (!screen) return;
  screen.classList.remove("screen-enter-forward", "screen-enter-back");
  setEditorBar({ visible: false });
  setTopbar({ visible: false });
  screen.textContent = "";

  routeRenderer(route, screen);

  if (direction === "forward") screen.classList.add("screen-enter-forward");
  else if (direction === "back") screen.classList.add("screen-enter-back");

  const savedY = isReturning ? (scrollByHash.get(route.hash) || 0) : 0;
  requestAnimationFrame(() => {
    window.scrollTo(0, savedY);
    const heading = document.getElementById("topbar-title");
    const mainH1 = screen.querySelector("h1");
    const focusTarget = (route.subscreen && heading && !heading.closest("[hidden]")) ? heading : mainH1;
    if (focusTarget) {
      focusTarget.setAttribute("tabindex", "-1");
      if (typeof focusTarget.focus === "function") focusTarget.focus({ preventScroll: true });
    }
  });
}

export function startRouter(renderer) {
  routeRenderer = renderer;
  window.addEventListener("hashchange", handleRouteChange);
  window.addEventListener("beforeunload", (e) => {
    if (!state.dirty) return;
    e.preventDefault();
    e.returnValue = "";
  });
  handleRouteChange();
}
