import { isSupabaseConfigured } from "../supabase-config.js";
import { renderRichText, sanitizeHref } from "../richtext.js";
import { renderBrandLockup, applyBrandHead } from "../shared/chrome.js";
import {
  HERO_THEMES,
  BUILTIN_PAGE_SLUGS,
  slugify,
  deriveHeroCopy,
  validateLink,
  validateNavUrl,
  validateOptionalUrl,
  validateCustomPageSlug,
  getSupabase,
  getProducts,
  saveProduct,
  deleteProduct,
  getCategories,
  saveCategory,
  reorderCategories,
  deleteCategory,
  getSettings,
  saveSettings,
  getNav,
  saveNavItems,
  deleteNavItem,
  getPages,
  savePage,
  deletePage,
  syncCustomPageNav,
  getPosts,
  savePost,
  deletePost,
  getClickCounts,
  uploadSiteImage,
  uploadImageWithThumb,
  generateThumbFromUrl,
  deleteSiteImageByUrl
} from "../data.js";

const MARKETPLACES = [
  { key: "shopee", label: "Shopee link", statLabel: "Shopee" },
  { key: "tiktok", label: "TikTok Shop link", statLabel: "TikTok" },
  { key: "lazada", label: "Lazada link", statLabel: "Lazada" }
];

const BUILTIN_KINDS = ["home", "shop", "story", "contact", "journal"];

const adminLogo = document.getElementById("admin-logo");
const configBanner = document.getElementById("config-banner");
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const logoutBtn = document.getElementById("logout-btn");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginError = document.getElementById("login-error");
const loginSubmit = document.getElementById("login-submit");

const tabButtons = Array.from(document.querySelectorAll("#admin-tabs [role='tab']"));
const panels = {
  products: document.getElementById("panel-products"),
  categories: document.getElementById("panel-categories"),
  nav: document.getElementById("panel-nav"),
  settings: document.getElementById("panel-settings"),
  pages: document.getElementById("panel-pages"),
  journal: document.getElementById("panel-journal")
};

const state = {
  activeTab: "products",
  dirty: false,
  products: [],
  categories: [],
  navItems: [],
  settings: null,
  pages: [],
  posts: [],
  countsMap: new Map(),
  selectedProductId: null,
  selectedPageSlug: "story",
  selectedPostId: null,
  searchQuery: ""
};

function setDirty(flag) {
  state.dirty = Boolean(flag);
}

window.addEventListener("beforeunload", (e) => {
  if (state.dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});

function confirmDiscardIfDirty() {
  if (!state.dirty) return true;
  return window.confirm("You have unsaved changes. Discard them?");
}

function el(tag, attrs = {}, text = "") {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "type") node.type = v;
    else if (k === "checked") node.checked = Boolean(v);
    else if (k === "disabled") node.disabled = Boolean(v);
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text) node.textContent = text;
  return node;
}

function fallbackThumbSvg(seed = 1) {
  const idx = ((Number(seed) || 1) - 1) % 3;
  const shapes = [
    `<ellipse cx="90" cy="64" rx="68" ry="34" fill="#694d36"/>`,
    `<rect x="18" y="42" width="120" height="44" rx="14" fill="#654a34"/><rect x="134" y="54" width="28" height="20" rx="8" fill="#654a34"/>`,
    `<circle cx="90" cy="64" r="46" fill="#684d37"/>`
  ];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 128">${shapes[idx]}</svg>`)}`;
}

function friendlyError(err) {
  const code = err && err.code ? String(err.code) : "";
  const msg = String((err && err.message) || "");
  if (code === "42501" || /row-level security|permission denied/i.test(msg)) {
    return "Permission denied. Confirm your user UUID matches <OWNER_UID> in supabase/migrations/002_content.sql.";
  }
  if (/duplicate key|unique constraint/i.test(msg)) {
    return "That slug is already in use by another item.";
  }
  return msg || "Action failed.";
}

function friendlyAuthError(err) {
  const msg = String((err && err.message) || "").toLowerCase();
  if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials")) {
    return "Incorrect email or password.";
  }
  if (msg.includes("rate limit") || msg.includes("too many")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return "Unable to sign in. Check your credentials and Supabase configuration.";
}

function switchTab(nextTab) {
  if (nextTab === state.activeTab) return;
  if (!confirmDiscardIfDirty()) return;
  setDirty(false);
  state.activeTab = nextTab;

  for (const btn of tabButtons) {
    const selected = btn.dataset.tab === nextTab;
    btn.setAttribute("aria-selected", selected ? "true" : "false");
  }
  for (const [key, panel] of Object.entries(panels)) {
    panel.hidden = key !== nextTab;
  }
  renderActiveTab();
}

tabButtons.forEach((btn, idx) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      tabButtons[(idx + 1) % tabButtons.length].focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length].focus();
    }
  });
});

function renderActiveTab() {
  if (state.activeTab === "products") renderProductsTab();
  else if (state.activeTab === "categories") renderCategoriesTab();
  else if (state.activeTab === "nav") renderNavTab();
  else if (state.activeTab === "settings") renderSettingsTab();
  else if (state.activeTab === "pages") renderPagesTab();
  else if (state.activeTab === "journal") renderJournalTab();
}

/* ==================== TAB 1: PRODUCTS ==================== */
function createBlankProduct() {
  const nextOrder = state.products.length + 1;
  return {
    id: "",
    isNew: true,
    name: "",
    slug: "",
    slide: 0,
    description: "",
    category_id: "",
    cutout_url: "",
    cutout_thumb_url: "",
    gallery: [],
    gallery_thumbs: [],
    alt_text: "",
    featured: false,
    hero_order: nextOrder,
    theme: "walnut",
    hero_pill: "",
    hero_headline: "",
    hero_body: "",
    published: true,
    sort_order: nextOrder,
    links: { shopee: "", tiktok: "", lazada: "" }
  };
}

function renderProductsTab() {
  const panel = panels.products;
  panel.textContent = "";

  const head = el("div", { class: "panel-head" });
  head.appendChild(el("h1", { class: "panel-title" }, "Products"));
  const headActions = el("div", { class: "top-actions" });
  const backfillBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Generate thumbnails for existing products");
  const addBtn = el("button", { type: "button", class: "btn fill" }, "Add product");
  addBtn.addEventListener("click", () => {
    if (!confirmDiscardIfDirty()) return;
    setDirty(false);
    state.selectedProductId = "__new__";
    renderProductsTab();
  });
  headActions.appendChild(backfillBtn);
  headActions.appendChild(addBtn);
  head.appendChild(headActions);
  panel.appendChild(head);

  const backfillMsg = el("p", { class: "msg muted", "aria-live": "polite", style: "margin:0 0 14px;" });
  panel.appendChild(backfillMsg);

  backfillBtn.addEventListener("click", async () => {
    backfillBtn.disabled = true;
    backfillMsg.className = "msg muted";
    let generated = 0;
    const errors = [];

    try {
      for (let i = 0; i < state.products.length; i++) {
        const p = state.products[i];
        const nextGalleryThumbs = Array.isArray(p.gallery)
          ? p.gallery.map((_, idx) => (Array.isArray(p.gallery_thumbs) ? p.gallery_thumbs[idx] || "" : ""))
          : [];
        let changed = false;
        let nextCutoutThumb = p.cutout_thumb_url || "";

        if (p.cutout_url && !nextCutoutThumb) {
          backfillMsg.textContent = `(${i + 1}/${state.products.length}) Generating cutout thumb for ${p.name}...`;
          try {
            const res = await generateThumbFromUrl(p.cutout_url, {
              folder: `products/${p.id || p.slug || "misc"}`,
              thumbMaxSide: 640,
              thumbQuality: 0.8
            });
            nextCutoutThumb = res.thumbUrl;
            changed = true;
            generated += 1;
          } catch (err) {
            errors.push(`${p.name} cutout: ${friendlyError(err)}`);
          }
        }

        if (Array.isArray(p.gallery)) {
          for (let gIdx = 0; gIdx < p.gallery.length; gIdx++) {
            const gUrl = p.gallery[gIdx];
            if (gUrl && !nextGalleryThumbs[gIdx]) {
              backfillMsg.textContent = `(${i + 1}/${state.products.length}) Generating gallery thumb ${gIdx + 1} for ${p.name}...`;
              try {
                const res = await generateThumbFromUrl(gUrl, {
                  folder: `products/${p.id || p.slug || "misc"}`,
                  thumbMaxSide: 640,
                  thumbQuality: 0.8
                });
                nextGalleryThumbs[gIdx] = res.thumbUrl;
                changed = true;
                generated += 1;
              } catch (err) {
                errors.push(`${p.name} photo ${gIdx + 1}: ${friendlyError(err)}`);
              }
            }
          }
        }

        if (changed) {
          const saved = await saveProduct({
            ...p,
            cutout_thumb_url: nextCutoutThumb,
            gallery_thumbs: nextGalleryThumbs
          });
          state.products[i] = saved;
        }
      }

      if (state.settings && state.settings.logo_url && !state.settings.logo_thumb_url) {
        backfillMsg.textContent = "Generating 192px brand logo thumbnail...";
        try {
          const res = await generateThumbFromUrl(state.settings.logo_url, {
            folder: "brand",
            thumbMaxSide: 192,
            thumbQuality: 0.85
          });
          state.settings = await saveSettings({
            ...state.settings,
            logo_thumb_url: res.thumbUrl
          });
          renderBrandLockup(adminLogo, state.settings, { sizePx: 38 });
          generated += 1;
        } catch (err) {
          errors.push(`Logo thumbnail: ${friendlyError(err)}`);
        }
      }

      if (errors.length) {
        backfillMsg.className = generated > 0 ? "msg warn" : "msg error";
        backfillMsg.textContent = `Generated ${generated} thumbnail(s) with ${errors.length} error(s): ${errors.join("; ")}`;
      } else if (generated === 0) {
        backfillMsg.className = "msg ok";
        backfillMsg.textContent = "All existing products and logo already have thumbnails.";
      } else {
        backfillMsg.className = "msg ok";
        backfillMsg.textContent = `Generated and saved ${generated} thumbnail(s).`;
      }
      renderProductsTab();
    } catch (err) {
      backfillMsg.className = "msg error";
      backfillMsg.textContent = friendlyError(err);
    } finally {
      backfillBtn.disabled = false;
    }
  });

  const layout = el("div", { class: "products-layout" });
  const leftCol = el("div");
  const rightCol = el("div");

  const toolbar = el("div", { class: "prod-toolbar" });
  const searchInput = el("input", {
    class: "input",
    type: "search",
    placeholder: "Search products...",
    "aria-label": "Search products"
  });
  searchInput.value = state.searchQuery;
  toolbar.appendChild(searchInput);
  leftCol.appendChild(toolbar);

  const listWrap = el("div", { class: "prod-list" });
  leftCol.appendChild(listWrap);

  const catNameById = new Map(state.categories.map((c) => [c.id, c.name]));

  function renderList() {
    listWrap.textContent = "";
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.products.filter((p) => {
      if (!q) return true;
      const catName = (catNameById.get(p.category_id) || "").toLowerCase();
      return p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q) || catName.includes(q);
    });

    if (!filtered.length) {
      listWrap.appendChild(el("p", { class: "msg muted" }, "No matching products."));
      return;
    }

    filtered.forEach((p, idx) => {
      const btn = el("button", {
        type: "button",
        class: `prod-item${state.selectedProductId === p.id ? " is-selected" : ""}`
      });

      const thumb = el("img", { class: "prod-item-thumb", alt: p.name });
      thumb.src = p.cutout_thumb_url || p.cutout_url || fallbackThumbSvg(p.slide || idx + 1);
      thumb.addEventListener("error", () => { thumb.src = fallbackThumbSvg(p.slide || idx + 1); }, { once: true });

      const info = el("div");
      info.appendChild(el("div", { class: "prod-item-name" }, p.name || "Untitled product"));

      const meta = el("div", { class: "prod-item-meta" });
      if (p.category_id && catNameById.has(p.category_id)) {
        meta.appendChild(el("span", { class: "chip" }, catNameById.get(p.category_id)));
      }
      meta.appendChild(el("span", { class: `chip${p.published ? "" : " draft"}` }, p.published ? "Published" : "Draft"));
      if (p.featured) {
        meta.appendChild(el("span", { class: "chip featured" }, `Hero #${p.hero_order || p.slide || 1}`));
      }
      info.appendChild(meta);

      btn.appendChild(thumb);
      btn.appendChild(info);
      btn.addEventListener("click", () => {
        if (state.selectedProductId === p.id) return;
        if (!confirmDiscardIfDirty()) return;
        setDirty(false);
        state.selectedProductId = p.id;
        renderProductsTab();
      });
      listWrap.appendChild(btn);
    });
  }

  searchInput.addEventListener("input", () => {
    state.searchQuery = searchInput.value;
    renderList();
  });

  if (!state.selectedProductId && state.products.length) {
    state.selectedProductId = state.products[0].id;
  }

  renderList();

  const currentProduct = state.selectedProductId === "__new__"
    ? createBlankProduct()
    : state.products.find((p) => p.id === state.selectedProductId) || state.products[0];

  if (currentProduct) {
    renderProductForm(rightCol, currentProduct);
  }

  layout.appendChild(leftCol);
  layout.appendChild(rightCol);
  panel.appendChild(layout);
}

