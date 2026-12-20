import { SUPABASE_CDN_URL, SUPABASE_URL, SUPABASE_ANON_KEY, isSupabaseConfigured } from "./supabase-config.js";

export const ALLOWED_DOMAINS = [
  "shopee.ph",
  "shopee.com",
  "shp.ee",
  "tiktok.com",
  "vt.tiktok.com",
  "lazada.com.ph",
  "s.lazada.com.ph",
  "lazada.com"
];

export const HERO_THEMES = {
  walnut: {
    stage: "#24130a",
    ink: "#faf6ee",
    muted: "#d8c6b3",
    pill: "#e6a64a",
    fill: "#d98a22",
    fillInk: "#2a160b",
    line: "#d98a22",
    lineInk: "#faf6ee",
    navInk: "#faf6ee"
  },
  linen: {
    stage: "#ded3c4",
    ink: "#2a160b",
    muted: "#5b4636",
    pill: "#9a5a12",
    fill: "#d98a22",
    fillInk: "#2a160b",
    line: "#3b2012",
    lineInk: "#3b2012",
    navInk: "#2a160b"
  },
  charcoal: {
    stage: "#0e0f0d",
    ink: "#faf6ee",
    muted: "#cfc2b2",
    pill: "#e6a64a",
    fill: "#d98a22",
    fillInk: "#2a160b",
    line: "#e6a64a",
    lineInk: "#faf6ee",
    navInk: "#faf6ee"
  },
  cream: {
    stage: "#f6efe3",
    ink: "#3b2012",
    muted: "#5b4636",
    pill: "#9a5a12",
    fill: "#d98a22",
    fillInk: "#2a160b",
    line: "#3b2012",
    lineInk: "#3b2012",
    navInk: "#3b2012"
  }
};

export const BUILTIN_PAGE_SLUGS = ["story", "contact", "journal"];
export const RESERVED_PAGE_SLUGS = ["admin", "shop", "product", "story", "contact", "journal", "p", "assets", "api"];

const STORAGE_BUCKET = "site-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MARKETPLACE_KEYS = ["shopee", "tiktok", "lazada"];
const BUILTIN_NAV_KINDS = ["home", "shop", "story", "contact", "journal"];

const DEFAULT_CATEGORIES = [
  { id: "cat-kitchen-dining", name: "Kitchen & Dining", slug: "kitchen-dining", sort_order: 1 },
  { id: "cat-wall-decor", name: "Wall Decor", slug: "wall-decor", sort_order: 2 },
  { id: "cat-home-decor", name: "Home Decor", slug: "home-decor", sort_order: 3 },
  { id: "cat-souvenirs-keepsakes", name: "Souvenirs & Keepsakes", slug: "souvenirs-keepsakes", sort_order: 4 }
];

const DEFAULT_SETTINGS = {
  id: 1,
  brand_name: "Angels Woodcraft",
  tagline: "Hand-Carved Philippine Ironwood (Magkuno)",
  logo_url: "",
  logo_thumb_url: "",
  logo_shape: "circle",
  show_brand_text: true,
  address: "Bretania, San Agustin, Surigao del Sur",
  hours: "",
  phone: "",
  email: "",
  facebook_url: "",
  messenger_url: "",
  map_url: "",
  affiliate_note: "",
  updated_at: null
};

const DEFAULT_NAV = [
  { id: "nav-home", label: "Home", kind: "home", url: "", position: 1, visible: true },
  { id: "nav-shop", label: "Shop", kind: "shop", url: "", position: 2, visible: true },
  { id: "nav-story", label: "Our Story", kind: "story", url: "", position: 3, visible: true },
  { id: "nav-contact", label: "Visit Us", kind: "contact", url: "", position: 4, visible: true },
  { id: "nav-journal", label: "Journal", kind: "journal", url: "", position: 5, visible: false }
];

const DEFAULT_PAGES = {
  story: {
    slug: "story",
    title: "Our Story",
    body: "[Editable placeholder] Angels Woodcraft is a small family workshop and souvenir store in Bretania, San Agustin, Surigao del Sur.\n\nEach serving tray, board, and plate is hand-carved from genuine Philippine ironwood (magkuno), prized for its density, deep grain, and heirloom durability.",
    published: true,
    cover_url: "",
    sort_order: 1,
    updated_at: null
  },
  contact: {
    slug: "contact",
    title: "Visit Us",
    body: "[Editable placeholder] Find our souvenir store in Bretania, San Agustin, Surigao del Sur.\n\nMessage us on Facebook or Messenger for custom orders and inquiries.",
    published: true,
    cover_url: "",
    sort_order: 2,
    updated_at: null
  },
  journal: {
    slug: "journal",
    title: "Journal",
    body: "[Editable placeholder] Notes from our family workshop in Bretania, San Agustin.",
    published: true,
    cover_url: "",
    sort_order: 3,
    updated_at: null
  }
};

const DEFAULT_PRODUCT_EXTRAS = {
  "heirloom-tray": {
    theme: "walnut",
    hero_pill: "HAND-CARVED",
    hero_headline: "Feast / Tray",
    hero_body: "Carved from one piece of Philippine ironwood (magkuno).\nMade for the table that gathers everyone.",
    alt_text: "Hand-carved Philippine ironwood (magkuno) heirloom lechon-style serving tray showcasing rich dark heartwood and sweeping natural grain",
    description: "Hand-carved from a single piece of Philippine ironwood (magkuno) by our family workshop in Bretania, San Agustin, Surigao del Sur."
  },
  "grand-board": {
    theme: "linen",
    hero_pill: "WITH HANDLE",
    hero_headline: "Grand / Board",
    hero_body: "A long, deep-polished board for platters and sharing.\nDense, strong and made to last.",
    alt_text: "Long hand-carved Philippine ironwood (magkuno) serving board with sculpted handle and dense, deep-polished grain",
    description: "Long, deep-polished Philippine ironwood serving board with a sculpted handle, built for sharing platters and lasting generations."
  },
  "round-plate": {
    theme: "charcoal",
    hero_pill: "EVERYDAY",
    hero_headline: "Round / Plate",
    hero_body: "Smooth, hand-finished ironwood for everyday meals.\nNatural grain, no two alike.",
    alt_text: "Smooth, hand-finished round Philippine ironwood (magkuno) plate revealing interlocking dark mineral-toned wood grain",
    description: "Smooth, hand-finished magkuno ironwood plate shaped for daily meals, showcasing one-of-a-kind natural grain."
  }
};

const DEFAULT_FALLBACK = [
  {
    id: "heirloom-tray",
    name: "Heirloom Tray",
    slide: 1,
    featured: true,
    hero_order: 1,
    sort_order: 1,
    published: true,
    cutout_url: "/assets/products/slide1.png",
    links: {
      shopee: "https://shopee.ph/REPLACE_ME_HEIRLOOM_TRAY",
      tiktok: "https://shop.tiktok.com/REPLACE_ME_HEIRLOOM_TRAY",
      lazada: "https://www.lazada.com.ph/REPLACE_ME_HEIRLOOM_TRAY"
    }
  },
  {
    id: "grand-board",
    name: "Grand Board",
    slide: 2,
    featured: true,
    hero_order: 2,
    sort_order: 2,
    published: true,
    cutout_url: "/assets/products/slide2.png",
    links: {
      shopee: "https://shopee.ph/REPLACE_ME_GRAND_BOARD",
      tiktok: "https://shop.tiktok.com/REPLACE_ME_GRAND_BOARD",
      lazada: "https://www.lazada.com.ph/REPLACE_ME_GRAND_BOARD"
    }
  },
  {
    id: "round-plate",
    name: "Round Plate",
    slide: 3,
    featured: true,
    hero_order: 3,
    sort_order: 3,
    published: true,
    cutout_url: "/assets/products/slide3.png",
    links: {
      shopee: "https://shopee.ph/REPLACE_ME_ROUND_PLATE",
      tiktok: "https://shop.tiktok.com/REPLACE_ME_ROUND_PLATE",
      lazada: "https://www.lazada.com.ph/REPLACE_ME_ROUND_PLATE"
    }
  }
];

