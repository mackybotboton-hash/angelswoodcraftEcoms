import {
  getProducts,
  getCategories,
  getSettings,
  getCachedProducts,
  getCachedCategories,
  getCachedSettings,
  hasLiveProductLinks,
  dataSignature,
  trackMarketplaceClick,
  placeholderThumbSvg
} from "../data.js";
import { mountPageChrome, setPageMeta } from "../shared/chrome.js";
import { mountChooser } from "../shared/chooser.js";
import { mountSmartImage, createProductSkeleton } from "../shared/media.js";
import { runSafeInit } from "../shared/resilience.js";

const navEl = document.getElementById("site-nav");
const footerEl = document.getElementById("site-footer");
const mainEl = document.getElementById("product-main");

function extractProductSlug() {
  const qsSlug = new URLSearchParams(window.location.search).get("slug");
  if (qsSlug) return decodeURIComponent(qsSlug).trim();
  const m = window.location.pathname.match(/^\/product\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]).trim() : "";
}

function renderNotFound() {
  mainEl.textContent = "";
  const box = document.createElement("div");
  box.className = "empty-state";
  const h1 = document.createElement("h1");
  h1.className = "page-h1";
  h1.textContent = "Craft Not Found";
  const p = document.createElement("p");
  p.className = "page-lead";
  p.style.margin = "14px auto 0";
  p.textContent = "This craft may be unavailable or no longer published.";
  const link = document.createElement("a");
  link.className = "btn-pill fill";
  link.href = "/shop";
  link.style.marginTop = "20px";
  link.textContent = "Back to Shop";
  box.append(h1, p, link);
  mainEl.appendChild(box);
}

