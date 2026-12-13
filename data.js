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
    stage: "#1a0f08",
    ink: "#f3e6d8",
    muted: "#cdbba6",
    pill: "#d9a86c",
    fill: "#d0a473",
    fillInk: "#15100a",
    line: "#cf9e61",
    lineInk: "#ffffff",
    navInk: "#ffffff"
  },
  linen: {
    stage: "#d9cfc1",
    ink: "#1b110b",
    muted: "#4a3b30",
    pill: "#8a5d28",
    fill: "#cf9e61",
    fillInk: "#15100a",
    line: "#1b110b",
    lineInk: "#1b110b",
    navInk: "#1b110b"
  },
  charcoal: {
    stage: "#0e0f0d",
    ink: "#f1e7da",
    muted: "#c8baa7",
    pill: "#d9a86c",
    fill: "#d0a473",
    fillInk: "#15100a",
    line: "#cf9e61",
    lineInk: "#ffffff",
    navInk: "#ffffff"
  }
};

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
    updated_at: null
  },
  contact: {
    slug: "contact",
    title: "Visit Us",
    body: "[Editable placeholder] Find our souvenir store in Bretania, San Agustin, Surigao del Sur.\n\nMessage us on Facebook or Messenger for custom orders and inquiries.",
    updated_at: null
  },
  journal: {
    slug: "journal",
    title: "Journal",
    body: "[Editable placeholder] Notes from our family workshop in Bretania, San Agustin.",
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

let clientPromise = null;
const productsPromises = { public: null, drafts: null };
let categoriesPromise = null;
let settingsPromise = null;
let navPromise = null;
const pagePromises = new Map();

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
    gallery: Array.isArray(item.gallery) ? item.gallery.filter((u) => typeof u === "string" && u.trim()) : [],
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
  productsPromises.public = null;
  productsPromises.drafts = null;
}

export async function getProducts({ includeDrafts = false, forceRefresh = false } = {}) {
  const key = includeDrafts ? "drafts" : "public";
  if (!forceRefresh && productsPromises[key]) {
    return productsPromises[key];
  }

  productsPromises[key] = (async () => {
    const fallback = getFallbackProducts();
    try {
      const supabase = await getSupabase();
      if (!supabase) return fallback;

      let query = supabase
        .from("products")
        .select("id, name, slug, slide, description, category_id, cutout_url, gallery, alt_text, featured, hero_order, theme, hero_pill, hero_headline, hero_body, published, sort_order, shopee, tiktok, lazada, updated_at")
        .order("sort_order", { ascending: true })
        .order("hero_order", { ascending: true })
        .order("slide", { ascending: true });

      if (!includeDrafts) {
        query = query.eq("published", true);
      }

      let { data, error } = await query;

      // Graceful fallback if Phase 5 migration 002_content.sql has not been applied yet
      if (error && (error.code === "42703" || /column .* does not exist/i.test(error.message || ""))) {
        const legacy = await supabase
          .from("products")
          .select("id, name, slide, shopee, tiktok, lazada, updated_at")
          .order("slide", { ascending: true });
        data = legacy.data;
        error = legacy.error;
      }

      if (error || !Array.isArray(data) || data.length === 0) {
        return includeDrafts ? fallback : fallback;
      }

      return data.map(normalizeProduct);
    } catch {
      return fallback;
    }
  })();

  return productsPromises[key];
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

  const cleanGallery = [];
  for (const gUrl of Array.isArray(product.gallery) ? product.gallery : []) {
    const gCheck = validateOptionalUrl(gUrl, { allowRelative: true });
    if (!gCheck.ok) throw new Error(`Gallery image: ${gCheck.error}`);
    if (gCheck.url) cleanGallery.push(gCheck.url);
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
    gallery: cleanGallery,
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

  const { data, error } = await supabase
    .from("products")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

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
    const urls = [product.cutout_url, ...(Array.isArray(product.gallery) ? product.gallery : [])];
    await Promise.all(urls.filter(Boolean).map((u) => deleteSiteImageByUrl(u)));
  }
}

export async function getCategories({ forceRefresh = false } = {}) {
  if (!forceRefresh && categoriesPromise) return categoriesPromise;

  categoriesPromise = (async () => {
    const fallback = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
    try {
      const supabase = await getSupabase();
      if (!supabase) return fallback;
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug, sort_order")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });
      if (error || !Array.isArray(data)) return fallback;
      return data;
    } catch {
      return fallback;
    }
  })();

  return categoriesPromise;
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
  categoriesPromise = null;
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
  categoriesPromise = null;
}