export const CACHE_TTL_MS = 60_000;
export const FETCH_TIMEOUT_MS = 6000;
const REST_RETRY_DELAY_MS = 400;
const SESSION_PREFIX = "aw_cache_v1:";
const PUB_CACHE_PREFIX = "aw_pub_v2:";

let clientPromise = null;
const productsCache = { public: null, drafts: null };
let categoriesCache = null;
let settingsCache = null;
let navCache = null;
const pagesCache = { public: null, drafts: null };
const pageCache = new Map();
const postsCache = { public: null, drafts: null };

let activeFetchCount = 0;
const fetchListeners = new Set();
let fallbackNotified = false;
const fallbackListeners = new Set();

function emitFetchActivity() {
  const active = activeFetchCount > 0;
  fetchListeners.forEach((cb) => {
    try { cb(active); } catch {}
  });
}

export function subscribeFetchActivity(cb) {
  if (typeof cb !== "function") return () => {};
  fetchListeners.add(cb);
  try { cb(activeFetchCount > 0); } catch {}
  return () => fetchListeners.delete(cb);
}

export function subscribeFallbackNotice(cb) {
  if (typeof cb !== "function") return () => {};
  fallbackListeners.add(cb);
  try { cb(fallbackNotified); } catch {}
  return () => fallbackListeners.delete(cb);
}

function notifyFallbackNotice() {
  fallbackNotified = true;
  fallbackListeners.forEach((cb) => {
    try { cb(true); } catch {}
  });
}

function clearFallbackNotice() {
  if (!fallbackNotified) return;
  fallbackNotified = false;
  fallbackListeners.forEach((cb) => {
    try { cb(false); } catch {}
  });
}

async function trackFetch(fn) {
  activeFetchCount += 1;
  if (activeFetchCount === 1) emitFetchActivity();
  try {
    return await fn();
  } finally {
    activeFetchCount = Math.max(0, activeFetchCount - 1);
    if (activeFetchCount === 0) emitFetchActivity();
  }
}

function withTimeout(promise, ms = FETCH_TIMEOUT_MS) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Request timed out after ${ms}ms`));
    }, ms);
    if (timer && typeof timer.unref === "function") {
      timer.unref();
    }
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function sleep(ms) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    if (t && typeof t.unref === "function") t.unref();
  });
}

function isMissingColumnError(err) {
  if (!err) return false;
  return err.code === "42703" || /column .* does not exist/i.test(String(err.message || ""));
}

async function restRequest(pathAndQuery, { method = "GET", body, timeoutMs = FETCH_TIMEOUT_MS, retries = 1, keepalive = false } = {}) {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 0, error: { message: "Supabase not configured" } };
  }
  const baseUrl = String(SUPABASE_URL || "").replace(/\/+$/, "");
  const url = `${baseUrl}/rest/v1/${pathAndQuery}`;
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    Accept: "application/json"
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let attempt = 0;
  while (true) {
    let controller = null;
    let timer = null;
    try {
      const fetchOpts = { method, headers, keepalive: Boolean(keepalive) };
      if (body !== undefined) {
        fetchOpts.body = typeof body === "string" ? body : JSON.stringify(body);
      }
      if (typeof AbortController === "function") {
        controller = new AbortController();
        fetchOpts.signal = controller.signal;
        timer = setTimeout(() => {
          try { controller.abort(); } catch {}
        }, timeoutMs);
        if (timer && typeof timer.unref === "function") timer.unref();
      }

      const res = await withTimeout(fetch(url, fetchOpts), timeoutMs + 50);
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      if (res.ok) {
        if (res.status === 204) return { ok: true, status: 204, data: null };
        const text = await res.text();
        if (!text) return { ok: true, status: res.status, data: null };
        return { ok: true, status: res.status, data: JSON.parse(text) };
      }

      let errPayload = null;
      try {
        errPayload = await res.json();
      } catch {
        errPayload = { message: `HTTP ${res.status}` };
      }

      // Retry transient server/rate-limit/timeout statuses once
      const transient = res.status >= 500 || res.status === 408 || res.status === 429;
      if (transient && attempt < retries) {
        attempt += 1;
        await sleep(REST_RETRY_DELAY_MS);
        continue;
      }

      return {
        ok: false,
        status: res.status,
        error: errPayload || { message: `HTTP ${res.status}` }
      };
    } catch (err) {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (attempt < retries) {
        attempt += 1;
        await sleep(REST_RETRY_DELAY_MS);
        continue;
      }
      return {
        ok: false,
        status: 0,
        error: { message: (err && err.message) || "Network request failed" }
      };
    }
  }
}

export function dataSignature(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

export function hasLiveProductLinks(product) {
  if (!product || !product.links) return false;
  for (const key of MARKETPLACE_KEYS) {
    const raw = typeof product.links[key] === "string" ? product.links[key].trim() : "";
    if (raw && /^https:\/\//i.test(raw) && !/REPLACE_ME/i.test(raw)) {
      return true;
    }
  }
  return false;
}

function readLocalEntry(key) {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(`${PUB_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.at !== "number" || parsed.data === undefined || parsed.data === null) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalEntry(key, data, { allowEmptyArray = false } = {}) {
  try {
    if (typeof localStorage === "undefined") return;
    if (data === null || data === undefined) return;
    if (Array.isArray(data) && data.length === 0 && !allowEmptyArray) return;
    localStorage.setItem(`${PUB_CACHE_PREFIX}${key}`, JSON.stringify({ data, at: Date.now() }));
  } catch {
    // Ignore storage quota / disabled storage errors in private or in-app WebViews.
  }
}

function clearPublicCache(prefix = "") {
  try {
    if (typeof localStorage !== "undefined") {
      const fullPrefix = `${PUB_CACHE_PREFIX}${prefix}`;
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(fullPrefix)) toRemove.push(k);
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    // Ignore storage errors.
  }
  try {
    if (typeof sessionStorage !== "undefined") {
      const fullPrefix = `${SESSION_PREFIX}${prefix}`;
      const toRemove = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith(fullPrefix)) toRemove.push(k);
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k));
    }
  } catch {
    // Ignore storage errors.
  }
}

function clearSessionCache(prefix = "") {
  clearPublicCache(prefix);
}

function isFresh(entry) {
  return Boolean(entry && (Date.now() - entry.at) < CACHE_TTL_MS);
}

function cachedPublicRead({
  sessionKey,
  getMem,
  setMem,
  forceRefresh = false,
  fetchRemote,
  getFallback,
  allowEmptyArray = false,
  allowNull = false,
  onUpdate
}) {
  const existing = getMem();
  if (!forceRefresh && isFresh(existing)) {
    return existing.promise;
  }

  // Persistent stale-while-revalidate: serve last cached value instantly regardless of age
  if (!forceRefresh && sessionKey) {
    const cached = readLocalEntry(sessionKey);
    if (cached && cached.data !== undefined && cached.data !== null) {
      const canUse = !Array.isArray(cached.data) || cached.data.length > 0 || allowEmptyArray;
      if (canUse) {
        const quick = Promise.resolve(cached.data);
        setMem({ promise: quick, at: cached.at });
        const prevSig = dataSignature(cached.data);

        // Background revalidation (never blocks first paint, never overwrites cache on error/empty)
        trackFetch(async () => {
          try {
            const fresh = await fetchRemote();
            const validFresh =
              fresh !== undefined &&
              fresh !== null &&
              (!Array.isArray(fresh) || fresh.length > 0 || allowEmptyArray);
            if (validFresh) {
              writeLocalEntry(sessionKey, fresh, { allowEmptyArray });
              setMem({ promise: Promise.resolve(fresh), at: Date.now() });
              clearFallbackNotice();
              if (typeof onUpdate === "function" && dataSignature(fresh) !== prevSig) {
                try { onUpdate(fresh); } catch {}
              }
            }
          } catch {
            // Keep existing valid cached entry intact.
          }
        }).catch(() => {});

        return quick;
      }
    }
  }

  const promise = trackFetch(async () => {
    try {
      const fresh = await fetchRemote();
      if (fresh === null && allowNull) {
        clearFallbackNotice();
        if (typeof onUpdate === "function") {
          try { onUpdate(null); } catch {}
        }
        return null;
      }
      const validFresh =
        fresh !== undefined &&
        fresh !== null &&
        (!Array.isArray(fresh) || fresh.length > 0 || allowEmptyArray);
      if (validFresh && sessionKey) {
        writeLocalEntry(sessionKey, fresh, { allowEmptyArray });
      }
      if (validFresh) {
        clearFallbackNotice();
        if (typeof onUpdate === "function") {
          try { onUpdate(fresh); } catch {}
        }
        return fresh;
      }
      throw new Error("Empty response");
    } catch {
      const stale = sessionKey ? readLocalEntry(sessionKey) : null;
      if (isSupabaseConfigured()) {
        notifyFallbackNotice();
      }
      if (stale && stale.data !== undefined && stale.data !== null) {
        return stale.data;
      }
      return getFallback();
    }
  });

  setMem({ promise, at: Date.now() });
  return promise;
}