function renderProductForm(container, product) {
  container.textContent = "";
  const isNew = Boolean(product.isNew);
  const draft = {
    ...product,
    cutout_thumb_url: product.cutout_thumb_url || "",
    gallery: [...(product.gallery || [])],
    gallery_thumbs: Array.isArray(product.gallery)
      ? product.gallery.map((_, i) => (Array.isArray(product.gallery_thumbs) ? product.gallery_thumbs[i] || "" : ""))
      : [],
    links: { ...(product.links || {}) }
  };
  let slugManuallyEdited = !isNew;
  const removedStorageUrls = [];

  const titleEl = el("h2", { class: "panel-title" }, isNew ? "New Product" : `Edit: ${product.name}`);
  container.appendChild(titleEl);

  if (!isNew) {
    const counts = state.countsMap.get(product.id) || { shopee: 0, tiktok: 0, lazada: 0 };
    const statsRow = el("div", { class: "stats-row", style: "margin-top: 12px;" });
    for (const mp of MARKETPLACES) {
      const chip = el("span", { class: "stat-chip" });
      chip.appendChild(document.createTextNode(`${mp.statLabel} clicks: `));
      chip.appendChild(el("strong", {}, String(counts[mp.key] || 0)));
      statsRow.appendChild(chip);
    }
    container.appendChild(statsRow);
  }

  const row1 = el("div", { class: "grid-2" });
  const titleField = el("div", { class: "field" });
  titleField.appendChild(el("label", { for: "pf-name" }, "Title"));
  const nameInput = el("input", { class: "input", id: "pf-name", type: "text", placeholder: "e.g. Serving Bowl" });
  nameInput.value = draft.name;
  titleField.appendChild(nameInput);

  const slugField = el("div", { class: "field" });
  slugField.appendChild(el("label", { for: "pf-slug" }, "Slug (unique URL identifier)"));
  const slugInput = el("input", { class: "input", id: "pf-slug", type: "text", placeholder: "e.g. serving-bowl" });
  slugInput.value = draft.slug;
  slugField.appendChild(slugInput);
  row1.appendChild(titleField);
  row1.appendChild(slugField);
  container.appendChild(row1);

  nameInput.addEventListener("input", () => {
    setDirty(true);
    draft.name = nameInput.value;
    if (!slugManuallyEdited) {
      draft.slug = slugify(nameInput.value);
      slugInput.value = draft.slug;
    }
    updateDerivedPreview();
  });

  slugInput.addEventListener("input", () => {
    setDirty(true);
    slugManuallyEdited = true;
    draft.slug = slugify(slugInput.value);
  });

  const row2 = el("div", { class: "grid-2" });
  const catField = el("div", { class: "field" });
  catField.appendChild(el("label", { for: "pf-cat" }, "Category"));
  const catSelect = el("select", { class: "select", id: "pf-cat" });
  catSelect.appendChild(el("option", { value: "" }, "— Uncategorized —"));
  for (const c of state.categories) {
    const opt = el("option", { value: c.id }, c.name);
    if (draft.category_id === c.id) opt.selected = true;
    catSelect.appendChild(opt);
  }
  catSelect.addEventListener("change", () => {
    setDirty(true);
    draft.category_id = catSelect.value || null;
  });
  catField.appendChild(catSelect);

  const altField = el("div", { class: "field" });
  altField.appendChild(el("label", { for: "pf-alt" }, "Alt text (accessibility & grain description)"));
  const altInput = el("input", { class: "input", id: "pf-alt", type: "text" });
  altInput.value = draft.alt_text;
  altInput.addEventListener("input", () => { setDirty(true); draft.alt_text = altInput.value; });
  altField.appendChild(altInput);
  row2.appendChild(catField);
  row2.appendChild(altField);
  container.appendChild(row2);

  const descField = el("div", { class: "field" });
  descField.appendChild(el("label", { for: "pf-desc" }, "Description (plain text)"));
  const descInput = el("textarea", { class: "textarea", id: "pf-desc" });
  descInput.value = draft.description;
  descInput.addEventListener("input", () => {
    setDirty(true);
    draft.description = descInput.value;
    updateDerivedPreview();
  });
  descField.appendChild(descInput);
  container.appendChild(descField);

  /* Main Cutout Upload */
  const cutoutBox = el("div", { class: "section-box" });
  cutoutBox.appendChild(el("div", { class: "section-label" }, "Main Image (Transparent PNG Cutout)"));
  const previewRow = el("div", { class: "image-preview-row" });
  const cutoutImg = el("img", { class: "cutout-preview", alt: "Main cutout preview" });
  cutoutImg.src = draft.cutout_thumb_url || draft.cutout_url || fallbackThumbSvg(draft.slide || 1);
  cutoutImg.addEventListener("error", () => { cutoutImg.src = fallbackThumbSvg(draft.slide || 1); });

  const cutoutInput = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const replaceBtn = el("button", { type: "button", class: "btn line sm-btn" }, draft.cutout_url ? "Replace image" : "Upload PNG cutout");
  const removeCutoutBtn = el("button", { type: "button", class: "btn danger sm-btn", hidden: !draft.cutout_url }, "Remove");
  const cutoutMsg = el("p", { class: "msg muted", "aria-live": "polite" });

  replaceBtn.addEventListener("click", () => cutoutInput.click());
  removeCutoutBtn.addEventListener("click", () => {
    if (draft.cutout_url) removedStorageUrls.push(draft.cutout_url);
    if (draft.cutout_thumb_url) removedStorageUrls.push(draft.cutout_thumb_url);
    draft.cutout_url = "";
    draft.cutout_thumb_url = "";
    cutoutImg.src = fallbackThumbSvg(draft.slide || 1);
    removeCutoutBtn.hidden = true;
    replaceBtn.textContent = "Upload PNG cutout";
    setDirty(true);
  });

  cutoutInput.addEventListener("change", async () => {
    const file = cutoutInput.files && cutoutInput.files[0];
    cutoutInput.value = "";
    if (!file) return;
    replaceBtn.disabled = true;
    cutoutMsg.className = "msg muted";
    try {
      const folderId = draft.id || draft.slug || "draft";
      const { publicUrl, thumbUrl } = await uploadImageWithThumb(file, {
        folder: `products/${folderId}`,
        preservePng: true,
        maxSide: 1600,
        thumbMaxSide: 640,
        thumbQuality: 0.8,
        onProgress: (txt) => { cutoutMsg.textContent = txt; }
      });
      if (draft.cutout_url) removedStorageUrls.push(draft.cutout_url);
      if (draft.cutout_thumb_url) removedStorageUrls.push(draft.cutout_thumb_url);
      draft.cutout_url = publicUrl;
      draft.cutout_thumb_url = thumbUrl;
      cutoutImg.src = thumbUrl || publicUrl;
      removeCutoutBtn.hidden = false;
      replaceBtn.textContent = "Replace image";
      cutoutMsg.className = "msg ok";
      cutoutMsg.textContent = "Uploaded PNG cutout + WebP thumbnail (remember to Save product).";
      setDirty(true);
    } catch (err) {
      cutoutMsg.className = "msg error";
      cutoutMsg.textContent = friendlyError(err);
    } finally {
      replaceBtn.disabled = false;
    }
  });

  previewRow.appendChild(cutoutImg);
  previewRow.appendChild(replaceBtn);
  previewRow.appendChild(removeCutoutBtn);
  previewRow.appendChild(cutoutInput);
  cutoutBox.appendChild(previewRow);
  cutoutBox.appendChild(cutoutMsg);
  container.appendChild(cutoutBox);

  /* Gallery Images Upload */
  const galleryBox = el("div", { class: "section-box" });
  galleryBox.appendChild(el("div", { class: "section-label" }, "Gallery Photos (Converted to WebP)"));
  const galleryInput = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", multiple: true, hidden: true });
  const addGalleryBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Upload gallery images");
  const galleryMsg = el("p", { class: "msg muted", "aria-live": "polite" });
  const galleryGrid = el("div", { class: "gallery-grid" });

  function renderGalleryList() {
    galleryGrid.textContent = "";
    draft.gallery.forEach((url, idx) => {
      const gRow = el("div", { class: "gallery-row" });
      const gThumb = el("img", { class: "gallery-thumb", alt: `Gallery image ${idx + 1}` });
      gThumb.src = (draft.gallery_thumbs && draft.gallery_thumbs[idx]) || url;
      const gText = el("span", { class: "msg muted", style: "flex:1; margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" }, `Photo ${idx + 1}`);
      const upBtn = el("button", { type: "button", class: "btn line sm-btn", disabled: idx === 0, "aria-label": "Move gallery photo up" }, "Up");
      const dnBtn = el("button", { type: "button", class: "btn line sm-btn", disabled: idx === draft.gallery.length - 1, "aria-label": "Move gallery photo down" }, "Down");
      const rmBtn = el("button", { type: "button", class: "btn danger sm-btn" }, "Remove");

      upBtn.addEventListener("click", () => {
        [draft.gallery[idx - 1], draft.gallery[idx]] = [draft.gallery[idx], draft.gallery[idx - 1]];
        [draft.gallery_thumbs[idx - 1], draft.gallery_thumbs[idx]] = [draft.gallery_thumbs[idx] || "", draft.gallery_thumbs[idx - 1] || ""];
        setDirty(true);
        renderGalleryList();
      });
      dnBtn.addEventListener("click", () => {
        [draft.gallery[idx], draft.gallery[idx + 1]] = [draft.gallery[idx + 1], draft.gallery[idx]];
        [draft.gallery_thumbs[idx], draft.gallery_thumbs[idx + 1]] = [draft.gallery_thumbs[idx + 1] || "", draft.gallery_thumbs[idx] || ""];
        setDirty(true);
        renderGalleryList();
      });
      rmBtn.addEventListener("click", () => {
        removedStorageUrls.push(url);
        if (draft.gallery_thumbs && draft.gallery_thumbs[idx]) {
          removedStorageUrls.push(draft.gallery_thumbs[idx]);
        }
        draft.gallery.splice(idx, 1);
        draft.gallery_thumbs.splice(idx, 1);
        setDirty(true);
        renderGalleryList();
      });

      gRow.appendChild(gThumb);
      gRow.appendChild(gText);
      gRow.appendChild(upBtn);
      gRow.appendChild(dnBtn);
      gRow.appendChild(rmBtn);
      galleryGrid.appendChild(gRow);
    });
  }

  addGalleryBtn.addEventListener("click", () => galleryInput.click());
  galleryInput.addEventListener("change", async () => {
    const files = Array.from(galleryInput.files || []);
    galleryInput.value = "";
    if (!files.length) return;
    addGalleryBtn.disabled = true;
    galleryMsg.className = "msg muted";
    try {
      const folderId = draft.id || draft.slug || "draft";
      for (let i = 0; i < files.length; i++) {
        galleryMsg.textContent = `Processing & uploading ${i + 1} of ${files.length}...`;
        const { publicUrl, thumbUrl } = await uploadImageWithThumb(files[i], {
          folder: `products/${folderId}`,
          preservePng: false,
          maxSide: 1600,
          thumbMaxSide: 640,
          thumbQuality: 0.8
        });
        draft.gallery.push(publicUrl);
        draft.gallery_thumbs.push(thumbUrl);
      }
      galleryMsg.className = "msg ok";
      galleryMsg.textContent = `Uploaded ${files.length} image(s) + thumbnails (remember to Save product).`;
      setDirty(true);
      renderGalleryList();
    } catch (err) {
      galleryMsg.className = "msg error";
      galleryMsg.textContent = friendlyError(err);
    } finally {
      addGalleryBtn.disabled = false;
    }
  });

  renderGalleryList();
  galleryBox.appendChild(addGalleryBtn);
  galleryBox.appendChild(galleryInput);
  galleryBox.appendChild(galleryMsg);
  galleryBox.appendChild(galleryGrid);
  container.appendChild(galleryBox);

  /* Marketplace Links */
  const linksBox = el("div", { class: "section-box" });
  linksBox.appendChild(el("div", { class: "section-label" }, "Marketplace Links"));
  const linkValidators = {};
  const linkInputs = {};

  for (const mp of MARKETPLACES) {
    const f = el("div", { class: "field" });
    const iid = `pf-link-${mp.key}`;
    f.appendChild(el("label", { for: iid }, mp.label));
    const ctrl = el("div", { class: "link-row-controls" });
    const inp = el("input", { class: "input", id: iid, type: "url", placeholder: "https://... (leave empty to hide)" });
    inp.value = draft.links[mp.key] || "";
    const testBtn = el("button", { type: "button", class: "btn line" }, "Test link");
    const hint = el("p", { class: "msg", "aria-live": "polite" });

    const check = () => {
      const res = validateLink(inp.value);
      if (!res.ok) {
        hint.className = "msg error";
        hint.textContent = res.error;
      } else if (res.warning) {
        hint.className = "msg warn";
        hint.textContent = res.warning;
      } else {
        hint.className = "msg";
        hint.textContent = "";
      }
      return res;
    };

    inp.addEventListener("input", () => {
      setDirty(true);
      draft.links[mp.key] = inp.value;
      check();
    });
    check();

    testBtn.addEventListener("click", () => {
      const res = check();
      if (!res.ok) return;
      if (!res.url) {
        hint.className = "msg warn";
        hint.textContent = "Enter an https:// link first to test it.";
        return;
      }
      window.open(res.url, "_blank", "noopener,noreferrer");
    });

    ctrl.appendChild(inp);
    ctrl.appendChild(testBtn);
    f.appendChild(ctrl);
    f.appendChild(hint);
    linksBox.appendChild(f);
    linkValidators[mp.key] = check;
    linkInputs[mp.key] = inp;
  }
  container.appendChild(linksBox);

  /* Hero & Visibility Settings */
  const heroBox = el("div", { class: "section-box" });
  heroBox.appendChild(el("div", { class: "section-label" }, "Visibility & Hero Slider"));

  const switches = el("div", { class: "grid-2" });
  const pubLbl = el("label", { class: "switch-row" });
  const pubCb = el("input", { type: "checkbox", checked: draft.published });
  pubCb.addEventListener("change", () => { setDirty(true); draft.published = pubCb.checked; });
  pubLbl.appendChild(pubCb);
  pubLbl.appendChild(el("span", {}, "Published (visible to visitors)"));

  const featLbl = el("label", { class: "switch-row" });
  const featCb = el("input", { type: "checkbox", checked: draft.featured });
  featLbl.appendChild(featCb);
  featLbl.appendChild(el("span", {}, "Show in hero slider"));
  switches.appendChild(pubLbl);
  switches.appendChild(featLbl);
  heroBox.appendChild(switches);

  const heroDetails = el("div", { hidden: !draft.featured });
  featCb.addEventListener("change", () => {
    setDirty(true);
    draft.featured = featCb.checked;
    heroDetails.hidden = !draft.featured;
  });

  const hGrid = el("div", { class: "grid-2" });
  const orderField = el("div", { class: "field" });
  orderField.appendChild(el("label", { for: "pf-hero-order" }, "Hero order"));
  const orderInput = el("input", { class: "input", id: "pf-hero-order", type: "number", min: "1", max: "20" });
  orderInput.value = String(draft.hero_order || 1);
  orderInput.addEventListener("input", () => { setDirty(true); draft.hero_order = Number(orderInput.value) || 1; });
  orderField.appendChild(orderInput);

  const themeField = el("div", { class: "field" });
  themeField.appendChild(el("label", { for: "pf-theme" }, "Hero stage theme"));
  const themeSelect = el("select", { class: "select", id: "pf-theme" });
  for (const tKey of Object.keys(HERO_THEMES)) {
    const opt = el("option", { value: tKey }, tKey.charAt(0).toUpperCase() + tKey.slice(1));
    if (draft.theme === tKey) opt.selected = true;
    themeSelect.appendChild(opt);
  }
  themeSelect.addEventListener("change", () => { setDirty(true); draft.theme = themeSelect.value; });
  themeField.appendChild(themeSelect);
  hGrid.appendChild(orderField);
  hGrid.appendChild(themeField);
  heroDetails.appendChild(hGrid);

  const pillField = el("div", { class: "field" });
  pillField.appendChild(el("label", { for: "pf-pill" }, "Hero pill tag (optional)"));
  const pillInput = el("input", { class: "input", id: "pf-pill", type: "text", placeholder: "e.g. HAND-CARVED" });
  pillInput.value = draft.hero_pill;
  pillField.appendChild(pillInput);

  const headField = el("div", { class: "field" });
  headField.appendChild(el("label", { for: "pf-head" }, "Hero headline — two lines separated by \"/\" (optional)"));
  const headInput = el("input", { class: "input", id: "pf-head", type: "text", placeholder: "e.g. Feast / Tray" });
  headInput.value = draft.hero_headline;
  headField.appendChild(headInput);

  const bodyField = el("div", { class: "field" });
  bodyField.appendChild(el("label", { for: "pf-hbody" }, "Hero body — two lines separated by newline (optional)"));
  const hBodyInput = el("textarea", { class: "textarea", id: "pf-hbody", style: "min-height:76px;" });
  hBodyInput.value = draft.hero_body;
  bodyField.appendChild(hBodyInput);

  const derivedNote = el("p", { class: "msg muted" });
  function updateDerivedPreview() {
    const derived = deriveHeroCopy(draft);
    derivedNote.textContent = `Hero copy preview: [${derived.pill}] ${derived.headline.join(" / ")} — ${derived.body.join(" ")}`;
  }
  updateDerivedPreview();

  pillInput.addEventListener("input", () => { setDirty(true); draft.hero_pill = pillInput.value; updateDerivedPreview(); });
  headInput.addEventListener("input", () => { setDirty(true); draft.hero_headline = headInput.value; updateDerivedPreview(); });
  hBodyInput.addEventListener("input", () => { setDirty(true); draft.hero_body = hBodyInput.value; updateDerivedPreview(); });

  heroDetails.appendChild(pillField);
  heroDetails.appendChild(headField);
  heroDetails.appendChild(bodyField);
  heroDetails.appendChild(derivedNote);
  heroBox.appendChild(heroDetails);
  container.appendChild(heroBox);

  /* Footer Save & Delete with confirm */
  const footer = el("div", { class: "footer-bar" });
  const saveStatus = el("p", { class: "msg", "aria-live": "polite", style: "margin:0;" });
  const btnGroup = el("div", { class: "confirm-box" });

  if (!isNew) {
    const delBtn = el("button", { type: "button", class: "btn danger" }, "Delete");
    const confirmDelBtn = el("button", { type: "button", class: "btn danger", hidden: true }, "Confirm delete");
    const cancelDelBtn = el("button", { type: "button", class: "btn line", hidden: true }, "Cancel");

    delBtn.addEventListener("click", () => {
      delBtn.hidden = true;
      confirmDelBtn.hidden = false;
      cancelDelBtn.hidden = false;
    });
    cancelDelBtn.addEventListener("click", () => {
      delBtn.hidden = false;
      confirmDelBtn.hidden = true;
      cancelDelBtn.hidden = true;
    });
    confirmDelBtn.addEventListener("click", async () => {
      confirmDelBtn.disabled = true;
      saveStatus.className = "msg muted";
      saveStatus.textContent = "Deleting product...";
      try {
        await deleteProduct(product);
        state.products = state.products.filter((p) => p.id !== product.id);
        state.selectedProductId = state.products[0] ? state.products[0].id : "__new__";
        setDirty(false);
        renderProductsTab();
      } catch (err) {
        saveStatus.className = "msg error";
        saveStatus.textContent = friendlyError(err);
        confirmDelBtn.disabled = false;
      }
    });

    btnGroup.appendChild(delBtn);
    btnGroup.appendChild(confirmDelBtn);
    btnGroup.appendChild(cancelDelBtn);
  }

  const saveBtn = el("button", { type: "button", class: "btn fill" }, "Save product");
  saveBtn.addEventListener("click", async () => {
    const cleanName = draft.name.trim();
    const cleanSlug = slugify(draft.slug || cleanName);
    if (!cleanName || !cleanSlug) {
      saveStatus.className = "msg error";
      saveStatus.textContent = "Title and slug are required.";
      return;
    }
    const slugConflict = state.products.find((p) => p.id !== draft.id && p.slug === cleanSlug);
    if (slugConflict) {
      saveStatus.className = "msg error";
      saveStatus.textContent = `Slug "${cleanSlug}" is already used by "${slugConflict.name}".`;
      return;
    }

    let hasLinkError = false;
    for (const mp of MARKETPLACES) {
      const res = linkValidators[mp.key]();
      if (!res.ok) hasLinkError = true;
      else {
        draft.links[mp.key] = res.url;
        linkInputs[mp.key].value = res.url;
      }
    }
    if (hasLinkError) {
      saveStatus.className = "msg error";
      saveStatus.textContent = "Fix invalid marketplace link(s) before saving.";
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    saveStatus.className = "msg muted";
    saveStatus.textContent = "Saving to Supabase...";

    try {
      const saved = await saveProduct({ ...draft, name: cleanName, slug: cleanSlug, id: draft.id || cleanSlug });
      for (const oldUrl of removedStorageUrls) {
        if (oldUrl !== saved.cutout_url && !saved.gallery.includes(oldUrl)) {
          deleteSiteImageByUrl(oldUrl);
        }
      }
      removedStorageUrls.length = 0;

      const idx = state.products.findIndex((p) => p.id === saved.id);
      if (idx >= 0) state.products[idx] = saved;
      else state.products.push(saved);

      state.selectedProductId = saved.id;
      setDirty(false);
      renderProductsTab();
      const statusNode = panels.products.querySelector(".footer-bar .msg");
      if (statusNode) {
        statusNode.className = "msg ok";
        statusNode.textContent = "Product saved.";
      }
    } catch (err) {
      saveStatus.className = "msg error";
      saveStatus.textContent = friendlyError(err);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save product";
    }
  });

  btnGroup.appendChild(saveBtn);
  footer.appendChild(saveStatus);
  footer.appendChild(btnGroup);
  container.appendChild(footer);
}

/* ==================== TAB 2: CATEGORIES ==================== */
function renderCategoriesTab() {
  const panel = panels.categories;
  panel.textContent = "";

  const head = el("div", { class: "panel-head" });
  head.appendChild(el("h1", { class: "panel-title" }, "Categories"));
  panel.appendChild(head);

  const status = el("p", { class: "msg muted", "aria-live": "polite", style: "margin-bottom:14px;" });
  panel.appendChild(status);

  state.categories.forEach((cat, idx) => {
    const row = el("div", { class: "row-item" });
    const nameInp = el("input", { class: "input", type: "text", "aria-label": `Category name: ${cat.name}` });
    nameInp.value = cat.name;
    nameInp.addEventListener("input", () => setDirty(true));

    const renameBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Rename");
    const upBtn = el("button", { type: "button", class: "btn line sm-btn", disabled: idx === 0 }, "Up");
    const dnBtn = el("button", { type: "button", class: "btn line sm-btn", disabled: idx === state.categories.length - 1 }, "Down");
    const delBtn = el("button", { type: "button", class: "btn danger sm-btn" }, "Delete");
    const confBtn = el("button", { type: "button", class: "btn danger sm-btn", hidden: true }, "Confirm");
    const cancBtn = el("button", { type: "button", class: "btn line sm-btn", hidden: true }, "Cancel");

    renameBtn.addEventListener("click", async () => {
      const nextName = nameInp.value.trim();
      if (!nextName) return;
      renameBtn.disabled = true;
      status.className = "msg muted";
      status.textContent = "Saving category...";
      try {
        const saved = await saveCategory({ ...cat, name: nextName, slug: slugify(nextName) });
        state.categories[idx] = saved;
        setDirty(false);
        renderCategoriesTab();
        panels.categories.querySelector(".msg").className = "msg ok";
        panels.categories.querySelector(".msg").textContent = "Category renamed.";
      } catch (err) {
        status.className = "msg error";
        status.textContent = friendlyError(err);
      } finally {
        renameBtn.disabled = false;
      }
    });

    async function move(delta) {
      const target = idx + delta;
      const copy = [...state.categories];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      status.className = "msg muted";
      status.textContent = "Reordering...";
      try {
        await reorderCategories(copy);
        state.categories = copy.map((c, i) => ({ ...c, sort_order: i + 1 }));
        renderCategoriesTab();
      } catch (err) {
        status.className = "msg error";
        status.textContent = friendlyError(err);
      }
    }

    upBtn.addEventListener("click", () => move(-1));
    dnBtn.addEventListener("click", () => move(1));
    delBtn.addEventListener("click", () => { delBtn.hidden = true; confBtn.hidden = false; cancBtn.hidden = false; });
    cancBtn.addEventListener("click", () => { delBtn.hidden = false; confBtn.hidden = true; cancBtn.hidden = true; });
    confBtn.addEventListener("click", async () => {
      confBtn.disabled = true;
      try {
        await deleteCategory(cat.id);
        state.categories = state.categories.filter((c) => c.id !== cat.id);
        state.products = state.products.map((p) => (p.category_id === cat.id ? { ...p, category_id: null } : p));
        renderCategoriesTab();
      } catch (err) {
        status.className = "msg error";
        status.textContent = friendlyError(err);
        confBtn.disabled = false;
      }
    });

    row.appendChild(nameInp);
    row.appendChild(renameBtn);
    row.appendChild(upBtn);
    row.appendChild(dnBtn);
    row.appendChild(delBtn);
    row.appendChild(confBtn);
    row.appendChild(cancBtn);
    panel.appendChild(row);
  });

  const addBox = el("div", { class: "section-box" });
  addBox.appendChild(el("div", { class: "section-label" }, "Add New Category"));
  const addRow = el("div", { class: "link-row-controls" });
  const newInp = el("input", { class: "input", type: "text", placeholder: "Category name (e.g. Dining Sets)" });
  const newBtn = el("button", { type: "button", class: "btn fill" }, "Add category");

  newBtn.addEventListener("click", async () => {
    const name = newInp.value.trim();
    if (!name) return;
    newBtn.disabled = true;
    status.className = "msg muted";
    status.textContent = "Adding category...";
    try {
      const saved = await saveCategory({
        name,
        slug: slugify(name),
        sort_order: state.categories.length + 1
      });
      state.categories.push(saved);
      renderCategoriesTab();
    } catch (err) {
      status.className = "msg error";
      status.textContent = friendlyError(err);
    } finally {
      newBtn.disabled = false;
    }
  });

  addRow.appendChild(newInp);
  addRow.appendChild(newBtn);
  addBox.appendChild(addRow);
  panel.appendChild(addBox);
}

/* ==================== TAB 3: NAV BAR ==================== */
function renderNavTab() {
  const panel = panels.nav;
  panel.textContent = "";

  const draftNav = state.navItems.map((n) => ({ ...n }));

  const head = el("div", { class: "panel-head" });
  head.appendChild(el("h1", { class: "panel-title" }, "Navigation Bar"));
  panel.appendChild(head);

  const preview = el("div", { class: "nav-preview", "aria-label": "Navigation preview" });
  panel.appendChild(preview);

  function refreshPreview() {
    preview.textContent = "";
    const shown = draftNav.filter((n) => n.visible !== false && n.label.trim());
    if (!shown.length) {
      preview.appendChild(el("span", { class: "msg muted", style: "margin:0;" }, "No visible links."));
      return;
    }
    shown.forEach((n) => preview.appendChild(el("span", {}, n.label.trim())));
  }
  refreshPreview();

  const listWrap = el("div");
  panel.appendChild(listWrap);

  function renderNavRows() {
    listWrap.textContent = "";
    draftNav.forEach((item, idx) => {
      const row = el("div", { class: "row-item" });
      const labelInp = el("input", { class: "input", type: "text", "aria-label": `Nav label (${item.kind})` });
      labelInp.value = item.label;
      labelInp.addEventListener("input", () => {
        item.label = labelInp.value;
        setDirty(true);
        refreshPreview();
      });

      const visLbl = el("label", { class: "switch-row" });
      const visCb = el("input", { type: "checkbox", checked: item.visible !== false });
      visCb.addEventListener("change", () => {
        item.visible = visCb.checked;
        setDirty(true);
        refreshPreview();
      });
      visLbl.appendChild(visCb);
      visLbl.appendChild(el("span", {}, "Visible"));

      const upBtn = el("button", { type: "button", class: "btn line sm-btn", disabled: idx === 0 }, "Up");
      const dnBtn = el("button", { type: "button", class: "btn line sm-btn", disabled: idx === draftNav.length - 1 }, "Down");
      upBtn.addEventListener("click", () => {
        [draftNav[idx - 1], draftNav[idx]] = [draftNav[idx], draftNav[idx - 1]];
        setDirty(true);
        renderNavRows();
        refreshPreview();
      });
      dnBtn.addEventListener("click", () => {
        [draftNav[idx], draftNav[idx + 1]] = [draftNav[idx + 1], draftNav[idx]];
        setDirty(true);
        renderNavRows();
        refreshPreview();
      });

      row.appendChild(el("span", { class: "chip" }, BUILTIN_KINDS.includes(item.kind) ? item.kind : "custom"));
      row.appendChild(labelInp);

      if (item.kind === "custom") {
        const urlInp = el("input", { class: "input", type: "text", placeholder: "https://... or /path" });
        urlInp.value = item.url || "";
        urlInp.addEventListener("input", () => {
          item.url = urlInp.value;
          setDirty(true);
        });
        row.appendChild(urlInp);
      }

      row.appendChild(visLbl);
      row.appendChild(upBtn);
      row.appendChild(dnBtn);

      if (item.kind === "custom") {
        const delBtn = el("button", { type: "button", class: "btn danger sm-btn" }, "Delete");
        delBtn.addEventListener("click", async () => {
          try {
            await deleteNavItem(item);
            draftNav.splice(idx, 1);
            state.navItems = draftNav.map((n) => ({ ...n }));
            renderNavRows();
            refreshPreview();
          } catch (err) {
            navStatus.className = "msg error";
            navStatus.textContent = friendlyError(err);
          }
        });
        row.appendChild(delBtn);
      }

      listWrap.appendChild(row);
    });
  }

  renderNavRows();

  const customBox = el("div", { class: "section-box" });
  customBox.appendChild(el("div", { class: "section-label" }, "Add Custom Nav Link"));
  const cGrid = el("div", { class: "grid-2" });
  const cLabel = el("input", { class: "input", type: "text", placeholder: "Label (e.g. Reviews)" });
  const cUrl = el("input", { class: "input", type: "text", placeholder: "https://... or /reviews" });
  const cBtn = el("button", { type: "button", class: "btn line", style: "margin-top:10px;" }, "Add link");
  const cErr = el("p", { class: "msg error" });

  cBtn.addEventListener("click", () => {
    cErr.textContent = "";
    const lbl = cLabel.value.trim();
    const urlCheck = validateNavUrl(cUrl.value);
    if (!lbl) { cErr.textContent = "Label is required."; return; }
    if (!urlCheck.ok) { cErr.textContent = urlCheck.error; return; }
    draftNav.push({ id: `nav-custom-${Date.now()}`, label: lbl, kind: "custom", url: urlCheck.url, position: draftNav.length + 1, visible: true });
    cLabel.value = "";
    cUrl.value = "";
    setDirty(true);
    renderNavRows();
    refreshPreview();
  });

  cGrid.appendChild(cLabel);
  cGrid.appendChild(cUrl);
  customBox.appendChild(cGrid);
  customBox.appendChild(cBtn);
  customBox.appendChild(cErr);
  panel.appendChild(customBox);

  const footer = el("div", { class: "footer-bar" });
  const navStatus = el("p", { class: "msg", "aria-live": "polite", style: "margin:0;" });
  const saveBtn = el("button", { type: "button", class: "btn fill" }, "Save navigation");

  saveBtn.addEventListener("click", async () => {
    for (const item of draftNav) {
      if (!item.label.trim()) {
        navStatus.className = "msg error";
        navStatus.textContent = "Every navigation item needs a label.";
        return;
      }
      if (item.kind === "custom") {
        const res = validateNavUrl(item.url);
        if (!res.ok) {
          navStatus.className = "msg error";
          navStatus.textContent = `${item.label}: ${res.error}`;
          return;
        }
        item.url = res.url;
      }
    }
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    navStatus.className = "msg muted";
    navStatus.textContent = "Saving navigation...";
    try {
      state.navItems = await saveNavItems(draftNav);
      setDirty(false);
      navStatus.className = "msg ok";
      navStatus.textContent = "Navigation saved.";
    } catch (err) {
      navStatus.className = "msg error";
      navStatus.textContent = friendlyError(err);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save navigation";
    }
  });

  footer.appendChild(navStatus);
  footer.appendChild(saveBtn);
  panel.appendChild(footer);
}

/* ==================== TAB 4: BRAND & CONTACT ==================== */
function renderSettingsTab() {
  const panel = panels.settings;
  panel.textContent = "";
  const draft = {
    ...state.settings,
    logo_shape: state.settings?.logo_shape === "original" ? "original" : "circle",
    show_brand_text: state.settings?.show_brand_text !== false
  };

  const head = el("div", { class: "panel-head" });
  head.appendChild(el("h1", { class: "panel-title" }, "Brand & Contact"));
  panel.appendChild(head);

  const fields = [
    { key: "brand_name", label: "Brand name", type: "text" },
    { key: "tagline", label: "Tagline", type: "text" },
    { key: "address", label: "Store address", type: "text" },
    { key: "hours", label: "Opening hours", type: "text" },
    { key: "phone", label: "Phone / Mobile", type: "text" },
    { key: "email", label: "Email", type: "email" },
    { key: "facebook_url", label: "Facebook URL (https://)", type: "url" },
    { key: "messenger_url", label: "Messenger URL (https://)", type: "url" },
    { key: "map_url", label: "Google Maps URL (https://)", type: "url" }
  ];

  let refreshLogoPreviews = () => {};

  const grid = el("div", { class: "grid-2" });
  for (const f of fields) {
    const wrap = el("div", { class: "field" });
    wrap.appendChild(el("label", { for: `set-${f.key}` }, f.label));
    const inp = el("input", { class: "input", id: `set-${f.key}`, type: f.type });
    inp.value = draft[f.key] || "";
    inp.addEventListener("input", () => {
      draft[f.key] = inp.value;
      setDirty(true);
      if (f.key === "brand_name") refreshLogoPreviews();
    });
    wrap.appendChild(inp);
    grid.appendChild(wrap);
  }
  panel.appendChild(grid);

  const affField = el("div", { class: "field" });
  affField.appendChild(el("label", { for: "set-aff" }, "Affiliate / marketplace note (plain text)"));
  const affInp = el("textarea", { class: "textarea", id: "set-aff", style: "min-height:80px;" });
  affInp.value = draft.affiliate_note || "";
  affInp.addEventListener("input", () => { draft.affiliate_note = affInp.value; setDirty(true); });
  affField.appendChild(affInp);
  panel.appendChild(affField);

  /* Logo Manager & Header Lockup Preview */
  const logoBox = el("div", { class: "section-box" });
  logoBox.appendChild(el("div", { class: "section-label" }, "Logo & Header Lockup"));
  logoBox.appendChild(el("p", { class: "hint", style: "margin-bottom:12px;" }, "Square image, at least 512px; a transparent PNG works best."));

  const logoRow = el("div", { class: "image-preview-row" });
  const logoFile = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const upLogoBtn = el("button", { type: "button", class: "btn line sm-btn" }, draft.logo_url ? "Replace logo" : "Upload logo");
  const rmLogoBtn = el("button", { type: "button", class: "btn danger sm-btn", hidden: !draft.logo_url }, "Remove logo");
  const logoMsg = el("p", { class: "msg muted", "aria-live": "polite" });

  const logoOpts = el("div", { class: "grid-2", style: "margin-top:12px;" });
  const shapeField = el("div", { class: "field", style: "margin-top:0;" });
  shapeField.appendChild(el("label", { for: "set-logo_shape" }, "Logo shape"));
  const shapeSelect = el("select", { class: "select", id: "set-logo_shape" });
  for (const [val, label] of [["circle", "Circle crop"], ["original", "Original"]]) {
    const opt = el("option", { value: val }, label);
    if (draft.logo_shape === val) opt.selected = true;
    shapeSelect.appendChild(opt);
  }
  shapeSelect.addEventListener("change", () => {
    draft.logo_shape = shapeSelect.value === "original" ? "original" : "circle";
    setDirty(true);
    refreshLogoPreviews();
  });
  shapeField.appendChild(shapeSelect);

  const showTextWrap = el("div", { class: "field", style: "margin-top:0; display:flex; align-items:flex-end;" });
  const showTextLbl = el("label", { class: "switch-row", style: "width:100%; min-height:46px;" });
  const showTextChk = el("input", { type: "checkbox", id: "set-show_brand_text", checked: draft.show_brand_text });
  showTextChk.addEventListener("change", () => {
    draft.show_brand_text = showTextChk.checked;
    setDirty(true);
    refreshLogoPreviews();
  });
  showTextLbl.appendChild(showTextChk);
  showTextLbl.appendChild(document.createTextNode("Show brand name next to the logo"));
  showTextWrap.appendChild(showTextLbl);

  logoOpts.appendChild(shapeField);
  logoOpts.appendChild(showTextWrap);

  const previewGrid = el("div", { class: "logo-preview-grid" });
  const previewSlots = [
    { bg: "dark", title: "Dark brown header" },
    { bg: "amber", title: "Amber accent" },
    { bg: "cream", title: "Cream background" }
  ].map(({ bg, title }) => {
    const swatch = el("div", { class: "logo-swatch", "data-bg": bg });
    swatch.appendChild(el("span", { class: "logo-swatch-label" }, title));
    const slot = el("div", { class: "brand-lockup" });
    swatch.appendChild(slot);
    previewGrid.appendChild(swatch);
    return slot;
  });

  refreshLogoPreviews = () => {
    for (const slot of previewSlots) {
      renderBrandLockup(slot, draft, { sizePx: 40 });
    }
  };

  upLogoBtn.addEventListener("click", () => logoFile.click());
  rmLogoBtn.addEventListener("click", () => {
    if (draft.logo_url) deleteSiteImageByUrl(draft.logo_url);
    if (draft.logo_thumb_url) deleteSiteImageByUrl(draft.logo_thumb_url);
    draft.logo_url = "";
    draft.logo_thumb_url = "";
    rmLogoBtn.hidden = true;
    upLogoBtn.textContent = "Upload logo";
    logoMsg.className = "msg muted";
    logoMsg.textContent = "Logo removed (click Save settings to publish).";
    setDirty(true);
    refreshLogoPreviews();
  });

  logoFile.addEventListener("change", async () => {
    const file = logoFile.files && logoFile.files[0];
    logoFile.value = "";
    if (!file) return;
    upLogoBtn.disabled = true;
    try {
      const old = draft.logo_url;
      const oldThumb = draft.logo_thumb_url;
      const { publicUrl, thumbUrl } = await uploadImageWithThumb(file, {
        folder: "brand",
        preservePng: true,
        maxSide: 512,
        thumbMaxSide: 192,
        thumbQuality: 0.85,
        onProgress: (txt) => { logoMsg.textContent = txt; }
      });
      if (old) deleteSiteImageByUrl(old);
      if (oldThumb) deleteSiteImageByUrl(oldThumb);
      draft.logo_url = publicUrl;
      draft.logo_thumb_url = thumbUrl;
      rmLogoBtn.hidden = false;
      upLogoBtn.textContent = "Replace logo";
      logoMsg.className = "msg ok";
      logoMsg.textContent = "Logo & 192px thumbnail uploaded (click Save settings to publish).";
      setDirty(true);
      refreshLogoPreviews();
    } catch (err) {
      logoMsg.className = "msg error";
      logoMsg.textContent = friendlyError(err);
    } finally {
      upLogoBtn.disabled = false;
    }
  });

  logoRow.appendChild(upLogoBtn);
  logoRow.appendChild(rmLogoBtn);
  logoRow.appendChild(logoFile);
  logoBox.appendChild(logoRow);
  logoBox.appendChild(logoOpts);
  logoBox.appendChild(previewGrid);
  logoBox.appendChild(logoMsg);
  panel.appendChild(logoBox);
  refreshLogoPreviews();

  const footer = el("div", { class: "footer-bar" });
  const status = el("p", { class: "msg", "aria-live": "polite", style: "margin:0;" });
  const saveBtn = el("button", { type: "button", class: "btn fill" }, "Save settings");

  saveBtn.addEventListener("click", async () => {
    for (const uKey of ["facebook_url", "messenger_url", "map_url"]) {
      const check = validateOptionalUrl(draft[uKey]);
      if (!check.ok) {
        status.className = "msg error";
        status.textContent = `${uKey}: ${check.error}`;
        return;
      }
      draft[uKey] = check.url;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    status.className = "msg muted";
    status.textContent = "Saving settings...";
    try {
      state.settings = await saveSettings(draft);
      renderBrandLockup(adminLogo, state.settings, { sizePx: 38 });
      applyBrandHead(state.settings);
      setDirty(false);
      status.className = "msg ok";
      status.textContent = "Settings saved.";
    } catch (err) {
      status.className = "msg error";
      status.textContent = friendlyError(err);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save settings";
    }
  });

  footer.appendChild(status);
  footer.appendChild(saveBtn);
  panel.appendChild(footer);
}

/* ==================== SHARED RICH TEXT EDITOR ==================== */
function createRichTextEditor({ idPrefix, labelText, initialValue, getUploadFolder, onChange }) {
  const wrap = el("div", { class: "field" });
  const textareaId = `${idPrefix}-body`;
  wrap.appendChild(el("label", { for: textareaId }, labelText));

  const rtWrap = el("div", { class: "rt-wrap" });
  const toolbar = el("div", { class: "rt-toolbar", role: "toolbar", "aria-label": "Formatting tools" });
  const inlineBar = el("div", { class: "rt-inline-bar", hidden: true });
  const uploadMsg = el("p", { class: "msg muted", "aria-live": "polite" });

  const textarea = el("textarea", { class: "textarea", id: textareaId, style: "min-height: 200px;" });
  textarea.value = initialValue || "";

  const previewBox = el("div", { class: "rt-preview", hidden: true });
  let previewMode = false;

  function insertAtCursor(before, after = "", placeholder = "") {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const selected = textarea.value.slice(start, end) || placeholder;
    const nextText = textarea.value.slice(0, start) + before + selected + after + textarea.value.slice(end);
    textarea.value = nextText;
    const cursorPos = start + before.length + selected.length + after.length;
    textarea.focus();
    if (typeof textarea.setSelectionRange === "function") {
      textarea.setSelectionRange(cursorPos, cursorPos);
    }
    onChange(textarea.value);
  }

  function insertLinePrefix(prefix) {
    const start = textarea.selectionStart ?? 0;
    const lineStart = textarea.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    textarea.value = textarea.value.slice(0, lineStart) + prefix + textarea.value.slice(lineStart);
    textarea.focus();
    onChange(textarea.value);
  }

  const hBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Heading");
  const bBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Bold");
  const iBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Italic");
  const ulBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Bullet list");
  const linkBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Link");
  const imgBtn = el("button", { type: "button", class: "btn line sm-btn" }, "Insert image");
  const prevBtn = el("button", { type: "button", class: "btn line sm-btn", "aria-pressed": "false" }, "Preview");

  hBtn.addEventListener("click", () => insertLinePrefix("## "));
  bBtn.addEventListener("click", () => insertAtCursor("**", "**", "bold text"));
  iBtn.addEventListener("click", () => insertAtCursor("*", "*", "italic text"));
  ulBtn.addEventListener("click", () => insertLinePrefix("- "));

  linkBtn.addEventListener("click", () => {
    inlineBar.textContent = "";
    inlineBar.hidden = false;
    const grid = el("div", { class: "grid-2" });
    const lTxt = el("input", { class: "input", type: "text", placeholder: "Link text" });
    const lUrl = el("input", { class: "input", type: "url", placeholder: "https://..., mailto:, tel:, or /path" });
    const err = el("p", { class: "msg error" });
    const add = el("button", { type: "button", class: "btn fill sm-btn", style: "margin-top:8px;" }, "Insert link");
    const cancel = el("button", { type: "button", class: "btn line sm-btn", style: "margin-top:8px;margin-left:8px;" }, "Cancel");

    add.addEventListener("click", () => {
      err.textContent = "";
      const txt = lTxt.value.trim() || "link";
      const safe = sanitizeHref(lUrl.value);
      if (!safe.ok) {
        err.textContent = "Enter a valid https://, mailto:, tel:, or /path URL.";
        return;
      }
      insertAtCursor(`[${txt}](${safe.href})`, "");
      inlineBar.hidden = true;
    });
    cancel.addEventListener("click", () => { inlineBar.hidden = true; });

    grid.appendChild(lTxt);
    grid.appendChild(lUrl);
    inlineBar.appendChild(grid);
    inlineBar.appendChild(add);
    inlineBar.appendChild(cancel);
    inlineBar.appendChild(err);
    lTxt.focus();
  });

  imgBtn.addEventListener("click", () => {
    inlineBar.textContent = "";
    inlineBar.hidden = false;
    const altInp = el("input", { class: "input", type: "text", placeholder: "Required image alt description" });
    const fileInp = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
    const chooseBtn = el("button", { type: "button", class: "btn fill sm-btn", style: "margin-top:8px;" }, "Choose & Upload image");
    const cancelBtn = el("button", { type: "button", class: "btn line sm-btn", style: "margin-top:8px;margin-left:8px;" }, "Cancel");
    const err = el("p", { class: "msg error" });

    chooseBtn.addEventListener("click", () => {
      err.textContent = "";
      if (!altInp.value.trim()) {
        err.textContent = "Alt text is required before uploading.";
        altInp.focus();
        return;
      }
      fileInp.click();
    });

    fileInp.addEventListener("change", async () => {
      const file = fileInp.files && fileInp.files[0];
      fileInp.value = "";
      if (!file) return;
      chooseBtn.disabled = true;
      uploadMsg.className = "msg muted";
      try {
        const { publicUrl } = await uploadSiteImage(file, {
          folder: getUploadFolder(),
          preservePng: file.type === "image/png",
          onProgress: (txt) => { uploadMsg.textContent = txt; }
        });
        const altClean = altInp.value.trim().replace(/[\[\]\r\n]/g, "");
        insertAtCursor(`\n![${altClean}](${publicUrl})\n`, "");
        uploadMsg.className = "msg ok";
        uploadMsg.textContent = "Image inserted.";
        inlineBar.hidden = true;
      } catch (e) {
        uploadMsg.className = "msg error";
        uploadMsg.textContent = friendlyError(e);
      } finally {
        chooseBtn.disabled = false;
      }
    });

    cancelBtn.addEventListener("click", () => { inlineBar.hidden = true; });

    inlineBar.appendChild(altInp);
    inlineBar.appendChild(fileInp);
    inlineBar.appendChild(chooseBtn);
    inlineBar.appendChild(cancelBtn);
    inlineBar.appendChild(err);
    altInp.focus();
  });

  prevBtn.addEventListener("click", () => {
    previewMode = !previewMode;
    prevBtn.setAttribute("aria-pressed", previewMode ? "true" : "false");
    prevBtn.textContent = previewMode ? "Edit" : "Preview";
    textarea.hidden = previewMode;
    previewBox.hidden = !previewMode;
    if (previewMode) {
      previewBox.textContent = "";
      previewBox.appendChild(renderRichText(textarea.value));
    }
  });

  textarea.addEventListener("input", () => onChange(textarea.value));

  toolbar.append(hBtn, bBtn, iBtn, ulBtn, linkBtn, imgBtn, prevBtn);
  rtWrap.append(toolbar, inlineBar, textarea, previewBox, uploadMsg);
  wrap.appendChild(rtWrap);
  return { element: wrap, getValue: () => textarea.value };
}

function createLockIcon() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.2");
  svg.setAttribute("aria-hidden", "true");
  const rect = document.createElementNS(svgNS, "rect");
  rect.setAttribute("x", "5");
  rect.setAttribute("y", "11");
  rect.setAttribute("width", "14");
  rect.setAttribute("height", "10");
  rect.setAttribute("rx", "2");
  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", "M8 11V7a4 4 0 0 1 8 0v4");
  svg.append(rect, path);
  return svg;
}

/* ==================== TAB 5: PAGES ==================== */
function renderPagesTab() {
  const panel = panels.pages;
  panel.textContent = "";

  const head = el("div", { class: "panel-head" });
  head.appendChild(el("h1", { class: "panel-title" }, "Pages"));
  const addBtn = el("button", { type: "button", class: "btn fill" }, "Add page");
  addBtn.addEventListener("click", () => {
    if (!confirmDiscardIfDirty()) return;
    setDirty(false);
    state.selectedPageSlug = "__new__";
    renderPagesTab();
  });
  head.appendChild(addBtn);
  panel.appendChild(head);

  const layout = el("div", { class: "products-layout" });
  const leftCol = el("div");
  const rightCol = el("div");
  const listWrap = el("div", { class: "prod-list" });
  leftCol.appendChild(listWrap);

  state.pages.forEach((pg) => {
    const isBuiltin = BUILTIN_PAGE_SLUGS.includes(pg.slug);
    const btn = el("button", {
      type: "button",
      class: `prod-item${state.selectedPageSlug === pg.slug ? " is-selected" : ""}`,
      style: "grid-template-columns: 1fr;"
    });
    const info = el("div");
    info.appendChild(el("div", { class: "prod-item-name" }, pg.title || pg.slug));
    const meta = el("div", { class: "prod-item-meta" });
    if (isBuiltin) {
      const chip = el("span", { class: "chip lock-badge featured" });
      chip.appendChild(createLockIcon());
      chip.appendChild(document.createTextNode("Built-in"));
      meta.appendChild(chip);
    } else {
      meta.appendChild(el("span", { class: "chip" }, `/p/${pg.slug}`));
    }
    meta.appendChild(el("span", { class: `chip${pg.published ? "" : " draft"}` }, pg.published ? "Published" : "Draft"));
    info.appendChild(meta);
    btn.appendChild(info);

    btn.addEventListener("click", () => {
      if (state.selectedPageSlug === pg.slug) return;
      if (!confirmDiscardIfDirty()) return;
      setDirty(false);
      state.selectedPageSlug = pg.slug;
      renderPagesTab();
    });
    listWrap.appendChild(btn);
  });

  const isNew = state.selectedPageSlug === "__new__";
  const currentPage = isNew
    ? { slug: "", title: "", body: "", published: true, cover_url: "", sort_order: state.pages.length + 1 }
    : state.pages.find((p) => p.slug === state.selectedPageSlug) || state.pages[0];

  if (currentPage) {
    renderPageForm(rightCol, currentPage, isNew);
  }

  layout.append(leftCol, rightCol);
  panel.appendChild(layout);
}

function renderPageForm(container, page, isNew) {
  container.textContent = "";
  const isBuiltin = !isNew && BUILTIN_PAGE_SLUGS.includes(page.slug);
  const existingNav = !isNew && !isBuiltin
    ? state.navItems.find((n) => n.kind === "custom" && n.url === `/p/${page.slug}`)
    : null;

  const draft = {
    ...page,
    previousSlug: isNew ? "" : page.slug,
    showInNav: Boolean(existingNav && existingNav.visible !== false),
    navLabel: (existingNav && existingNav.label) || page.title || ""
  };
  let slugEdited = !isNew;
  const removedStorage = [];

  container.appendChild(el("h2", { class: "panel-title" }, isNew ? "New Custom Page" : `Edit Page: ${page.title || page.slug}`));

  const row1 = el("div", { class: "grid-2" });
  const titleF = el("div", { class: "field" });
  titleF.appendChild(el("label", { for: "pg-title" }, "Title"));
  const titleInp = el("input", { class: "input", id: "pg-title", type: "text" });
  titleInp.value = draft.title;
  titleF.appendChild(titleInp);

  const slugF = el("div", { class: "field" });
  slugF.appendChild(el("label", { for: "pg-slug" }, isBuiltin ? "Slug (locked)" : "Slug (used at /p/<slug>)"));
  const slugInp = el("input", { class: "input", id: "pg-slug", type: "text", disabled: isBuiltin });
  slugInp.value = draft.slug;
  const slugHint = el("p", { class: "msg" });
  slugF.append(slugInp, slugHint);
  row1.append(titleF, slugF);
  container.appendChild(row1);

  titleInp.addEventListener("input", () => {
    setDirty(true);
    draft.title = titleInp.value;
    if (!isBuiltin && !slugEdited) {
      draft.slug = slugify(titleInp.value);
      slugInp.value = draft.slug;
    }
    if (!isBuiltin && !draft.navLabel) {
      navLabelInp.value = draft.title;
      draft.navLabel = draft.title;
    }
  });

  if (!isBuiltin) {
    slugInp.addEventListener("input", () => {
      setDirty(true);
      slugEdited = true;
      draft.slug = slugify(slugInp.value);
      const res = validateCustomPageSlug(draft.slug, state.pages, draft.previousSlug);
      slugHint.className = res.ok ? "msg muted" : "msg error";
      slugHint.textContent = res.ok ? `Route: /p/${res.slug}` : res.error;
    });
  }

  /* Optional Cover Upload */
  const coverBox = el("div", { class: "section-box" });
  coverBox.appendChild(el("div", { class: "section-label" }, "Optional Cover Image"));
  const coverRow = el("div", { class: "image-preview-row" });
  const coverImg = el("img", { class: "cover-preview", alt: "Page cover preview", hidden: !draft.cover_url });
  if (draft.cover_url) coverImg.src = draft.cover_url;
  const coverFile = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const coverBtn = el("button", { type: "button", class: "btn line sm-btn" }, draft.cover_url ? "Replace cover" : "Upload cover");
  const coverRmBtn = el("button", { type: "button", class: "btn danger sm-btn", hidden: !draft.cover_url }, "Remove");
  const coverMsg = el("p", { class: "msg muted", "aria-live": "polite" });

  coverBtn.addEventListener("click", () => coverFile.click());
  coverRmBtn.addEventListener("click", () => {
    if (draft.cover_url) removedStorage.push(draft.cover_url);
    draft.cover_url = "";
    coverImg.hidden = true;
    coverRmBtn.hidden = true;
    coverBtn.textContent = "Upload cover";
    setDirty(true);
  });
  coverFile.addEventListener("change", async () => {
    const file = coverFile.files && coverFile.files[0];
    coverFile.value = "";
    if (!file) return;
    coverBtn.disabled = true;
    try {
      const slugFolder = slugify(draft.slug || draft.title || "draft") || "draft";
      const { publicUrl } = await uploadSiteImage(file, {
        folder: `pages/${slugFolder}`,
        preservePng: file.type === "image/png",
        onProgress: (txt) => { coverMsg.textContent = txt; }
      });
      if (draft.cover_url) removedStorage.push(draft.cover_url);
      draft.cover_url = publicUrl;
      coverImg.src = publicUrl;
      coverImg.hidden = false;
      coverRmBtn.hidden = false;
      coverBtn.textContent = "Replace cover";
      coverMsg.className = "msg ok";
      coverMsg.textContent = "Cover uploaded (click Save page).";
      setDirty(true);
    } catch (err) {
      coverMsg.className = "msg error";
      coverMsg.textContent = friendlyError(err);
    } finally {
      coverBtn.disabled = false;
    }
  });

  coverRow.append(coverImg, coverBtn, coverRmBtn, coverFile);
  coverBox.append(coverRow, coverMsg);
  container.appendChild(coverBox);

  /* Body Editor */
  const editor = createRichTextEditor({
    idPrefix: "pg",
    labelText: "Body (Markdown subset, safe plain-text & rich preview)",
    initialValue: draft.body,
    getUploadFolder: () => `pages/${slugify(draft.slug || draft.title || "draft") || "draft"}`,
    onChange: (val) => { draft.body = val; setDirty(true); }
  });
  container.appendChild(editor.element);

  /* Switches */
  const visBox = el("div", { class: "section-box" });
  const pubLbl = el("label", { class: "switch-row" });
  const pubCb = el("input", { type: "checkbox", checked: draft.published });
  pubCb.addEventListener("change", () => { setDirty(true); draft.published = pubCb.checked; });
  pubLbl.append(pubCb, el("span", {}, "Published (visible to visitors)"));
  visBox.appendChild(pubLbl);

  const navLabelInp = el("input", { class: "input", type: "text", placeholder: "Nav label" });
  navLabelInp.value = draft.navLabel;
  if (!isBuiltin) {
    const navLbl = el("label", { class: "switch-row" });
    const navCb = el("input", { type: "checkbox", checked: draft.showInNav });
    const navLabelWrap = el("div", { class: "field", hidden: !draft.showInNav });
    navLabelWrap.append(el("label", {}, "Nav bar label"), navLabelInp);
    navCb.addEventListener("change", () => {
      setDirty(true);
      draft.showInNav = navCb.checked;
      navLabelWrap.hidden = !draft.showInNav;
    });
    navLabelInp.addEventListener("input", () => { setDirty(true); draft.navLabel = navLabelInp.value; });
    navLbl.append(navCb, el("span", {}, "Show in nav bar (adds /p/<slug> link)"));
    visBox.append(navLbl, navLabelWrap);
  }
  container.appendChild(visBox);

  /* Footer */
  const footer = el("div", { class: "footer-bar" });
  const status = el("p", { class: "msg", "aria-live": "polite", style: "margin:0;" });
  const btns = el("div", { class: "confirm-box" });

  if (!isNew && !isBuiltin) {
    const delBtn = el("button", { type: "button", class: "btn danger" }, "Delete");
    const confBtn = el("button", { type: "button", class: "btn danger", hidden: true }, "Confirm delete");
    const cancBtn = el("button", { type: "button", class: "btn line", hidden: true }, "Cancel");

    delBtn.addEventListener("click", () => { delBtn.hidden = true; confBtn.hidden = false; cancBtn.hidden = false; });
    cancBtn.addEventListener("click", () => { delBtn.hidden = false; confBtn.hidden = true; cancBtn.hidden = true; });
    confBtn.addEventListener("click", async () => {
      confBtn.disabled = true;
      status.className = "msg muted";
      status.textContent = "Deleting page...";
      try {
        await deletePage(page);
        state.pages = state.pages.filter((p) => p.slug !== page.slug);
        state.navItems = await getNav({ forceRefresh: true });
        state.selectedPageSlug = state.pages[0] ? state.pages[0].slug : "story";
        setDirty(false);
        renderPagesTab();
      } catch (err) {
        status.className = "msg error";
        status.textContent = friendlyError(err);
        confBtn.disabled = false;
      }
    });
    btns.append(delBtn, confBtn, cancBtn);
  }

  const saveBtn = el("button", { type: "button", class: "btn fill" }, "Save page");
  saveBtn.addEventListener("click", async () => {
    const cleanTitle = draft.title.trim();
    if (!cleanTitle) {
      status.className = "msg error";
      status.textContent = "Page title is required.";
      return;
    }
    const cleanSlug = isBuiltin ? page.slug : slugify(draft.slug || cleanTitle);
    if (!isBuiltin) {
      const slugCheck = validateCustomPageSlug(cleanSlug, state.pages, draft.previousSlug);
      if (!slugCheck.ok) {
        status.className = "msg error";
        status.textContent = slugCheck.error;
        return;
      }
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    status.className = "msg muted";
    status.textContent = "Saving page...";

    try {
      const saved = await savePage({
        slug: cleanSlug,
        previousSlug: draft.previousSlug,
        title: cleanTitle,
        body: editor.getValue(),
        published: draft.published,
        cover_url: draft.cover_url,
        sort_order: draft.sort_order
      });

      if (!isBuiltin) {
        await syncCustomPageNav(saved.slug, draft.showInNav, draft.navLabel || cleanTitle);
        state.navItems = await getNav({ forceRefresh: true });
      }

      for (const oldUrl of removedStorage) {
        if (oldUrl !== saved.cover_url) deleteSiteImageByUrl(oldUrl);
      }

      state.pages = await getPages({ includeDrafts: true, forceRefresh: true });
      state.selectedPageSlug = saved.slug;
      setDirty(false);
      renderPagesTab();
      const sNode = panels.pages.querySelector(".footer-bar .msg");
      if (sNode) {
        sNode.className = "msg ok";
        sNode.textContent = "Page saved.";
      }
    } catch (err) {
      status.className = "msg error";
      status.textContent = friendlyError(err);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save page";
    }
  });

  btns.appendChild(saveBtn);
  footer.append(status, btns);
  container.appendChild(footer);
}

/* ==================== TAB 6: JOURNAL POSTS ==================== */
function toDatetimeLocalValue(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function renderJournalTab() {
  const panel = panels.journal;
  panel.textContent = "";

  const head = el("div", { class: "panel-head" });
  head.appendChild(el("h1", { class: "panel-title" }, "Journal Posts"));
  const newBtn = el("button", { type: "button", class: "btn fill" }, "New post");
  newBtn.addEventListener("click", () => {
    if (!confirmDiscardIfDirty()) return;
    setDirty(false);
    state.selectedPostId = "__new__";
    renderJournalTab();
  });
  head.appendChild(newBtn);
  panel.appendChild(head);

  const layout = el("div", { class: "products-layout" });
  const leftCol = el("div");
  const rightCol = el("div");
  const listWrap = el("div", { class: "prod-list" });
  leftCol.appendChild(listWrap);

  if (!state.posts.length) {
    listWrap.appendChild(el("p", { class: "msg muted" }, "No journal posts yet. Click \"New post\" to write one."));
  } else {
    state.posts.forEach((post) => {
      const btn = el("button", {
        type: "button",
        class: `prod-item${state.selectedPostId === post.id ? " is-selected" : ""}`,
        style: "grid-template-columns: 1fr;"
      });
      const info = el("div");
      info.appendChild(el("div", { class: "prod-item-name" }, post.title));
      const meta = el("div", { class: "prod-item-meta" });
      meta.appendChild(el("span", { class: `chip${post.published ? "" : " draft"}` }, post.published ? "Published" : "Draft"));
      const dateStr = post.published_at ? new Date(post.published_at).toLocaleDateString() : "";
      if (dateStr) meta.appendChild(el("span", { class: "chip" }, dateStr));
      info.appendChild(meta);
      btn.appendChild(info);
      btn.addEventListener("click", () => {
        if (state.selectedPostId === post.id) return;
        if (!confirmDiscardIfDirty()) return;
        setDirty(false);
        state.selectedPostId = post.id;
        renderJournalTab();
      });
      listWrap.appendChild(btn);
    });
  }

  if (!state.selectedPostId && state.posts.length) {
    state.selectedPostId = state.posts[0].id;
  } else if (!state.selectedPostId) {
    state.selectedPostId = "__new__";
  }

  const isNew = state.selectedPostId === "__new__";
  const currentPost = isNew
    ? { id: null, title: "", slug: "", excerpt: "", body: "", cover_url: "", published: false, published_at: new Date().toISOString() }
    : state.posts.find((p) => p.id === state.selectedPostId) || state.posts[0];

  if (currentPost) {
    renderPostForm(rightCol, currentPost, isNew);
  }

  layout.append(leftCol, rightCol);
  panel.appendChild(layout);
}

function renderPostForm(container, post, isNew) {
  container.textContent = "";
  const draft = { ...post };
  let slugEdited = !isNew;
  const removedStorage = [];

  container.appendChild(el("h2", { class: "panel-title" }, isNew ? "New Journal Post" : `Edit Post: ${post.title}`));

  const row1 = el("div", { class: "grid-2" });
  const tF = el("div", { class: "field" });
  tF.appendChild(el("label", { for: "post-title" }, "Title"));
  const tInp = el("input", { class: "input", id: "post-title", type: "text" });
  tInp.value = draft.title;
  tF.appendChild(tInp);

  const sF = el("div", { class: "field" });
  sF.appendChild(el("label", { for: "post-slug" }, "Slug"));
  const sInp = el("input", { class: "input", id: "post-slug", type: "text" });
  sInp.value = draft.slug;
  sF.appendChild(sInp);
  row1.append(tF, sF);
  container.appendChild(row1);

  tInp.addEventListener("input", () => {
    setDirty(true);
    draft.title = tInp.value;
    if (!slugEdited) {
      draft.slug = slugify(tInp.value);
      sInp.value = draft.slug;
    }
  });
  sInp.addEventListener("input", () => {
    setDirty(true);
    slugEdited = true;
    draft.slug = slugify(sInp.value);
  });

  const exF = el("div", { class: "field" });
  exF.appendChild(el("label", { for: "post-excerpt" }, "Excerpt (short summary)"));
  const exInp = el("textarea", { class: "textarea", id: "post-excerpt", style: "min-height:80px;" });
  exInp.value = draft.excerpt;
  exInp.addEventListener("input", () => { setDirty(true); draft.excerpt = exInp.value; });
  exF.appendChild(exInp);
  container.appendChild(exF);

  /* Cover Image */
  const coverBox = el("div", { class: "section-box" });
  coverBox.appendChild(el("div", { class: "section-label" }, "Cover Image"));
  const coverRow = el("div", { class: "image-preview-row" });
  const coverImg = el("img", { class: "cover-preview", alt: "Post cover preview", hidden: !draft.cover_url });
  if (draft.cover_url) coverImg.src = draft.cover_url;
  const coverFile = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const coverBtn = el("button", { type: "button", class: "btn line sm-btn" }, draft.cover_url ? "Replace cover" : "Upload cover");
  const coverRmBtn = el("button", { type: "button", class: "btn danger sm-btn", hidden: !draft.cover_url }, "Remove");
  const coverMsg = el("p", { class: "msg muted", "aria-live": "polite" });

  coverBtn.addEventListener("click", () => coverFile.click());
  coverRmBtn.addEventListener("click", () => {
    if (draft.cover_url) removedStorage.push(draft.cover_url);
    draft.cover_url = "";
    coverImg.hidden = true;
    coverRmBtn.hidden = true;
    coverBtn.textContent = "Upload cover";
    setDirty(true);
  });
  coverFile.addEventListener("change", async () => {
    const file = coverFile.files && coverFile.files[0];
    coverFile.value = "";
    if (!file) return;
    coverBtn.disabled = true;
    try {
      const slugFolder = slugify(draft.slug || draft.title || "draft") || "draft";
      const { publicUrl } = await uploadSiteImage(file, {
        folder: `posts/${slugFolder}`,
        preservePng: file.type === "image/png",
        onProgress: (txt) => { coverMsg.textContent = txt; }
      });
      if (draft.cover_url) removedStorage.push(draft.cover_url);
      draft.cover_url = publicUrl;
      coverImg.src = publicUrl;
      coverImg.hidden = false;
      coverRmBtn.hidden = false;
      coverBtn.textContent = "Replace cover";
      coverMsg.className = "msg ok";
      coverMsg.textContent = "Cover uploaded (click Save post).";
      setDirty(true);
    } catch (err) {
      coverMsg.className = "msg error";
      coverMsg.textContent = friendlyError(err);
    } finally {
      coverBtn.disabled = false;
    }
  });

  coverRow.append(coverImg, coverBtn, coverRmBtn, coverFile);
  coverBox.append(coverRow, coverMsg);
  container.appendChild(coverBox);

  /* Body Editor */
  const editor = createRichTextEditor({
    idPrefix: "post",
    labelText: "Post body (Markdown subset + Preview)",
    initialValue: draft.body,
    getUploadFolder: () => `posts/${slugify(draft.slug || draft.title || "draft") || "draft"}`,
    onChange: (val) => { draft.body = val; setDirty(true); }
  });
  container.appendChild(editor.element);

  /* Publish Options */
  const pubBox = el("div", { class: "section-box" });
  const grid = el("div", { class: "grid-2" });
  const pubLbl = el("label", { class: "switch-row" });
  const pubCb = el("input", { type: "checkbox", checked: draft.published });
  pubCb.addEventListener("change", () => { setDirty(true); draft.published = pubCb.checked; });
  pubLbl.append(pubCb, el("span", {}, "Published"));

  const dateF = el("div", { class: "field", style: "margin-top:0;" });
  dateF.appendChild(el("label", { for: "post-date" }, "Publish date"));
  const dateInp = el("input", { class: "input", id: "post-date", type: "datetime-local" });
  dateInp.value = toDatetimeLocalValue(draft.published_at);
  dateInp.addEventListener("input", () => {
    setDirty(true);
    const parsed = new Date(dateInp.value);
    if (!Number.isNaN(parsed.getTime())) draft.published_at = parsed.toISOString();
  });
  dateF.appendChild(dateInp);
  grid.append(pubLbl, dateF);
  pubBox.appendChild(grid);
  container.appendChild(pubBox);

  const footer = el("div", { class: "footer-bar" });
  const status = el("p", { class: "msg", "aria-live": "polite", style: "margin:0;" });
  const btns = el("div", { class: "confirm-box" });

  if (!isNew) {
    const delBtn = el("button", { type: "button", class: "btn danger" }, "Delete");
    const confBtn = el("button", { type: "button", class: "btn danger", hidden: true }, "Confirm delete");
    const cancBtn = el("button", { type: "button", class: "btn line", hidden: true }, "Cancel");

    delBtn.addEventListener("click", () => { delBtn.hidden = true; confBtn.hidden = false; cancBtn.hidden = false; });
    cancBtn.addEventListener("click", () => { delBtn.hidden = false; confBtn.hidden = true; cancBtn.hidden = true; });
    confBtn.addEventListener("click", async () => {
      confBtn.disabled = true;
      status.className = "msg muted";
      status.textContent = "Deleting post...";
      try {
        await deletePost(post);
        state.posts = state.posts.filter((p) => p.id !== post.id);
        state.selectedPostId = state.posts[0] ? state.posts[0].id : "__new__";
        setDirty(false);
        renderJournalTab();
      } catch (err) {
        status.className = "msg error";
        status.textContent = friendlyError(err);
        confBtn.disabled = false;
      }
    });
    btns.append(delBtn, confBtn, cancBtn);
  }

  const saveBtn = el("button", { type: "button", class: "btn fill" }, "Save post");
  saveBtn.addEventListener("click", async () => {
    const cleanTitle = draft.title.trim();
    const cleanSlug = slugify(draft.slug || cleanTitle);
    if (!cleanTitle || !cleanSlug) {
      status.className = "msg error";
      status.textContent = "Post title and slug are required.";
      return;
    }
    const conflict = state.posts.find((p) => p.id !== draft.id && p.slug === cleanSlug);
    if (conflict) {
      status.className = "msg error";
      status.textContent = `Slug "${cleanSlug}" is already used by "${conflict.title}".`;
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    status.className = "msg muted";
    status.textContent = "Saving post...";

    try {
      const saved = await savePost({
        ...draft,
        title: cleanTitle,
        slug: cleanSlug,
        body: editor.getValue()
      });
      for (const oldUrl of removedStorage) {
        if (oldUrl !== saved.cover_url) deleteSiteImageByUrl(oldUrl);
      }
      state.posts = await getPosts({ includeDrafts: true, forceRefresh: true });
      state.selectedPostId = saved.id;
      setDirty(false);
      renderJournalTab();
      const sNode = panels.journal.querySelector(".footer-bar .msg");
      if (sNode) {
        sNode.className = "msg ok";
        sNode.textContent = "Post saved.";
      }
    } catch (err) {
      status.className = "msg error";
      status.textContent = friendlyError(err);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save post";
    }
  });

  btns.appendChild(saveBtn);
  footer.append(status, btns);
  container.appendChild(footer);
}

/* ==================== AUTH BOOTSTRAP ==================== */
async function loadAllAdminData() {
  const [products, categories, settings, navItems, countsMap, pages, posts] = await Promise.all([
    getProducts({ includeDrafts: true, forceRefresh: true }),
    getCategories({ forceRefresh: true }),
    getSettings({ forceRefresh: true }),
    getNav({ forceRefresh: true }),
    getClickCounts(),
    getPages({ includeDrafts: true, forceRefresh: true }),
    getPosts({ includeDrafts: true, forceRefresh: true })
  ]);

  state.products = products;
  state.categories = categories;
  state.settings = settings;
  state.navItems = navItems;
  state.countsMap = countsMap;
  state.pages = pages;
  state.posts = posts;
  if (!state.selectedProductId && products.length) {
    state.selectedProductId = products[0].id;
  }
  if (!state.selectedPageSlug && pages.length) {
    state.selectedPageSlug = pages[0].slug;
  }

  renderBrandLockup(adminLogo, settings, { sizePx: 38 });
  applyBrandHead(settings);
  renderActiveTab();
}

async function applySession(session) {
  if (session && session.user) {
    loginView.hidden = true;
    dashboardView.hidden = false;
    logoutBtn.hidden = false;
    loginPassword.value = "";
    await loadAllAdminData();
  } else {
    dashboardView.hidden = true;
    logoutBtn.hidden = true;
    loginView.hidden = false;
    setDirty(false);
  }
}

async function boot() {
  if (!isSupabaseConfigured()) {
    configBanner.hidden = false;
    loginView.hidden = false;
    loginSubmit.disabled = true;
    return;
  }

  getSettings().then((s) => {
    renderBrandLockup(adminLogo, s, { sizePx: 38 });
    applyBrandHead(s);
  }).catch(() => {});

  const supabase = await getSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  await applySession(sessionData ? sessionData.session : null);

  supabase.auth.onAuthStateChange((_event, session) => {
    applySession(session);
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.textContent = "";
    const email = loginEmail.value.trim();
    const password = loginPassword.value;
    if (!email || !password) {
      loginError.textContent = "Enter both email and password.";
      return;
    }
    loginSubmit.disabled = true;
    loginSubmit.textContent = "Signing in...";
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      loginPassword.value = "";
      if (error) loginError.textContent = friendlyAuthError(error);
    } catch (err) {
      loginPassword.value = "";
      loginError.textContent = friendlyAuthError(err);
    } finally {
      loginSubmit.disabled = false;
      loginSubmit.textContent = "Sign In";
    }
  });

  logoutBtn.addEventListener("click", async () => {
    if (!confirmDiscardIfDirty()) return;
    setDirty(false);
    await supabase.auth.signOut();
  });
}

boot();
