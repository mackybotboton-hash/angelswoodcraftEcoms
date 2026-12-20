import {
  getProducts,
  getCategories,
  getCachedProducts,
  getCachedCategories,
  dataSignature,
  placeholderThumbSvg
} from "../data.js";
import { mountPageChrome, setPageMeta } from "../shared/chrome.js";
import { matchesProductQuery } from "../shared/search.js";
import { mountSmartImage, createShopSkeletons } from "../shared/media.js";
import { runSafeInit } from "../shared/resilience.js";

const navEl = document.getElementById("site-nav");
const footerEl = document.getElementById("site-footer");
const searchInput = document.getElementById("shop-search");
const filterBtn = document.getElementById("filter-btn");
const filterBtnLabel = document.getElementById("filter-btn-label");
const filterPopover = document.getElementById("filter-popover");
const countEl = document.getElementById("shop-count");
const gridEl = document.getElementById("shop-grid");
const emptyEl = document.getElementById("shop-empty");
const clearBtn = document.getElementById("clear-filters");

const params = new URLSearchParams(window.location.search);
let queryText = params.get("q") || "";
let activeCategorySlug = params.get("category") || "";

searchInput.value = queryText;

function showSkeleton() {
  gridEl.textContent = "";
  emptyEl.hidden = true;
  gridEl.appendChild(createShopSkeletons(8));
}

function syncUrl() {
  const next = new URLSearchParams();
  if (queryText.trim()) next.set("q", queryText.trim());
  if (activeCategorySlug) next.set("category", activeCategorySlug);
  const qs = next.toString();
  const target = qs ? `/shop?${qs}` : "/shop";
  window.history.replaceState(null, "", target);
}

let allProducts = [];
let allCategories = [];
let catById = new Map();
let catBySlug = new Map();

function renderFilterOptions() {
  filterPopover.textContent = "";
  const counts = new Map();
  for (const p of allProducts) {
    if (p.category_id) {
      counts.set(p.category_id, (counts.get(p.category_id) || 0) + 1);
    }
  }

  const addChip = (slug, label, count) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-chip${activeCategorySlug === slug ? " is-active" : ""}`;
    const nameSpan = document.createElement("span");
    nameSpan.textContent = label;
    const countSpan = document.createElement("span");
    countSpan.textContent = String(count);
    btn.append(nameSpan, countSpan);
    btn.addEventListener("click", () => {
      activeCategorySlug = slug;
      syncUrl();
      closePopover();
      renderFilterOptions();
      renderGrid();
    });
    filterPopover.appendChild(btn);
  };

  addChip("", "All", allProducts.length);
  for (const c of allCategories) {
    addChip(c.slug, c.name, counts.get(c.id) || 0);
  }

  const activeCat = activeCategorySlug ? catBySlug.get(activeCategorySlug) : null;
  filterBtnLabel.textContent = activeCat ? `Filter: ${activeCat.name}` : "Filter: All";
}

function renderGrid() {
  gridEl.textContent = "";
  const activeCat = activeCategorySlug ? catBySlug.get(activeCategorySlug) : null;

  const filtered = allProducts
    .filter((p) => {
      if (activeCategorySlug) {
        if (!activeCat || p.category_id !== activeCat.id) return false;
      }
      const catName = catById.get(p.category_id)?.name || "";
      return matchesProductQuery(p, catName, queryText);
    })
    .sort((a, b) => (a.sort_order - b.sort_order) || a.name.localeCompare(b.name));

  countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "craft" : "crafts"}`;

  if (!filtered.length) {
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  filtered.forEach((p, idx) => {
    const card = document.createElement("a");
    card.className = "product-card";
    card.href = `/product/${encodeURIComponent(p.slug || p.id)}`;

    const stage = document.createElement("div");
    stage.className = "card-stage";
    stage.setAttribute("data-theme", p.theme || "walnut");

    const fallback = placeholderThumbSvg(p.slide || idx + 1);
    mountSmartImage(stage, {
      src: p.cutout_thumb_url || p.cutout_url || fallback,
      alt: p.alt_text || p.name,
      width: 400,
      height: 300,
      eager: idx < 4,
      highPriority: idx === 0,
      fallbackSvg: fallback,
      retryable: true
    });

    const body = document.createElement("div");
    body.className = "card-body";
    const cat = document.createElement("div");
    cat.className = "card-cat";
    cat.textContent = catById.get(p.category_id)?.name || "Magkuno Craft";
    const title = document.createElement("h2");
    title.className = "card-title";
    title.textContent = p.name;

    body.append(cat, title);
    card.append(stage, body);
    gridEl.appendChild(card);
  });
}

function closePopover() {
  filterPopover.hidden = true;
  filterBtn.setAttribute("aria-expanded", "false");
}

filterBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const nextHidden = !filterPopover.hidden;
  filterPopover.hidden = nextHidden;
  filterBtn.setAttribute("aria-expanded", nextHidden ? "false" : "true");
});

document.addEventListener("click", (e) => {
  if (!filterPopover.hidden && !filterPopover.contains(e.target) && e.target !== filterBtn) {
    closePopover();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !filterPopover.hidden) {
    closePopover();
    filterBtn.focus();
  }
});

searchInput.addEventListener("input", () => {
  queryText = searchInput.value;
  syncUrl();
  renderGrid();
});

clearBtn.addEventListener("click", () => {
  queryText = "";
  activeCategorySlug = "";
  searchInput.value = "";
  syncUrl();
  renderFilterOptions();
  renderGrid();
});

let lastProductsSig = "";
let lastCategoriesSig = "";

function applyCatalog(products, categories, brandName) {
  const nextProducts = (products || []).filter((p) => p && p.published !== false);
  const nextCategories = categories || [];
  const pSig = dataSignature(nextProducts);
  const cSig = dataSignature(nextCategories);
  if (pSig === lastProductsSig && cSig === lastCategoriesSig) return;
  lastProductsSig = pSig;
  lastCategoriesSig = cSig;

  allProducts = nextProducts;
  allCategories = nextCategories;
  catById = new Map(allCategories.map((c) => [c.id, c]));
  catBySlug = new Map(allCategories.map((c) => [c.slug, c]));

  if (brandName) {
    setPageMeta({
      title: `Shop — ${brandName}`,
      description: `Browse hand-carved Philippine ironwood (magkuno) crafts from ${brandName}.`
    });
  }

  renderFilterOptions();
  renderGrid();
}

async function init() {
  const chrome = mountPageChrome({ navEl, footerEl, currentPath: "/shop" });
  const initialBrand = (chrome.settings && chrome.settings.brand_name) || "Angels Woodcraft";

  // Paint immediately from persistent cache or defaults (no blank wait on Slow 3G).
  const cachedP = getCachedProducts().data;
  const cachedC = getCachedCategories().data;
  if (Array.isArray(cachedP) && cachedP.length) {
    applyCatalog(cachedP, cachedC, initialBrand);
  } else {
    showSkeleton();
  }

  const [products, categories, chromeData] = await Promise.all([
    getProducts({
      includeDrafts: false,
      onUpdate: (fresh) => applyCatalog(fresh, allCategories, initialBrand)
    }),
    getCategories({
      onUpdate: (fresh) => applyCatalog(allProducts, fresh, initialBrand)
    }),
    chrome.ready
  ]);

  const brandName = (chromeData && chromeData.settings && chromeData.settings.brand_name) || initialBrand;
  applyCatalog(products, categories, brandName);
}

runSafeInit(init, { fallbackTarget: gridEl });