export function getCachedProducts() {
  const entry = readLocalEntry("products:public");
  if (entry && Array.isArray(entry.data) && entry.data.length > 0) {
    return { data: entry.data.map(normalizeProduct), fromCache: true };
  }
  return { data: getFallbackProducts(), fromCache: false };
}

export function getCachedCategories() {
  const entry = readLocalEntry("categories");
  if (entry && Array.isArray(entry.data) && entry.data.length > 0) {
    return { data: entry.data, fromCache: true };
  }
  return { data: DEFAULT_CATEGORIES.map((c) => ({ ...c })), fromCache: false };
}

export function getCachedSettings() {
  const entry = readLocalEntry("settings");
  if (entry && entry.data && typeof entry.data === "object") {
    return { data: { ...DEFAULT_SETTINGS, ...entry.data }, fromCache: true };
  }
  return { data: { ...DEFAULT_SETTINGS }, fromCache: false };
}

export function getCachedNav() {
  const entry = readLocalEntry("nav");
  if (entry && Array.isArray(entry.data) && entry.data.length > 0) {
    return { data: entry.data, fromCache: true };
  }
  return { data: DEFAULT_NAV.map((n) => ({ ...n })), fromCache: false };
}

export function getCachedPage(slug) {
  const key = String(slug || "").trim();
  const entry = readLocalEntry(`page:public:${key}`);
  if (entry && entry.data && typeof entry.data === "object") {
    return { data: normalizePage(entry.data), fromCache: true };
  }
  if (DEFAULT_PAGES[key]) {
    return { data: normalizePage(DEFAULT_PAGES[key]), fromCache: false };
  }
  return { data: null, fromCache: false };
}

export function getCachedPosts() {
  const entry = readLocalEntry("posts:public");
  if (entry && Array.isArray(entry.data)) {
    return { data: entry.data.map(normalizePost), fromCache: true };
  }
  return { data: [], fromCache: false };
}

export function resolveNavHref(item) {
  if (!item) return "/";
  const kind = item.kind;
  if (kind === "home") return "/";
  if (kind === "shop") return "/shop";
  if (kind === "story") return "/story";
  if (kind === "contact") return "/contact";
  if (kind === "journal") return "/journal";
  if (kind === "custom") {
    const res = validateNavUrl(item.url);
    return res.ok ? res.url : "#";
  }
  return "/";
}

export function placeholderThumbSvg(seed = 1) {
  const idx = ((Number(seed) || 1) - 1) % 3;
  const shapes = [
    `<ellipse cx="90" cy="64" rx="68" ry="34" fill="#694d36"/>`,
    `<rect x="18" y="42" width="120" height="44" rx="14" fill="#654a34"/><rect x="134" y="54" width="28" height="20" rx="8" fill="#654a34"/>`,
    `<circle cx="90" cy="64" r="46" fill="#684d37"/>`
  ];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 128">${shapes[idx]}</svg>`)}`;
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateLink(raw) {
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!url) {
    return { ok: true, url: "", warning: "", error: "" };
  }
  if (url.length >= 2048) {
    return { ok: false, url, warning: "", error: "Link must be under 2048 characters." };
  }
  if (!/^https:\/\//i.test(url)) {
    return { ok: false, url, warning: "", error: "Only https:// links are allowed." };
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, url, warning: "", error: "Enter a valid https:// URL." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, url, warning: "", error: "Only https:// links are allowed." };
  }

  const normalizedUrl = url.replace(/^https:\/\//i, "https://");
  const host = parsed.hostname.toLowerCase();
  const matched = ALLOWED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  const warning = matched ? "" : "Unrecognized domain — double-check this marketplace link.";
  return { ok: true, url: normalizedUrl, warning, error: "" };
}

export function validateNavUrl(raw) {
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!url) {
    return { ok: false, url: "", error: "URL is required for custom links." };
  }
  if (/^(javascript|data|vbscript):/i.test(url)) {
    return { ok: false, url, error: "Unsafe URL scheme rejected." };
  }
  if (url.startsWith("/")) {
    if (url.startsWith("//") || /\s/.test(url) || url.length >= 512) {
      return { ok: false, url, error: "Relative paths must start with a single / and contain no spaces." };
    }
    return { ok: true, url, error: "" };
  }
  const res = validateLink(url);
  return { ok: res.ok, url: res.url, error: res.error };
}

export function validateOptionalUrl(raw, { allowRelative = false } = {}) {
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!url) return { ok: true, url: "", error: "" };
  if (/^(javascript|data|vbscript):/i.test(url)) {
    return { ok: false, url, error: "Unsafe URL scheme rejected." };
  }
  if (allowRelative && url.startsWith("/")) {
    if (url.startsWith("//") || /\s/.test(url) || url.length >= 512) {
      return { ok: false, url, error: "Enter a valid /path or https:// URL." };
    }
    return { ok: true, url, error: "" };
  }
  const res = validateLink(url);
  return { ok: res.ok, url: res.url, error: res.error };
}

export function deriveHeroCopy(product) {
  const name = String((product && product.name) || "Magkuno Craft").trim();
  const pill = String((product && product.hero_pill) || "").trim() || "HAND-CARVED";

  const rawHead = String((product && product.hero_headline) || "").trim();
  let headline;
  if (rawHead.includes("/")) {
    const parts = rawHead.split("/").map((s) => s.trim()).filter(Boolean);
    headline = [parts[0] || name, parts[1] || "Craft"];
  } else if (rawHead) {
    const words = rawHead.split(/\s+/);
    headline = words.length > 1
      ? [words.slice(0, -1).join(" "), words[words.length - 1]]
      : [words[0], "Craft"];
  } else {
    const words = name.split(/\s+/);
    headline = words.length > 1
      ? [words.slice(0, -1).join(" "), words[words.length - 1]]
      : [words[0], "Craft"];
  }

  const rawBody = String((product && product.hero_body) || "").trim();
  let body;
  if (rawBody.includes("\n")) {
    const lines = rawBody.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    body = [lines[0] || "", lines[1] || ""];
  } else if (rawBody) {
    body = [rawBody, "Hand-carved Philippine ironwood (magkuno)."];
  } else {
    const desc = String((product && product.description) || "").trim();
    const sentences = desc.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    body = [
      sentences[0] || `Hand-carved Philippine ironwood ${name.toLowerCase()}.`,
      sentences[1] || "Dense, durable, and shaped by hand."
    ];
  }

  return { pill, headline, body };
}