function renderProductView(activeProduct, published, categories, settings, chooser) {
  const brandName = (settings && settings.brand_name) || "Angels Woodcraft";
  const catById = new Map((categories || []).map((c) => [c.id, c]));
  const cat = catById.get(activeProduct.category_id) || null;

  const snippet = String(activeProduct.description || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
  setPageMeta({
    title: `${activeProduct.name} — ${brandName}`,
    description: snippet || `${activeProduct.name} hand-carved from Philippine ironwood (magkuno).`
  });

  mainEl.textContent = "";

  const detail = document.createElement("section");
  detail.className = "product-detail";

  /* Gallery Stage */
  const mediaCol = document.createElement("div");
  const stage = document.createElement("div");
  stage.className = "pd-stage";
  stage.setAttribute("data-theme", activeProduct.theme || "walnut");
  stage.tabIndex = 0;
  stage.setAttribute("aria-label", "Product image viewer. Use left or right arrow keys to switch photos.");

  const fallback = placeholderThumbSvg(activeProduct.slide || 1);
  const fullGallery = Array.isArray(activeProduct.gallery) ? activeProduct.gallery : [];
  const thumbGallery = Array.isArray(activeProduct.gallery_thumbs) ? activeProduct.gallery_thumbs : [];

  const images = [
    activeProduct.cutout_url || fallback,
    ...fullGallery
  ].filter(Boolean);

  const thumbImages = [
    activeProduct.cutout_thumb_url || activeProduct.cutout_url || fallback,
    ...fullGallery.map((g, i) => (thumbGallery[i] && thumbGallery[i].trim()) || g)
  ];

  let activeImgIdx = 0;
  const mainSmart = mountSmartImage(stage, {
    src: images[0],
    alt: activeProduct.alt_text || activeProduct.name,
    width: 640,
    height: 480,
    eager: true,
    highPriority: true,
    fallbackSvg: fallback,
    retryable: true
  });
  mediaCol.appendChild(stage);

  const thumbButtons = [];
  function selectImage(idx) {
    activeImgIdx = ((idx % images.length) + images.length) % images.length;
    mainSmart.setSrc(images[activeImgIdx]);
    thumbButtons.forEach((b, i) => {
      b.setAttribute("aria-current", i === activeImgIdx ? "true" : "false");
    });
  }

  if (images.length > 1) {
    const thumbs = document.createElement("div");
    thumbs.className = "pd-thumbs";
    images.forEach((src, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pd-thumb-btn";
      b.setAttribute("aria-label", `View photo ${idx + 1} of ${images.length}`);
      b.setAttribute("aria-current", idx === 0 ? "true" : "false");
      const ti = document.createElement("img");
      ti.width = 72;
      ti.height = 58;
      ti.loading = "lazy";
      ti.decoding = "async";
      ti.alt = "";
      ti.src = thumbImages[idx] || src;
      ti.addEventListener("error", () => { ti.src = fallback; }, { once: true });
      b.appendChild(ti);
      b.addEventListener("click", () => selectImage(idx));
      thumbs.appendChild(b);
      thumbButtons.push(b);
    });
    mediaCol.appendChild(thumbs);

    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); selectImage(activeImgIdx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); selectImage(activeImgIdx - 1); }
    });

    let sx = 0;
    stage.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) sx = e.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) selectImage(activeImgIdx + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* Info Column */
  const infoCol = document.createElement("div");
  if (cat) {
    const catLink = document.createElement("a");
    catLink.className = "pd-cat";
    catLink.href = `/shop?category=${encodeURIComponent(cat.slug)}`;
    catLink.textContent = cat.name;
    infoCol.appendChild(catLink);
  }

  const h1 = document.createElement("h1");
  h1.className = "page-h1";
  h1.textContent = activeProduct.name;
  infoCol.appendChild(h1);

  if (activeProduct.description) {
    const desc = document.createElement("p");
    desc.className = "pd-desc";
    desc.textContent = activeProduct.description;
    infoCol.appendChild(desc);
  }

  const actions = document.createElement("div");
  actions.className = "pd-actions";
  const buyBtn = document.createElement("button");
  buyBtn.type = "button";
  buyBtn.className = "btn-pill fill";
  buyBtn.textContent = "Where to Buy";
  buyBtn.addEventListener("click", () => chooser.openForCurrent(buyBtn));

  const backShop = document.createElement("a");
  backShop.className = "btn-pill line";
  backShop.href = "/shop";
  backShop.textContent = "Browse All Crafts";
  actions.append(buyBtn, backShop);
  infoCol.appendChild(actions);

  const visitBox = document.createElement("div");
  visitBox.className = "visit-box";
  const vh2 = document.createElement("h2");
  vh2.textContent = "Visit our shop";
  const vp = document.createElement("p");
  vp.textContent = (settings && settings.address) || "Bretania, San Agustin, Surigao del Sur";
  const va = document.createElement("a");
  va.href = "/contact";
  va.textContent = "Store hours & directions";
  visitBox.append(vh2, vp, va);
  infoCol.appendChild(visitBox);

  detail.append(mediaCol, infoCol);
  mainEl.appendChild(detail);

  /* Related Products (up to 4 in same category) */
  const related = published
    .filter((p) => p.id !== activeProduct.id && activeProduct.category_id && p.category_id === activeProduct.category_id)
    .slice(0, 4);

  if (related.length) {
    const relSec = document.createElement("section");
    relSec.className = "related-section";
    const rh2 = document.createElement("h2");
    rh2.textContent = "More from this category";
    const rGrid = document.createElement("div");
    rGrid.className = "shop-grid";

    related.forEach((rp, idx) => {
      const card = document.createElement("a");
      card.className = "product-card";
      card.href = `/product/${encodeURIComponent(rp.slug || rp.id)}`;

      const rStage = document.createElement("div");
      rStage.className = "card-stage";
      rStage.setAttribute("data-theme", rp.theme || "walnut");
      const rFallback = placeholderThumbSvg(rp.slide || idx + 1);
      mountSmartImage(rStage, {
        src: rp.cutout_thumb_url || rp.cutout_url || rFallback,
        alt: rp.alt_text || rp.name,
        width: 400,
        height: 300,
        eager: false,
        fallbackSvg: rFallback,
        retryable: true
      });

      const rBody = document.createElement("div");
      rBody.className = "card-body";
      const rCat = document.createElement("div");
      rCat.className = "card-cat";
      rCat.textContent = cat ? cat.name : "Magkuno Craft";
      const rTitle = document.createElement("h3");
      rTitle.className = "card-title";
      rTitle.textContent = rp.name;
      rBody.append(rCat, rTitle);

      card.append(rStage, rBody);
      rGrid.appendChild(card);
    });

    relSec.append(rh2, rGrid);
    mainEl.appendChild(relSec);
  }
}

