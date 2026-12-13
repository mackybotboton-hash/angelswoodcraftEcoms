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

const DEFAULT_FALLBACK = [
  {
    id: "heirloom-tray",
    name: "Heirloom Tray",
    slide: 1,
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
    links: {
      shopee: "https://shopee.ph/REPLACE_ME_ROUND_PLATE",
      tiktok: "https://shop.tiktok.com/REPLACE_ME_ROUND_PLATE",
      lazada: "https://www.lazada.com.ph/REPLACE_ME_ROUND_PLATE"
    }
  }
];

const MARKETPLACE_KEYS = ["shopee", "tiktok", "lazada"];

let clientPromise = null;
let productsPromise = null;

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

function normalizeProduct(item) {
  const links = item && item.links ? item.links : item || {};
  return {
    id: String(item.id),
    name: String(item.name),
    slide: Number(item.slide),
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
  return source.map(normalizeProduct).sort((a, b) => a.slide - b.slide);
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

export async function getProducts({ forceRefresh = false } = {}) {
  if (!forceRefresh && productsPromise) {
    return productsPromise;
  }

  productsPromise = (async () => {
    const fallback = getFallbackProducts();
    try {
      const supabase = await getSupabase();
      if (!supabase) return fallback;

      const { data, error } = await supabase
        .from("products")
        .select("id, name, slide, shopee, tiktok, lazada, updated_at")
        .order("slide", { ascending: true });

      if (error || !Array.isArray(data) || data.length === 0) {
        return fallback;
      }

      const byId = new Map();
      for (const row of data) {
        byId.set(row.id, normalizeProduct(row));
      }

      return fallback
        .map((baseItem) => byId.get(baseItem.id) || baseItem)
        .sort((a, b) => a.slide - b.slide);
    } catch {
      return fallback;
    }
  })();

  return productsPromise;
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
        slide: product.slide,
        shopee: cleanLinks.shopee,
        tiktok: cleanLinks.tiktok,
        lazada: cleanLinks.lazada,
        updated_at: new Date().toISOString()
      },
      { onConflict: "id" }
    )
    .select("id, name, slide, shopee, tiktok, lazada, updated_at")
    .single();

  if (error) {
    throw error;
  }

  productsPromise = null;
  return normalizeProduct(data || { ...product, links: cleanLinks });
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