function normalizeProduct(item) {
  const id = String(item.id);
  const extra = DEFAULT_PRODUCT_EXTRAS[id] || {};
  const links = item && item.links ? item.links : item || {};
  const slideNum = Number(item.slide) || 0;
  const theme = HERO_THEMES[item.theme] ? item.theme : (extra.theme || "walnut");
  const cutout = typeof item.cutout_url === "string" && item.cutout_url.trim()
    ? item.cutout_url.trim()
    : (slideNum >= 1 && slideNum <= 3 ? `/assets/products/slide${slideNum}.png` : "");

  return {
    id,
    name: String(item.name || ""),
    slug: typeof item.slug === "string" && item.slug.trim() ? item.slug.trim() : id,
    slide: slideNum,
    description: typeof item.description === "string" ? item.description : (extra.description || ""),
    category_id: item.category_id ?? null,
    cutout_url: cutout,
    cutout_thumb_url: typeof item.cutout_thumb_url === "string" && item.cutout_thumb_url.trim()
      ? item.cutout_thumb_url.trim()
      : "",
    gallery: Array.isArray(item.gallery) ? item.gallery.filter((u) => typeof u === "string" && u.trim()) : [],
    gallery_thumbs: Array.isArray(item.gallery_thumbs)
      ? item.gallery_thumbs.map((u) => (typeof u === "string" ? u.trim() : ""))
      : [],
    alt_text: typeof item.alt_text === "string" && item.alt_text.trim()
      ? item.alt_text.trim()
      : (extra.alt_text || `${item.name || "Magkuno wood craft"} hand-carved from Philippine ironwood`),
    featured: typeof item.featured === "boolean" ? item.featured : slideNum >= 1 && slideNum <= 3,
    hero_order: Number.isFinite(Number(item.hero_order)) && Number(item.hero_order) > 0
      ? Number(item.hero_order)
      : (slideNum || 0),
    theme,
    hero_pill: typeof item.hero_pill === "string" ? item.hero_pill : (extra.hero_pill || ""),
    hero_headline: typeof item.hero_headline === "string" ? item.hero_headline : (extra.hero_headline || ""),
    hero_body: typeof item.hero_body === "string" ? item.hero_body : (extra.hero_body || ""),
    published: typeof item.published === "boolean" ? item.published : true,
    sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : slideNum,
    links: {
      shopee: typeof links.shopee === "string" ? links.shopee : "",
      tiktok: typeof links.tiktok === "string" ? links.tiktok : "",
      lazada: typeof links.lazada === "string" ? links.lazada : ""
    },
    updatedAt: item.updated_at ?? item.updatedAt ?? null
  };
}

export function getFallbackProducts() {
  const source = Array.isArray(globalThis.PRODUCTS) && globalThis.PRODUCTS.length
    ? globalThis.PRODUCTS
    : DEFAULT_FALLBACK;
  return source.map(normalizeProduct).sort((a, b) => a.sort_order - b.sort_order || a.slide - b.slide);
}

export async function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (!clientPromise) {
    clientPromise = (async () => {
      const mod = await import(SUPABASE_CDN_URL);
      return mod.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    })().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

function invalidateProductsCache() {
  productsCache.public = null;
  productsCache.drafts = null;
  clearSessionCache("products:");
}

export async function getProducts({ includeDrafts = false, forceRefresh = false, onUpdate } = {}) {
  const key = includeDrafts ? "drafts" : "public";

  if (includeDrafts) {
    const fetchAdminRemote = async () => {
      const fallback = getFallbackProducts();
      const supabase = await getSupabase();
      if (!supabase) return fallback;

      let query = supabase
        .from("products")
        .select("id, name, slug, slide, description, category_id, cutout_url, cutout_thumb_url, gallery, gallery_thumbs, alt_text, featured, hero_order, theme, hero_pill, hero_headline, hero_body, published, sort_order, shopee, tiktok, lazada, updated_at")
        .order("sort_order", { ascending: true })
        .order("hero_order", { ascending: true })
        .order("slide", { ascending: true });

      let { data, error } = await query;

      if (isMissingColumnError(error)) {
        const mid = await supabase
          .from("products")
          .select("id, name, slug, slide, description, category_id, cutout_url, gallery, alt_text, featured, hero_order, theme, hero_pill, hero_headline, hero_body, published, sort_order, shopee, tiktok, lazada, updated_at")
          .order("sort_order", { ascending: true })
          .order("hero_order", { ascending: true })
          .order("slide", { ascending: true });
        data = mid.data;
        error = mid.error;
      }

      if (isMissingColumnError(error)) {
        const legacy = await supabase
          .from("products")
          .select("id, name, slide, shopee, tiktok, lazada, updated_at")
          .order("slide", { ascending: true });
        data = legacy.data;
        error = legacy.error;
      }

      if (error) throw error;
      if (!Array.isArray(data) || data.length === 0) return fallback;
      return data.map(normalizeProduct);
    };

    if (!forceRefresh && isFresh(productsCache.drafts)) return productsCache.drafts.promise;
    const promise = trackFetch(async () => {
      try {
        return await withTimeout(fetchAdminRemote(), FETCH_TIMEOUT_MS);
      } catch {
        return getFallbackProducts();
      }
    });
    productsCache.drafts = { promise, at: Date.now() };
    return promise;
  }

  const fetchPublicRemote = async () => {
    if (!isSupabaseConfigured()) throw new Error("Supabase not configured");

    let res = await restRequest(
      "products?select=id,name,slug,slide,description,category_id,cutout_url,cutout_thumb_url,gallery,gallery_thumbs,alt_text,featured,hero_order,theme,hero_pill,hero_headline,hero_body,published,sort_order,shopee,tiktok,lazada,updated_at&published=eq.true&order=sort_order.asc,hero_order.asc,slide.asc"
    );

    if (!res.ok && isMissingColumnError(res.error)) {
      res = await restRequest(
        "products?select=id,name,slug,slide,description,category_id,cutout_url,gallery,alt_text,featured,hero_order,theme,hero_pill,hero_headline,hero_body,published,sort_order,shopee,tiktok,lazada,updated_at&published=eq.true&order=sort_order.asc,hero_order.asc,slide.asc"
      );
    }

    if (!res.ok && isMissingColumnError(res.error)) {
      res = await restRequest(
        "products?select=id,name,slide,shopee,tiktok,lazada,updated_at&order=slide.asc"
      );
    }

    if (!res.ok) {
      throw new Error((res.error && res.error.message) || `Products fetch failed (${res.status})`);
    }
    if (!Array.isArray(res.data) || res.data.length === 0) {
      throw new Error("Empty products response");
    }
    return res.data.map(normalizeProduct);
  };

  return cachedPublicRead({
    sessionKey: `products:${key}`,
    getMem: () => productsCache[key],
    setMem: (entry) => { productsCache[key] = entry; },
    forceRefresh,
    fetchRemote: fetchPublicRemote,
    getFallback: getFallbackProducts,
    allowEmptyArray: false,
    onUpdate
  });
}

function sanitizeLinksObject(links) {
  const clean = {};
  for (const key of MARKETPLACE_KEYS) {
    const res = validateLink(links && links[key]);
    if (!res.ok) {
      throw new Error(`${key}: ${res.error}`);
    }
    clean[key] = res.url;
  }
  return clean;
}

export async function saveProductLinks(product) {
  const cleanLinks = sanitizeLinksObject(product.links);
  const supabase = await getSupabase();
  if (!supabase) {
    throw new Error("Supabase is not configured in supabase-config.js.");
  }

  const { data, error } = await supabase
    .from("products")
    .upsert(
      {
        id: product.id,
        name: product.name,
        slide: product.slide || 0,
        shopee: cleanLinks.shopee,
        tiktok: cleanLinks.tiktok,
        lazada: cleanLinks.lazada,
        updated_at: new Date().toISOString()
      },
      { onConflict: "id" }
    )
    .select("id, name, slide, shopee, tiktok, lazada, updated_at")
    .single();

  if (error) throw error;
  invalidateProductsCache();
  return normalizeProduct(data || { ...product, links: cleanLinks });
}

export async function saveProduct(product) {
  const supabase = await getSupabase();
  if (!supabase) {
    throw new Error("Supabase is not configured in supabase-config.js.");
  }

  const name = String(product.name || "").trim();
  if (!name) throw new Error("Product title is required.");

  const slug = slugify(product.slug || name);
  if (!slug) throw new Error("Product slug is required.");

  const id = String(product.id || slug).trim();
  const cleanLinks = sanitizeLinksObject(product.links);

  const cutoutCheck = validateOptionalUrl(product.cutout_url, { allowRelative: true });
  if (!cutoutCheck.ok) throw new Error(`Main image: ${cutoutCheck.error}`);

  const cutoutThumbCheck = validateOptionalUrl(product.cutout_thumb_url, { allowRelative: true });
  if (!cutoutThumbCheck.ok) throw new Error(`Main thumbnail: ${cutoutThumbCheck.error}`);

  const rawGallery = Array.isArray(product.gallery) ? product.gallery : [];
  const rawGalleryThumbs = Array.isArray(product.gallery_thumbs) ? product.gallery_thumbs : [];
  const cleanGallery = [];
  const cleanGalleryThumbs = [];
  for (let i = 0; i < rawGallery.length; i++) {
    const gCheck = validateOptionalUrl(rawGallery[i], { allowRelative: true });
    if (!gCheck.ok) throw new Error(`Gallery image: ${gCheck.error}`);
    if (gCheck.url) {
      cleanGallery.push(gCheck.url);
      const tCheck = validateOptionalUrl(rawGalleryThumbs[i], { allowRelative: true });
      cleanGalleryThumbs.push(tCheck.ok ? tCheck.url : "");
    }
  }

  const theme = HERO_THEMES[product.theme] ? product.theme : "walnut";
  const heroOrder = Number.isFinite(Number(product.hero_order)) ? Number(product.hero_order) : 0;
  const sortOrder = Number.isFinite(Number(product.sort_order)) ? Number(product.sort_order) : heroOrder;

  const payload = {
    id,
    name,
    slug,
    slide: Number.isFinite(Number(product.slide)) ? Number(product.slide) : heroOrder,
    description: String(product.description || "").trim(),
    category_id: product.category_id || null,
    cutout_url: cutoutCheck.url,
    cutout_thumb_url: cutoutThumbCheck.url,
    gallery: cleanGallery,
    gallery_thumbs: cleanGalleryThumbs,
    alt_text: String(product.alt_text || "").trim(),
    featured: Boolean(product.featured),
    hero_order: heroOrder,
    theme,
    hero_pill: String(product.hero_pill || "").trim(),
    hero_headline: String(product.hero_headline || "").trim(),
    hero_body: String(product.hero_body || "").trim(),
    published: product.published !== false,
    sort_order: sortOrder,
    shopee: cleanLinks.shopee,
    tiktok: cleanLinks.tiktok,
    lazada: cleanLinks.lazada,
    updated_at: new Date().toISOString()
  };

  let { data, error } = await supabase
    .from("products")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error && (error.code === "42703" || /column .* does not exist/i.test(error.message || ""))) {
    const { cutout_thumb_url: _ct, gallery_thumbs: _gt, ...legacyPayload } = payload;
    const retry = await supabase
      .from("products")
      .upsert(legacyPayload, { onConflict: "id" })
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) throw error;
  invalidateProductsCache();
  return normalizeProduct(data || payload);
}