async function init() {
  const slug = extractProductSlug();
  let activeProduct = null;
  let fetchState = "loading";
  let lastRenderSig = "";
  let latestCategories = getCachedCategories().data;
  let latestSettings = getCachedSettings().data;
  let latestPublished = (getCachedProducts().data || []).filter((p) => p && p.published !== false);

  const chooser = mountChooser({
    getSettings,
    trackMarketplaceClick,
    onRetry: () => refreshLive(true)
  });

  chooser.openForCurrent = (btn) => {
    if (!activeProduct) {
      window.location.href = "/shop";
      return;
    }
    const live = hasLiveProductLinks(activeProduct);
    if (fetchState === "loading" && !live) {
      chooser.open(activeProduct, btn, { loading: true });
      return;
    }
    if (fetchState === "error" && !live) {
      chooser.open(activeProduct, btn, { error: "Could not load store links right now." });
      return;
    }
    chooser.open(activeProduct, btn);
  };

  mountPageChrome({
    navEl,
    footerEl,
    currentPath: "/shop",
    onWhereToBuy: (btn) => chooser.openForCurrent(btn)
  });

  function syncProductUI(products, categories, settings, { final = false } = {}) {
    latestPublished = (products || []).filter((p) => p && p.published !== false);
    latestCategories = categories || latestCategories;
    latestSettings = settings || latestSettings;
    const hit = latestPublished.find((p) => p.slug === slug || p.id === slug) || null;
    if (hit) {
      activeProduct = hit;
      const sig = dataSignature({ hit, categories: latestCategories, settings: latestSettings });
      if (sig !== lastRenderSig) {
        lastRenderSig = sig;
        renderProductView(hit, latestPublished, latestCategories, latestSettings, chooser);
      }
      if (chooser.isOpen()) {
        const live = hasLiveProductLinks(hit);
        if (fetchState === "error" && !live) {
          chooser.updateProduct(hit, { error: "Could not load store links right now." });
        } else if (fetchState === "loading" && !live) {
          chooser.updateProduct(hit, { loading: true });
        } else {
          chooser.updateProduct(hit);
        }
      }
      return;
    }
    if (final) {
      const brandName = (latestSettings && latestSettings.brand_name) || "Angels Woodcraft";
      setPageMeta({ title: `Not Found — ${brandName}`, description: "Product not found." });
      renderNotFound();
    }
  }

  // Paint immediately if slug exists in cache/defaults, otherwise keep skeleton until live fetch returns.
  const cachedHit = latestPublished.find((p) => p.slug === slug || p.id === slug) || null;
  if (cachedHit) {
    activeProduct = cachedHit;
    syncProductUI(latestPublished, latestCategories, latestSettings, { final: false });
  } else {
    mainEl.textContent = "";
    mainEl.appendChild(createProductSkeleton());
  }

  async function refreshLive(force = false) {
    fetchState = "loading";
    if (chooser.isOpen() && activeProduct && !hasLiveProductLinks(activeProduct)) {
      chooser.updateProduct(activeProduct, { loading: true });
    }
    try {
      const [products, categories, settings] = await Promise.all([
        getProducts({
          includeDrafts: false,
          forceRefresh: force,
          onUpdate: (fresh) => {
            fetchState = "loaded";
            syncProductUI(fresh, latestCategories, latestSettings, { final: false });
          }
        }),
        getCategories({ forceRefresh: force }),
        getSettings({ forceRefresh: force })
      ]);
      const anyLive = Array.isArray(products) && products.some(hasLiveProductLinks);
      fetchState = anyLive ? "loaded" : "error";
      syncProductUI(products, categories, settings, { final: true });
    } catch {
      fetchState = "error";
      if (chooser.isOpen() && activeProduct && !hasLiveProductLinks(activeProduct)) {
        chooser.updateProduct(activeProduct, { error: "Could not load store links right now." });
      } else if (!activeProduct) {
        renderNotFound();
      }
    }
  }

  await refreshLive(false);
}

runSafeInit(init, { fallbackTarget: mainEl });