export async function deleteCategory(id) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
  categoriesPromise = null;
  invalidateProductsCache();
}

export async function getSettings({ forceRefresh = false } = {}) {
  if (!forceRefresh && settingsPromise) return settingsPromise;

  settingsPromise = (async () => {
    const fallback = { ...DEFAULT_SETTINGS };
    try {
      const supabase = await getSupabase();
      if (!supabase) return fallback;
      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (error || !data) return fallback;
      return { ...fallback, ...data };
    } catch {
      return fallback;
    }
  })();

  return settingsPromise;
}

export async function saveSettings(settings) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const brandName = String(settings.brand_name || "").trim() || "Angels Woodcraft";
  for (const field of ["logo_url", "facebook_url", "messenger_url", "map_url"]) {
    const res = validateOptionalUrl(settings[field], { allowRelative: field === "logo_url" });
    if (!res.ok) throw new Error(`${field}: ${res.error}`);
  }

  const payload = {
    id: 1,
    brand_name: brandName,
    tagline: String(settings.tagline || "").trim(),
    logo_url: String(settings.logo_url || "").trim(),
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

  const { data, error } = await supabase
    .from("site_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();
  if (error) throw error;
  settingsPromise = null;
  return data || payload;
}

export async function getNav({ forceRefresh = false } = {}) {
  if (!forceRefresh && navPromise) return navPromise;

  navPromise = (async () => {
    const fallback = DEFAULT_NAV.map((n) => ({ ...n }));
    try {
      const supabase = await getSupabase();
      if (!supabase) return fallback;
      const { data, error } = await supabase
        .from("nav_items")
        .select("id, label, kind, url, position, visible")
        .order("position", { ascending: true });
      if (error || !Array.isArray(data) || data.length === 0) return fallback;
      return data;
    } catch {
      return fallback;
    }
  })();

  return navPromise;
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

  navPromise = null;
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
  navPromise = null;
}

export async function getPage(slug, { forceRefresh = false } = {}) {
  const key = String(slug || "").trim();
  if (!forceRefresh && pagePromises.has(key)) return pagePromises.get(key);

  const p = (async () => {
    const fallback = DEFAULT_PAGES[key] ? { ...DEFAULT_PAGES[key] } : { slug: key, title: "", body: "", updated_at: null };
    try {
      const supabase = await getSupabase();
      if (!supabase) return fallback;
      const { data, error } = await supabase
        .from("pages")
        .select("slug, title, body, updated_at")
        .eq("slug", key)
        .maybeSingle();
      if (error || !data) return fallback;
      return data;
    } catch {
      return fallback;
    }
  })();

  pagePromises.set(key, p);
  return p;
}

export async function savePage(slug, { title, body }) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const payload = {
    slug,
    title: String(title || "").trim(),
    body: String(body || ""),
    updated_at: new Date().toISOString()
  };
  const { data, error } = await supabase
    .from("pages")
    .upsert(payload, { onConflict: "slug" })
    .select("*")
    .single();
  if (error) throw error;
  pagePromises.delete(slug);
  return data || payload;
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

export async function processImageFile(file, { preservePng = false, maxSide = 1600, webpQuality = 0.85 } = {}) {
  if (!file) throw new Error("No file selected.");
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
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

export async function uploadSiteImage(file, { folder = "products/misc", preservePng = false, onProgress } = {}) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  if (onProgress) onProgress("Resizing image...");
  const processed = await processImageFile(file, { preservePng });
  const cleanFolder = String(folder || "products/misc").replace(/^\/+|\/+$/g, "");
  const path = `${cleanFolder}/${randomToken()}.${processed.ext}`;

  if (onProgress) onProgress("Uploading to storage...");
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, processed.blob, {
      contentType: processed.contentType,
      upsert: false
    });

  if (error) throw error;

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export function trackMarketplaceClick(productId, marketplaceKey) {
  if (!productId || !MARKETPLACE_KEYS.includes(marketplaceKey) || !isSupabaseConfigured()) {
    return;
  }
  getSupabase()
    .then((supabase) => {
      if (!supabase) return null;
      return supabase.rpc("increment_click", {
        p_product: productId,
        p_marketplace: marketplaceKey
      });
    })
    .catch(() => {});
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