export async function deleteProduct(product) {
  const supabase = await getSupabase();
  if (!supabase) {
    throw new Error("Supabase is not configured in supabase-config.js.");
  }
  const id = typeof product === "string" ? product : product.id;
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw error;

  invalidateProductsCache();

  if (product && typeof product === "object") {
    const urls = [
      product.cutout_url,
      product.cutout_thumb_url,
      ...(Array.isArray(product.gallery) ? product.gallery : []),
      ...(Array.isArray(product.gallery_thumbs) ? product.gallery_thumbs : [])
    ];
    await Promise.all(urls.filter(Boolean).map((u) => deleteSiteImageByUrl(u)));
  }
}

export async function getCategories({ forceRefresh = false, onUpdate } = {}) {
  return cachedPublicRead({
    sessionKey: "categories",
    getMem: () => categoriesCache,
    setMem: (entry) => { categoriesCache = entry; },
    forceRefresh,
    fetchRemote: async () => {
      if (!isSupabaseConfigured()) throw new Error("Supabase not configured");
      const res = await restRequest("categories?select=id,name,slug,sort_order&order=sort_order.asc,name.asc");
      if (!res.ok) throw new Error((res.error && res.error.message) || "Categories fetch failed");
      if (!Array.isArray(res.data) || res.data.length === 0) throw new Error("Empty categories response");
      return res.data;
    },
    getFallback: () => DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    allowEmptyArray: false,
    onUpdate
  });
}

export async function saveCategory(cat) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const name = String(cat.name || "").trim();
  if (!name) throw new Error("Category name is required.");
  const slug = slugify(cat.slug || name);
  if (!slug) throw new Error("Category slug is required.");

  const row = {
    name,
    slug,
    sort_order: Number.isFinite(Number(cat.sort_order)) ? Number(cat.sort_order) : 0
  };
  if (cat.id && !String(cat.id).startsWith("cat-")) {
    row.id = cat.id;
  }

  const { data, error } = await supabase
    .from("categories")
    .upsert(row, { onConflict: row.id ? "id" : "slug" })
    .select("*")
    .single();
  if (error) throw error;
  categoriesCache = null;
  return data;
}

export async function reorderCategories(list) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    const { error } = await supabase
      .from("categories")
      .update({ sort_order: i + 1 })
      .eq("id", c.id);
    if (error) throw error;
  }
  categoriesCache = null;
  clearSessionCache("categories");
}

export async function deleteCategory(id) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
  categoriesCache = null;
  clearSessionCache("categories");
  invalidateProductsCache();
}

export async function getSettings({ forceRefresh = false, onUpdate } = {}) {
  return cachedPublicRead({
    sessionKey: "settings",
    getMem: () => settingsCache,
    setMem: (entry) => { settingsCache = entry; },
    forceRefresh,
    fetchRemote: async () => {
      const fallback = { ...DEFAULT_SETTINGS };
      if (!isSupabaseConfigured()) throw new Error("Supabase not configured");

      let res = await restRequest(
        "site_settings?select=id,brand_name,tagline,logo_url,logo_thumb_url,logo_shape,show_brand_text,address,hours,phone,email,facebook_url,messenger_url,map_url,affiliate_note,updated_at&id=eq.1&limit=1"
      );
      if (!res.ok && isMissingColumnError(res.error)) {
        res = await restRequest(
          "site_settings?select=id,brand_name,tagline,logo_url,logo_shape,show_brand_text,address,hours,phone,email,facebook_url,messenger_url,map_url,affiliate_note,updated_at&id=eq.1&limit=1"
        );
      }
      if (!res.ok && isMissingColumnError(res.error)) {
        res = await restRequest(
          "site_settings?select=id,brand_name,tagline,logo_url,address,hours,phone,email,facebook_url,messenger_url,map_url,affiliate_note,updated_at&id=eq.1&limit=1"
        );
      }
      if (!res.ok) throw new Error((res.error && res.error.message) || "Settings fetch failed");
      const row = Array.isArray(res.data) ? res.data[0] : res.data;
      if (!row || typeof row !== "object") throw new Error("Empty settings response");
      return { ...fallback, ...row };
    },
    getFallback: () => ({ ...DEFAULT_SETTINGS }),
    onUpdate
  });
}

export async function saveSettings(settings) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const brandName = String(settings.brand_name || "").trim() || "Angels Woodcraft";
  for (const field of ["logo_url", "logo_thumb_url", "facebook_url", "messenger_url", "map_url"]) {
    const res = validateOptionalUrl(settings[field], { allowRelative: field === "logo_url" || field === "logo_thumb_url" });
    if (!res.ok) throw new Error(`${field}: ${res.error}`);
  }

  const logoShape = settings.logo_shape === "original" ? "original" : "circle";
  const showBrandText = settings.show_brand_text !== false;

  const payload = {
    id: 1,
    brand_name: brandName,
    tagline: String(settings.tagline || "").trim(),
    logo_url: String(settings.logo_url || "").trim(),
    logo_thumb_url: String(settings.logo_thumb_url || "").trim(),
    logo_shape: logoShape,
    show_brand_text: showBrandText,
    address: String(settings.address || "").trim(),
    hours: String(settings.hours || "").trim(),
    phone: String(settings.phone || "").trim(),
    email: String(settings.email || "").trim(),
    facebook_url: String(settings.facebook_url || "").trim(),
    messenger_url: String(settings.messenger_url || "").trim(),
    map_url: String(settings.map_url || "").trim(),
    affiliate_note: String(settings.affiliate_note || "").trim(),
    updated_at: new Date().toISOString()
  };

  let { data, error } = await supabase
    .from("site_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();
  if (error && (error.code === "42703" || /column .* does not exist/i.test(error.message || ""))) {
    const { logo_thumb_url: _lt, ...legacyPayload } = payload;
    const retry = await supabase
      .from("site_settings")
      .upsert(legacyPayload, { onConflict: "id" })
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }
  if (error) throw error;
  settingsCache = null;
  clearSessionCache("settings");
  return data || payload;
}

export async function getNav({ forceRefresh = false, onUpdate } = {}) {
  return cachedPublicRead({
    sessionKey: "nav",
    getMem: () => navCache,
    setMem: (entry) => { navCache = entry; },
    forceRefresh,
    fetchRemote: async () => {
      if (!isSupabaseConfigured()) throw new Error("Supabase not configured");
      const res = await restRequest("nav_items?select=id,label,kind,url,position,visible&order=position.asc");
      if (!res.ok) throw new Error((res.error && res.error.message) || "Nav fetch failed");
      if (!Array.isArray(res.data) || res.data.length === 0) throw new Error("Empty nav response");
      return res.data;
    },
    getFallback: () => DEFAULT_NAV.map((n) => ({ ...n })),
    allowEmptyArray: false,
    onUpdate
  });
}

export async function saveNavItems(items) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const saved = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const label = String(item.label || "").trim();
    if (!label) throw new Error("Navigation label cannot be empty.");

    let cleanUrl = null;
    if (item.kind === "custom") {
      const res = validateNavUrl(item.url);
      if (!res.ok) throw new Error(`${label}: ${res.error}`);
      cleanUrl = res.url;
    }

    const row = {
      label,
      kind: item.kind,
      url: cleanUrl,
      position: i + 1,
      visible: item.visible !== false
    };
    if (item.id && !String(item.id).startsWith("nav-")) {
      row.id = item.id;
    }

    const query = row.id
      ? supabase.from("nav_items").upsert(row, { onConflict: "id" }).select("*").single()
      : supabase.from("nav_items").insert(row).select("*").single();

    const { data, error } = await query;
    if (error) throw error;
    saved.push(data);
  }

  navCache = null;
  clearSessionCache("nav");
  return saved;
}

export async function deleteNavItem(item) {
  if (!item || BUILTIN_NAV_KINDS.includes(item.kind) || item.kind !== "custom") {
    throw new Error("Built-in navigation items cannot be deleted; hide them instead.");
  }
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  if (item.id && !String(item.id).startsWith("nav-")) {
    const { error } = await supabase.from("nav_items").delete().eq("id", item.id).eq("kind", "custom");
    if (error) throw error;
  }
  navCache = null;
  clearSessionCache("nav");
}

export function validateCustomPageSlug(raw, existingPages = [], currentSlug = "") {
  const s = slugify(raw);
  if (!s || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) || s.length > 120) {
    return { ok: false, slug: s, error: "Use lowercase letters, numbers, and hyphens only." };
  }
  if (RESERVED_PAGE_SLUGS.includes(s)) {
    return { ok: false, slug: s, error: `"${s}" is a reserved route slug.` };
  }
  if (existingPages.some((p) => p && p.slug === s && p.slug !== currentSlug)) {
    return { ok: false, slug: s, error: `Slug "${s}" is already in use.` };
  }
  return { ok: true, slug: s, error: "" };
}

export function extractSiteImageUrls(markdown) {
  const urls = [];
  const re = /https:\/\/[^\s)"'<>]+/gi;
  const matches = String(markdown || "").match(re) || [];
  for (const m of matches) {
    if (m.includes(`/storage/v1/object/public/${STORAGE_BUCKET}/`)) {
      urls.push(m);
    }
  }
  return Array.from(new Set(urls));
}

function normalizePage(item) {
  const slug = String((item && item.slug) || "").trim();
  const def = DEFAULT_PAGES[slug] || {};
  return {
    slug,
    title: typeof item.title === "string" ? item.title : (def.title || ""),
    body: typeof item.body === "string" ? item.body : (def.body || ""),
    published: typeof item.published === "boolean" ? item.published : true,
    cover_url: typeof item.cover_url === "string" ? item.cover_url : "",
    sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : (def.sort_order || 0),
    updated_at: item.updated_at ?? null
  };
}

function normalizePost(item) {
  return {
    id: item.id || null,
    slug: String(item.slug || "").trim(),
    title: String(item.title || "").trim(),
    excerpt: typeof item.excerpt === "string" ? item.excerpt : "",
    body: typeof item.body === "string" ? item.body : "",
    cover_url: typeof item.cover_url === "string" ? item.cover_url : "",
    published: Boolean(item.published),
    published_at: item.published_at || new Date().toISOString(),
    updated_at: item.updated_at || null
  };
}

function invalidatePagesCache() {
  pagesCache.public = null;
  pagesCache.drafts = null;
  pageCache.clear();
  clearSessionCache("pages:");
  clearSessionCache("page:");
}

function invalidatePostsCache() {
  postsCache.public = null;
  postsCache.drafts = null;
  clearSessionCache("posts:");
}

export async function getPages({ includeDrafts = false, forceRefresh = false, onUpdate } = {}) {
  const key = includeDrafts ? "drafts" : "public";

  if (includeDrafts) {
    const fetchAdminRemote = async () => {
      const fallback = Object.values(DEFAULT_PAGES).map(normalizePage);
      const supabase = await getSupabase();
      if (!supabase) return fallback;

      let { data, error } = await supabase
        .from("pages")
        .select("slug, title, body, published, cover_url, sort_order, updated_at")
        .order("sort_order", { ascending: true })
        .order("slug", { ascending: true });
      if (isMissingColumnError(error)) {
        const legacy = await supabase
          .from("pages")
          .select("slug, title, body, updated_at")
          .order("slug", { ascending: true });
        data = legacy.data;
        error = legacy.error;
      }

      if (error) throw error;
      if (!Array.isArray(data) || data.length === 0) return fallback;
      return data.map(normalizePage);
    };

    if (!forceRefresh && isFresh(pagesCache.drafts)) return pagesCache.drafts.promise;
    const promise = trackFetch(async () => {
      try {
        return await withTimeout(fetchAdminRemote(), FETCH_TIMEOUT_MS);
      } catch {
        return Object.values(DEFAULT_PAGES).map(normalizePage);
      }
    });
    pagesCache.drafts = { promise, at: Date.now() };
    return promise;
  }

  const fetchPublicRemote = async () => {
    if (!isSupabaseConfigured()) throw new Error("Supabase not configured");
    let res = await restRequest(
      "pages?select=slug,title,body,published,cover_url,sort_order,updated_at&published=eq.true&order=sort_order.asc,slug.asc"
    );
    if (!res.ok && isMissingColumnError(res.error)) {
      res = await restRequest("pages?select=slug,title,body,updated_at&order=slug.asc");
    }
    if (!res.ok) throw new Error((res.error && res.error.message) || "Pages fetch failed");
    if (!Array.isArray(res.data) || res.data.length === 0) throw new Error("Empty pages response");
    return res.data.map(normalizePage);
  };

  return cachedPublicRead({
    sessionKey: `pages:${key}`,
    getMem: () => pagesCache[key],
    setMem: (entry) => { pagesCache[key] = entry; },
    forceRefresh,
    fetchRemote: fetchPublicRemote,
    getFallback: () => Object.values(DEFAULT_PAGES).map(normalizePage),
    allowEmptyArray: false,
    onUpdate
  });
}

export async function getPage(slug, { includeDrafts = false, forceRefresh = false, onUpdate } = {}) {
  const key = String(slug || "").trim();
  const cacheKey = `${includeDrafts ? "drafts" : "public"}:${key}`;
  const fallback = DEFAULT_PAGES[key] ? normalizePage(DEFAULT_PAGES[key]) : null;

  if (includeDrafts) {
    const fetchAdminRemote = async () => {
      const supabase = await getSupabase();
      if (!supabase) return fallback;

      let { data, error } = await supabase
        .from("pages")
        .select("slug, title, body, published, cover_url, sort_order, updated_at")
        .eq("slug", key)
        .maybeSingle();
      if (isMissingColumnError(error)) {
        const legacy = await supabase
          .from("pages")
          .select("slug, title, body, updated_at")
          .eq("slug", key)
          .maybeSingle();
        data = legacy.data;
        error = legacy.error;
      }

      if (error) throw error;
      if (!data) return fallback;
      return normalizePage(data);
    };

    if (!forceRefresh && isFresh(pageCache.get(cacheKey))) return pageCache.get(cacheKey).promise;
    const promise = trackFetch(async () => {
      try {
        return await withTimeout(fetchAdminRemote(), FETCH_TIMEOUT_MS);
      } catch {
        return fallback;
      }
    });
    pageCache.set(cacheKey, { promise, at: Date.now() });
    return promise;
  }

  const fetchPublicRemote = async () => {
    if (!isSupabaseConfigured()) throw new Error("Supabase not configured");
    let res = await restRequest(
      `pages?select=slug,title,body,published,cover_url,sort_order,updated_at&slug=eq.${encodeURIComponent(key)}&published=eq.true&limit=1`
    );
    if (!res.ok && isMissingColumnError(res.error)) {
      res = await restRequest(
        `pages?select=slug,title,body,updated_at&slug=eq.${encodeURIComponent(key)}&limit=1`
      );
    }
    if (!res.ok) throw new Error((res.error && res.error.message) || "Page fetch failed");
    const row = Array.isArray(res.data) ? res.data[0] : res.data;
    if (!row) return null;
    return normalizePage(row);
  };

  return cachedPublicRead({
    sessionKey: `page:${cacheKey}`,
    getMem: () => pageCache.get(cacheKey),
    setMem: (entry) => { pageCache.set(cacheKey, entry); },
    forceRefresh,
    fetchRemote: fetchPublicRemote,
    getFallback: () => fallback,
    allowNull: !fallback,
    onUpdate
  });
}

export async function savePage(slugOrPage, maybeFields) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const input = typeof slugOrPage === "string"
    ? { slug: slugOrPage, ...(maybeFields || {}) }
    : (slugOrPage || {});

  const slug = slugify(input.slug);
  if (!slug) throw new Error("Page slug is required.");

  const isBuiltin = BUILTIN_PAGE_SLUGS.includes(slug);
  const previousSlug = input.previousSlug ? slugify(input.previousSlug) : slug;
  if (!isBuiltin) {
    const existing = await getPages({ includeDrafts: true, forceRefresh: true });
    const slugCheck = validateCustomPageSlug(slug, existing, previousSlug);
    if (!slugCheck.ok) throw new Error(slugCheck.error);
  }

  const coverCheck = validateOptionalUrl(input.cover_url, { allowRelative: true });
  if (!coverCheck.ok) throw new Error(`Cover image: ${coverCheck.error}`);

  const payload = {
    slug,
    title: String(input.title || "").trim(),
    body: String(input.body || ""),
    published: input.published !== false,
    cover_url: coverCheck.url,
    sort_order: Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 0,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from("pages")
    .upsert(payload, { onConflict: "slug" })
    .select("*")
    .single();
  if (error) throw error;

  if (!isBuiltin && previousSlug && previousSlug !== slug && !BUILTIN_PAGE_SLUGS.includes(previousSlug)) {
    await supabase.from("pages").delete().eq("slug", previousSlug);
    await supabase
      .from("nav_items")
      .update({ url: `/p/${slug}` })
      .eq("kind", "custom")
      .eq("url", `/p/${previousSlug}`);
    navCache = null;
  }

  invalidatePagesCache();
  return normalizePage(data || payload);
}

export async function deletePage(page) {
  const slug = typeof page === "string" ? page : page && page.slug;
  if (!slug || BUILTIN_PAGE_SLUGS.includes(slug)) {
    throw new Error("Built-in pages cannot be deleted.");
  }
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const { error } = await supabase.from("pages").delete().eq("slug", slug);
  if (error) throw error;

  await supabase
    .from("nav_items")
    .delete()
    .eq("kind", "custom")
    .eq("url", `/p/${slug}`);
  navCache = null;
  invalidatePagesCache();

  if (page && typeof page === "object") {
    const urls = [page.cover_url, ...extractSiteImageUrls(page.body)];
    await Promise.all(urls.filter(Boolean).map((u) => deleteSiteImageByUrl(u)));
  }
}

export async function syncCustomPageNav(slug, showInNav, label) {
  if (!slug || BUILTIN_PAGE_SLUGS.includes(slug)) return;
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const targetUrl = `/p/${slug}`;
  const items = await getNav({ forceRefresh: true });
  const existing = items.find((n) => n.kind === "custom" && n.url === targetUrl);

  if (showInNav) {
    const cleanLabel = String(label || "").trim() || slug;
    if (existing && !String(existing.id).startsWith("nav-")) {
      const { error } = await supabase
        .from("nav_items")
        .update({ label: cleanLabel, visible: true })
        .eq("id", existing.id);
      if (error) throw error;
    } else {
      const maxPos = items.reduce((m, n) => Math.max(m, Number(n.position) || 0), 0);
      const { error } = await supabase.from("nav_items").insert({
        label: cleanLabel,
        kind: "custom",
        url: targetUrl,
        position: maxPos + 1,
        visible: true
      });
      if (error) throw error;
    }
  } else if (existing && !String(existing.id).startsWith("nav-")) {
    const { error } = await supabase
      .from("nav_items")
      .delete()
      .eq("id", existing.id)
      .eq("kind", "custom");
    if (error) throw error;
  }

  navCache = null;
}

export async function getPosts({ includeDrafts = false, forceRefresh = false, onUpdate } = {}) {
  const key = includeDrafts ? "drafts" : "public";

  if (includeDrafts) {
    const fetchAdminRemote = async () => {
      const supabase = await getSupabase();
      if (!supabase) return [];
      const { data, error } = await supabase
        .from("posts")
        .select("id, slug, title, excerpt, body, cover_url, published, published_at, updated_at")
        .order("published_at", { ascending: false });
      if (error) throw error;
      if (!Array.isArray(data)) return [];
      return data.map(normalizePost);
    };

    if (!forceRefresh && isFresh(postsCache.drafts)) return postsCache.drafts.promise;
    const promise = trackFetch(async () => {
      try {
        return await withTimeout(fetchAdminRemote(), FETCH_TIMEOUT_MS);
      } catch {
        return [];
      }
    });
    postsCache.drafts = { promise, at: Date.now() };
    return promise;
  }

  const fetchPublicRemote = async () => {
    if (!isSupabaseConfigured()) throw new Error("Supabase not configured");
    const res = await restRequest(
      "posts?select=id,slug,title,excerpt,body,cover_url,published,published_at,updated_at&published=eq.true&order=published_at.desc"
    );
    if (!res.ok) throw new Error((res.error && res.error.message) || "Posts fetch failed");
    if (!Array.isArray(res.data)) throw new Error("Invalid posts response");
    return res.data.map(normalizePost);
  };

  return cachedPublicRead({
    sessionKey: `posts:${key}`,
    getMem: () => postsCache[key],
    setMem: (entry) => { postsCache[key] = entry; },
    forceRefresh,
    fetchRemote: fetchPublicRemote,
    getFallback: () => [],
    allowEmptyArray: true,
    onUpdate
  });
}

export async function getPost(slug, { includeDrafts = false, forceRefresh = false } = {}) {
  const key = String(slug || "").trim();
  if (!key) return null;
  if (!forceRefresh) {
    const list = await getPosts({ includeDrafts });
    const hit = list.find((p) => p.slug === key);
    if (hit) return hit;
  }
  return trackFetch(async () => {
    try {
      if (includeDrafts) {
        const supabase = await getSupabase();
        if (!supabase) return null;
        const { data, error } = await withTimeout(
          supabase
            .from("posts")
            .select("id, slug, title, excerpt, body, cover_url, published, published_at, updated_at")
            .eq("slug", key)
            .maybeSingle(),
          FETCH_TIMEOUT_MS
        );
        if (error || !data) return null;
        return normalizePost(data);
      }
      if (!isSupabaseConfigured()) return null;
      const res = await restRequest(
        `posts?select=id,slug,title,excerpt,body,cover_url,published,published_at,updated_at&slug=eq.${encodeURIComponent(key)}&published=eq.true&limit=1`
      );
      if (!res.ok) return null;
      const row = Array.isArray(res.data) ? res.data[0] : res.data;
      if (!row) return null;
      return normalizePost(row);
    } catch {
      return null;
    }
  });
}

export async function savePost(post) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const title = String(post.title || "").trim();
  if (!title) throw new Error("Post title is required.");
  const slug = slugify(post.slug || title);
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) {
    throw new Error("Post slug must use lowercase letters, numbers, and hyphens.");
  }

  const coverCheck = validateOptionalUrl(post.cover_url, { allowRelative: true });
  if (!coverCheck.ok) throw new Error(`Cover image: ${coverCheck.error}`);

  const payload = {
    slug,
    title,
    excerpt: String(post.excerpt || "").trim(),
    body: String(post.body || ""),
    cover_url: coverCheck.url,
    published: Boolean(post.published),
    published_at: post.published_at || new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  if (post.id) payload.id = post.id;

  const { data, error } = await supabase
    .from("posts")
    .upsert(payload, { onConflict: post.id ? "id" : "slug" })
    .select("*")
    .single();
  if (error) throw error;

  invalidatePostsCache();
  return normalizePost(data || payload);
}

export async function deletePost(post) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const id = typeof post === "string" ? post : post.id;
  if (!id) throw new Error("Post ID missing.");

  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw error;
  invalidatePostsCache();

  if (post && typeof post === "object") {
    const urls = [post.cover_url, ...extractSiteImageUrls(post.body)];
    await Promise.all(urls.filter(Boolean).map((u) => deleteSiteImageByUrl(u)));
  }
}

function extractStoragePath(url) {
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = typeof url === "string" ? url.indexOf(marker) : -1;
  if (idx < 0) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split("?")[0]);
}

export async function deleteSiteImageByUrl(url) {
  const path = extractStoragePath(url);
  if (!path || !isSupabaseConfigured()) return;
  try {
    const supabase = await getSupabase();
    if (!supabase) return;
    await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  } catch {
    // Best effort cleanup only.
  }
}

export async function processImageFile(file, { preservePng = false, maxSide = 1600, webpQuality = 0.85, allowDecodedImage = false } = {}) {
  if (!file) throw new Error("No file selected.");
  if (!allowDecodedImage && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Unsupported image type. Use PNG, JPEG, or WebP.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image exceeds the 5 MB limit.");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image file."));
      el.src = bitmapUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxSide / Math.max(w, h, 1));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outType = preservePng ? "image/png" : "image/webp";
    const ext = preservePng ? "png" : "webp";
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Failed to encode resized image."))),
        outType,
        preservePng ? undefined : webpQuality
      );
    });

    if (blob.size > MAX_IMAGE_BYTES) {
      throw new Error("Processed image is still larger than 5 MB.");
    }
    return { blob, ext, contentType: outType, width: targetW, height: targetH };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function randomToken() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID().slice(0, 12);
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function uploadSiteImage(
  file,
  {
    folder = "products/misc",
    preservePng = false,
    maxSide = 1600,
    webpQuality = 0.85,
    cacheControl = "31536000",
    fileName = "",
    upsert = false,
    onProgress
  } = {}
) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  if (onProgress) onProgress("Resizing image...");
  const processed = await processImageFile(file, { preservePng, maxSide, webpQuality });
  const cleanFolder = String(folder || "products/misc").replace(/^\/+|\/+$/g, "");
  const namePart = String(fileName || "").trim() || `${randomToken()}.${processed.ext}`;
  const path = `${cleanFolder}/${namePart}`;

  if (onProgress) onProgress("Uploading to storage...");
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, processed.blob, {
      contentType: processed.contentType,
      cacheControl: String(cacheControl || "31536000"),
      upsert: Boolean(upsert)
    });

  if (error) throw error;

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function uploadImageWithThumb(
  file,
  {
    folder = "products/misc",
    preservePng = false,
    maxSide = 1600,
    webpQuality = 0.85,
    thumbMaxSide = 640,
    thumbQuality = 0.8,
    cacheControl = "31536000",
    onProgress
  } = {}
) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  if (onProgress) onProgress("Resizing image & thumbnail...");
  const [orig, thumb] = await Promise.all([
    processImageFile(file, { preservePng, maxSide, webpQuality }),
    processImageFile(file, { preservePng: false, maxSide: thumbMaxSide, webpQuality: thumbQuality })
  ]);

  const cleanFolder = String(folder || "products/misc").replace(/^\/+|\/+$/g, "");
  const token = randomToken();
  const path = `${cleanFolder}/${token}.${orig.ext}`;
  const thumbPath = `${cleanFolder}/${token}-thumb.webp`;

  if (onProgress) onProgress("Uploading image & thumbnail...");
  const optsOrig = {
    contentType: orig.contentType,
    cacheControl: String(cacheControl || "31536000"),
    upsert: false
  };
  const optsThumb = {
    contentType: thumb.contentType,
    cacheControl: String(cacheControl || "31536000"),
    upsert: false
  };

  const [upOrig, upThumb] = await Promise.all([
    supabase.storage.from(STORAGE_BUCKET).upload(path, orig.blob, optsOrig),
    supabase.storage.from(STORAGE_BUCKET).upload(thumbPath, thumb.blob, optsThumb)
  ]);

  if (upOrig.error) throw upOrig.error;
  if (upThumb.error) throw upThumb.error;

  const origPub = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
  const thumbPub = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(thumbPath).data.publicUrl;
  return { path, publicUrl: origPub, thumbPath, thumbUrl: thumbPub };
}

export async function generateThumbFromUrl(
  imageUrl,
  {
    folder = "products/misc",
    thumbMaxSide = 640,
    thumbQuality = 0.8,
    cacheControl = "31536000"
  } = {}
) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const check = validateOptionalUrl(imageUrl, { allowRelative: true });
  if (!check.ok || !check.url) throw new Error("Invalid source image URL.");

  const res = await withTimeout(fetch(check.url), FETCH_TIMEOUT_MS);
  if (!res.ok) throw new Error(`Failed to fetch source image (${res.status}).`);
  const blob = await res.blob();
  const thumb = await processImageFile(blob, {
    preservePng: false,
    maxSide: thumbMaxSide,
    webpQuality: thumbQuality,
    allowDecodedImage: true
  });

  const existingPath = extractStoragePath(check.url);
  let thumbPath;
  if (existingPath) {
    const cleanExisting = existingPath.replace(/\.[a-z0-9]+$/i, "");
    thumbPath = cleanExisting.endsWith("-thumb")
      ? `${cleanExisting}.webp`
      : `${cleanExisting}-thumb.webp`;
  } else {
    const cleanFolder = String(folder || "products/misc").replace(/^\/+|\/+$/g, "");
    thumbPath = `${cleanFolder}/${randomToken()}-thumb.webp`;
  }

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(thumbPath, thumb.blob, {
      contentType: thumb.contentType,
      cacheControl: String(cacheControl || "31536000"),
      upsert: true
    });
  if (error) throw error;

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(thumbPath);
  return { thumbPath, thumbUrl: data.publicUrl };
}

export function trackMarketplaceClick(productId, marketplaceKey) {
  if (!productId || !MARKETPLACE_KEYS.includes(marketplaceKey) || !isSupabaseConfigured()) {
    return;
  }
  try {
    const baseUrl = String(SUPABASE_URL || "").replace(/\/+$/, "");
    fetch(`${baseUrl}/rest/v1/rpc/increment_click`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        p_product: productId,
        p_marketplace: marketplaceKey
      }),
      keepalive: true
    }).catch(() => {});
  } catch {
    // Fire and forget; never block navigation.
  }
}

export async function getClickCounts() {
  const counts = new Map();
  if (!isSupabaseConfigured()) return counts;
  try {
    const supabase = await getSupabase();
    if (!supabase) return counts;
    const { data, error } = await supabase
      .from("clicks")
      .select("product_id, marketplace, count");
    if (error || !Array.isArray(data)) return counts;

    for (const row of data) {
      const entry = counts.get(row.product_id) || { shopee: 0, tiktok: 0, lazada: 0 };
      if (MARKETPLACE_KEYS.includes(row.marketplace)) {
        entry[row.marketplace] = Number(row.count) || 0;
      }
      counts.set(row.product_id, entry);
    }
    return counts;
  } catch {
    return counts;
  }
}
