// Full-screen Seller Center Product Editor with Listing Quality, Photos Grid, Category Picker, Auto Hero Copy, and localStorage Draft Recovery.
import {
  HERO_THEMES,
  slugify,
  deriveHeroCopy,
  validateLink,
  saveProduct,
  deleteProduct,
  saveCategory,
  uploadImageWithThumb,
  deleteSiteImageByUrl
} from "../../data.js";
import {
  state,
  setDirty,
  getProductClicks,
  updateDraftBadge,
  setTopbar,
  setEditorBar,
  updateEditorBarStatus,
  navigate
} from "../store.js";
import {
  el,
  svgIcon,
  openSheet,
  confirmSheet,
  showToast,
  friendlyError,
  fallbackThumbSvg,
  summarizeProductLinks
} from "../ui.js";

const MARKETPLACES = [
  { key: "shopee", label: "Shopee", icon: "shopee" },
  { key: "tiktok", label: "TikTok Shop", icon: "tiktok" },
  { key: "lazada", label: "Lazada", icon: "lazada" }
];

function draftStorageKey(idOrNew) {
  return `aw_admin_prod_draft:${idOrNew || "new"}`;
}

function readLocalDraft(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalDraft(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {}
}

function clearLocalDraft(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function createBlankProduct() {
  const nextOrder = state.products.length + 1;
  return {
    id: "",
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
    published: false,
    sort_order: nextOrder,
    links: { shopee: "", tiktok: "", lazada: "" }
  };
}

export function renderProductEditorView(container, route) {
  const isNew = Boolean(route.isNew);
  const existing = isNew ? null : state.products.find((p) => p.id === route.id || p.slug === route.id);

  if (!isNew && !existing) {
    setTopbar({ visible: true, title: "Product not found", backHash: "#/products" });
    container.appendChild(el("div", { class: "empty-card" },
      el("h2", {}, "Craft not found"),
      el("p", { class: "msg muted" }, "It may have been deleted."),
      el("a", { href: "#/products", class: "btn fill", style: "margin-top:12px;" }, "Back to Products")
    ));
    return;
  }

  const base = existing ? existing : createBlankProduct();
  const storageKey = draftStorageKey(existing ? existing.id : "new");
  const removedStorageUrls = [];
  let slugEdited = !isNew;
  let uploadingMap = new Map();
  let autoSaveTimer = 0;

  const draft = {
    ...base,
    cutout_thumb_url: base.cutout_thumb_url || "",
    gallery: Array.isArray(base.gallery) ? [...base.gallery] : [],
    gallery_thumbs: Array.isArray(base.gallery)
      ? base.gallery.map((_, i) => (Array.isArray(base.gallery_thumbs) ? base.gallery_thumbs[i] || "" : ""))
      : [],
    links: { ...(base.links || { shopee: "", tiktok: "", lazada: "" }) }
  };

  function markDirty() {
    setDirty(true);
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      if (state.dirty) writeLocalDraft(storageKey, draft);
    }, 3000);
    renderQualityCard();
  }

  const refreshTopbar = () => {
    setTopbar({
      visible: true,
      title: isNew ? "Add product" : "Edit product",
      statusText: draft.published ? "Published" : "Draft",
      statusKind: draft.published ? "published" : "draft",
      backHash: "#/products"
    });
  };
  refreshTopbar();

  /* Restore unsaved local draft banner */
  const restoreBannerSlot = el("div");
  container.appendChild(restoreBannerSlot);

  const savedDraft = readLocalDraft(storageKey);
  if (savedDraft && savedDraft.data) {
    const banner = el("div", { class: "restore-banner" },
      el("span", { style: "font-size:14px;font-weight:550;" }, "Restore unsaved changes?"),
      el("div", { class: "row-actions" },
        el("button", {
          type: "button",
          class: "btn fill compact",
          onClick: () => {
            Object.assign(draft, savedDraft.data, {
              gallery: Array.isArray(savedDraft.data.gallery) ? [...savedDraft.data.gallery] : [],
              gallery_thumbs: Array.isArray(savedDraft.data.gallery_thumbs) ? [...savedDraft.data.gallery_thumbs] : [],
              links: { ...(savedDraft.data.links || {}) }
            });
            banner.remove();
            setDirty(true);
            syncAllInputs();
            renderPhotosGrid();
            renderQualityCard();
            refreshTopbar();
            showToast("Draft restored.", { type: "ok" });
          }
        }, "Restore"),
        el("button", {
          type: "button",
          class: "btn line compact",
          onClick: () => {
            clearLocalDraft(storageKey);
            banner.remove();
          }
        }, "Discard")
      )
    );
    restoreBannerSlot.appendChild(banner);
  }

  /* Listing Quality Card */
  const qualityCard = el("section", { class: "card", "aria-label": "Listing quality" });
  container.appendChild(qualityCard);

  function computeQuality() {
    const hasImg = Boolean(draft.cutout_url && draft.cutout_url.trim());
    const hasTitle = Boolean(draft.name && draft.name.trim());
    const hasDesc40 = Boolean(draft.description && draft.description.trim().length >= 40);
    const hasCat = Boolean(draft.category_id);
    const hasMpLink = Boolean(draft.links.shopee || draft.links.tiktok || draft.links.lazada);
    const hasGallery = draft.gallery.length > 0;
    const items = [
      { key: "image", label: "Main image", required: true, done: hasImg, target: "sec-photos" },
      { key: "title", label: "Title", required: true, done: hasTitle, target: "sec-basic" },
      { key: "desc", label: "Description (40+ chars)", required: false, done: hasDesc40, target: "sec-basic" },
      { key: "cat", label: "Category", required: false, done: hasCat, target: "sec-basic" },
      { key: "link", label: "Marketplace link", required: false, done: hasMpLink, target: "sec-links" },
      { key: "gallery", label: "Gallery photos", required: false, done: hasGallery, target: "sec-photos" }
    ];
    const doneCount = items.filter((i) => i.done).length;
    const pct = Math.round((doneCount / items.length) * 100);
    return { items, doneCount, pct, hasImg, hasTitle };
  }

  function renderQualityCard() {
    qualityCard.textContent = "";
    const { items, doneCount, pct } = computeQuality();
    qualityCard.append(
      el("div", { class: "quality-top" },
        el("h2", { class: "card-title" }, "Listing quality"),
        el("span", { class: "quality-score" }, `${doneCount}/${items.length} (${pct}%)`)
      ),
      el("div", { class: "quality-bar" },
        el("div", { class: "quality-bar-fill", style: `width:${pct}%;` })
      )
    );
    const list = el("div", { class: "quality-list" });
    for (const item of items) {
      const btn = el("button", {
        type: "button",
        class: `quality-item${item.done ? " is-done" : (item.required ? " is-req-missing" : "")}`,
        onClick: () => {
          const target = document.getElementById(item.target);
          if (target && typeof target.scrollIntoView === "function") {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      },
      svgIcon(item.done ? "check" : "alert", 16),
      el("span", {}, item.required && !item.done ? `${item.label} *` : item.label)
      );
      list.appendChild(btn);
    }
    qualityCard.appendChild(list);
  }

  /* A) Photos Card */
  const photosCard = el("section", { class: "card", id: "sec-photos" },
    el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Photos"))
  );
  const photoGrid = el("div", { class: "photo-grid" });
  const coverFileInp = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const galleryFileInp = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", multiple: true, hidden: true });
  const replaceGalleryInp = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  let replaceGalleryIdx = -1;

  photosCard.append(
    photoGrid,
    el("p", { class: "hint" }, "Transparent PNG works best for the hero. Thumbnails (640px WebP) are generated automatically."),
    coverFileInp,
    galleryFileInp,
    replaceGalleryInp
  );
  container.appendChild(photosCard);

  async function uploadCover(file) {
    uploadingMap.set("cover", "Resizing...");
    renderPhotosGrid();
    try {
      const folderId = draft.id || draft.slug || "draft";
      const { publicUrl, thumbUrl } = await uploadImageWithThumb(file, {
        folder: `products/${folderId}`,
        preservePng: true,
        maxSide: 1600,
        thumbMaxSide: 640,
        thumbQuality: 0.8,
        onProgress: (txt) => {
          uploadingMap.set("cover", txt);
          renderPhotosGrid();
        }
      });
      if (draft.cutout_url) removedStorageUrls.push(draft.cutout_url);
      if (draft.cutout_thumb_url) removedStorageUrls.push(draft.cutout_thumb_url);
      draft.cutout_url = publicUrl;
      draft.cutout_thumb_url = thumbUrl;
      markDirty();
      showToast("Cover photo uploaded.", { type: "ok" });
    } catch (err) {
      showToast(friendlyError(err), { type: "error" });
    } finally {
      uploadingMap.delete("cover");
      renderPhotosGrid();
    }
  }

  coverFileInp.addEventListener("change", () => {
    const f = coverFileInp.files && coverFileInp.files[0];
    coverFileInp.value = "";
    if (f) uploadCover(f);
  });

  galleryFileInp.addEventListener("change", async () => {
    const files = Array.from(galleryFileInp.files || []);
    galleryFileInp.value = "";
    if (!files.length) return;
    if (!draft.cutout_url) {
      await uploadCover(files.shift());
    }
    for (const file of files) {
      const tempKey = `g-${Date.now()}-${Math.random()}`;
      uploadingMap.set(tempKey, "Uploading...");
      renderPhotosGrid();
      try {
        const folderId = draft.id || draft.slug || "draft";
        const { publicUrl, thumbUrl } = await uploadImageWithThumb(file, {
          folder: `products/${folderId}`,
          preservePng: false,
          maxSide: 1600,
          thumbMaxSide: 640,
          thumbQuality: 0.8
        });
        draft.gallery.push(publicUrl);
        draft.gallery_thumbs.push(thumbUrl);
        markDirty();
      } catch (err) {
        showToast(friendlyError(err), { type: "error" });
      } finally {
        uploadingMap.delete(tempKey);
        renderPhotosGrid();
      }
    }
  });

  replaceGalleryInp.addEventListener("change", async () => {
    const file = replaceGalleryInp.files && replaceGalleryInp.files[0];
    replaceGalleryInp.value = "";
    const idx = replaceGalleryIdx;
    replaceGalleryIdx = -1;
    if (!file || idx < 0 || idx >= draft.gallery.length) return;
    uploadingMap.set(`rep-${idx}`, "Replacing...");
    renderPhotosGrid();
    try {
      const folderId = draft.id || draft.slug || "draft";
      const { publicUrl, thumbUrl } = await uploadImageWithThumb(file, {
        folder: `products/${folderId}`,
        preservePng: false,
        maxSide: 1600,
        thumbMaxSide: 640,
        thumbQuality: 0.8
      });
      removedStorageUrls.push(draft.gallery[idx]);
      if (draft.gallery_thumbs[idx]) removedStorageUrls.push(draft.gallery_thumbs[idx]);
      draft.gallery[idx] = publicUrl;
      draft.gallery_thumbs[idx] = thumbUrl;
      markDirty();
    } catch (err) {
      showToast(friendlyError(err), { type: "error" });
    } finally {
      uploadingMap.delete(`rep-${idx}`);
      renderPhotosGrid();
    }
  });

  function openPhotoMenu(kind, idx) {
    openSheet({
      title: kind === "cover" ? "Cover Photo" : `Gallery Photo ${idx + 1}`,
      renderBody: (body, close) => {
        body.appendChild(el("button", {
          type: "button",
          class: "sheet-action",
          onClick: () => {
            close();
            if (kind === "cover") coverFileInp.click();
            else {
              replaceGalleryIdx = idx;
              replaceGalleryInp.click();
            }
          }
        }, svgIcon("upload", 19), "Replace photo"));

        if (kind === "gallery") {
          if (idx > 0) {
            body.appendChild(el("button", {
              type: "button",
              class: "sheet-action",
              onClick: () => {
                close();
                [draft.gallery[idx - 1], draft.gallery[idx]] = [draft.gallery[idx], draft.gallery[idx - 1]];
                [draft.gallery_thumbs[idx - 1], draft.gallery_thumbs[idx]] = [draft.gallery_thumbs[idx] || "", draft.gallery_thumbs[idx - 1] || ""];
                markDirty();
                renderPhotosGrid();
              }
            }, svgIcon("left", 19), "Move left"));
          }
          if (idx < draft.gallery.length - 1) {
            body.appendChild(el("button", {
              type: "button",
              class: "sheet-action",
              onClick: () => {
                close();
                [draft.gallery[idx], draft.gallery[idx + 1]] = [draft.gallery[idx + 1], draft.gallery[idx]];
                [draft.gallery_thumbs[idx], draft.gallery_thumbs[idx + 1]] = [draft.gallery_thumbs[idx + 1] || "", draft.gallery_thumbs[idx] || ""];
                markDirty();
                renderPhotosGrid();
              }
            }, svgIcon("right", 19), "Move right"));
          }
        }

        body.appendChild(el("button", {
          type: "button",
          class: "sheet-action danger",
          onClick: () => {
            close();
            if (kind === "cover") {
              if (draft.cutout_url) removedStorageUrls.push(draft.cutout_url);
              if (draft.cutout_thumb_url) removedStorageUrls.push(draft.cutout_thumb_url);
              draft.cutout_url = "";
              draft.cutout_thumb_url = "";
            } else {
              removedStorageUrls.push(draft.gallery[idx]);
              if (draft.gallery_thumbs[idx]) removedStorageUrls.push(draft.gallery_thumbs[idx]);
              draft.gallery.splice(idx, 1);
              draft.gallery_thumbs.splice(idx, 1);
            }
            markDirty();
            renderPhotosGrid();
          }
        }, svgIcon("trash", 19), "Remove photo"));
      }
    });
  }

  function renderPhotosGrid() {
    photoGrid.textContent = "";

    // Cover tile
    if (draft.cutout_url) {
      const img = el("img", { src: draft.cutout_thumb_url || draft.cutout_url, alt: draft.name || "Cover photo" });
      img.addEventListener("error", () => { img.src = fallbackThumbSvg(draft.slide || 1); }, { once: true });
      const tile = el("button", {
        type: "button",
        class: "photo-tile",
        "aria-label": "Edit cover photo",
        onClick: () => openPhotoMenu("cover", 0)
      }, img, el("span", { class: "cover-badge" }, "Cover"));
      if (uploadingMap.has("cover")) {
        tile.appendChild(el("span", { class: "tile-progress" }, uploadingMap.get("cover")));
      }
      photoGrid.appendChild(tile);
    } else if (uploadingMap.has("cover")) {
      photoGrid.appendChild(el("div", { class: "photo-tile" }, el("span", { class: "tile-progress" }, uploadingMap.get("cover"))));
    }

    // Gallery tiles
    draft.gallery.forEach((url, idx) => {
      const img = el("img", { src: draft.gallery_thumbs[idx] || url, alt: `Gallery photo ${idx + 1}` });
      const tile = el("button", {
        type: "button",
        class: "photo-tile",
        "aria-label": `Edit gallery photo ${idx + 1}`,
        onClick: () => openPhotoMenu("gallery", idx)
      }, img);
      if (uploadingMap.has(`rep-${idx}`)) {
        tile.appendChild(el("span", { class: "tile-progress" }, uploadingMap.get(`rep-${idx}`)));
      }
      photoGrid.appendChild(tile);
    });

    // Pending gallery uploads
    for (const [k, label] of uploadingMap.entries()) {
      if (k.startsWith("g-")) {
        photoGrid.appendChild(el("div", { class: "photo-tile" }, el("span", { class: "tile-progress" }, label)));
      }
    }

    // Add tile
    photoGrid.appendChild(el("button", {
      type: "button",
      class: "photo-tile photo-tile-add",
      onClick: () => {
        if (!draft.cutout_url) coverFileInp.click();
        else galleryFileInp.click();
      }
    }, svgIcon("plus", 22), el("span", {}, draft.cutout_url ? "Add photo" : "Add cover")));
  }

  /* B) Basic Info Card */
  const basicCard = el("section", { class: "card", id: "sec-basic" },
    el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Basic info"))
  );

  const nameCount = el("span", { class: "char-count" });
  const nameInp = el("input", { class: "input", id: "pe-name", type: "text", placeholder: "e.g. Heirloom Serving Tray" });
  const slugInp = el("input", { class: "input", id: "pe-slug", type: "text", placeholder: "e.g. heirloom-serving-tray" });

  const catBtnLabel = el("span");
  const catBtn = el("button", {
    type: "button",
    class: "input",
    id: "pe-category",
    style: "display:flex;align-items:center;justify-content:space-between;cursor:pointer;text-align:left;",
    onClick: openCategoryPicker
  }, catBtnLabel, svgIcon("chevron", 18));

  const descCount = el("span", { class: "char-count" });
  const descInp = el("textarea", { class: "textarea", id: "pe-desc", placeholder: "Describe the wood grain, dimensions, and care..." });
  const altInp = el("input", { class: "input", id: "pe-alt", type: "text", placeholder: "Short description for accessibility" });

  function updateCatLabel() {
    const found = state.categories.find((c) => c.id === draft.category_id);
    catBtnLabel.textContent = found ? found.name : "Choose a category";
    catBtnLabel.style.color = found ? "var(--ad-ink)" : "var(--ad-dim)";
  }

  function openCategoryPicker() {
    openSheet({
      title: "Select category",
      renderBody: (body, close) => {
        const sInp = el("input", { class: "input", type: "search", placeholder: "Search categories..." });
        const listEl = el("div", { style: "display:flex;flex-direction:column;gap:8px;" });

        const renderCats = () => {
          listEl.textContent = "";
          const q = sInp.value.trim().toLowerCase();
          listEl.appendChild(el("button", {
            type: "button",
            class: "sheet-action",
            onClick: () => {
              draft.category_id = "";
              updateCatLabel();
              markDirty();
              close();
            }
          }, "— Uncategorized —"));

          state.categories
            .filter((c) => !q || c.name.toLowerCase().includes(q))
            .forEach((c) => {
              listEl.appendChild(el("button", {
                type: "button",
                class: "sheet-action",
                onClick: () => {
                  draft.category_id = c.id;
                  updateCatLabel();
                  markDirty();
                  close();
                }
              }, draft.category_id === c.id ? svgIcon("check", 18) : null, c.name));
            });
        };

        sInp.addEventListener("input", renderCats);
        const newCatInp = el("input", { class: "input", type: "text", placeholder: "New category name..." });
        const newCatBtn = el("button", {
          type: "button",
          class: "btn fill compact",
          onClick: async () => {
            const name = newCatInp.value.trim();
            if (!name) return;
            newCatBtn.disabled = true;
            try {
              const saved = await saveCategory({ name, slug: slugify(name), sort_order: state.categories.length + 1 });
              state.categories.push(saved);
              draft.category_id = saved.id;
              updateCatLabel();
              markDirty();
              close();
              showToast(`Added "${saved.name}".`, { type: "ok" });
            } catch (err) {
              showToast(friendlyError(err), { type: "error" });
            } finally {
              newCatBtn.disabled = false;
            }
          }
        }, "Add new category");

        renderCats();
        body.append(sInp, listEl, el("hr", { style: "border:none;border-top:1px solid var(--ad-border);" }), newCatInp, newCatBtn);
      }
    });
  }

  nameInp.addEventListener("input", () => {
    draft.name = nameInp.value;
    nameCount.textContent = `${draft.name.length} chars`;
    if (!slugEdited) {
      draft.slug = slugify(draft.name);
      slugInp.value = draft.slug;
    }
    markDirty();
    updateHeroAutoPreviews();
  });
  slugInp.addEventListener("input", () => {
    slugEdited = true;
    draft.slug = slugify(slugInp.value);
    markDirty();
  });
  descInp.addEventListener("input", () => {
    draft.description = descInp.value;
    descCount.textContent = `${draft.description.length} chars`;
    markDirty();
    updateHeroAutoPreviews();
  });
  altInp.addEventListener("input", () => {
    draft.alt_text = altInp.value;
    markDirty();
  });

  basicCard.append(
    el("div", { class: "field" }, el("div", { class: "field-label-row" }, el("label", { for: "pe-name" }, "Title *"), nameCount), nameInp),
    el("div", { class: "field" }, el("label", { for: "pe-slug" }, "Slug (URL)"), slugInp),
    el("div", { class: "field" }, el("label", { for: "pe-category" }, "Category"), catBtn),
    el("div", { class: "field" }, el("div", { class: "field-label-row" }, el("label", { for: "pe-desc" }, "Description"), descCount), descInp),
    el("div", { class: "field" }, el("label", { for: "pe-alt" }, "Alt text"), altInp)
  );
  container.appendChild(basicCard);

  /* C) Where to buy Card */
  let persistedProduct = !isNew && Boolean(existing);
  const savedLinks = {
    shopee: ((existing && existing.links && existing.links.shopee) || "").trim(),
    tiktok: ((existing && existing.links && existing.links.tiktok) || "").trim(),
    lazada: ((existing && existing.links && existing.links.lazada) || "").trim()
  };

  const linksSummaryEl = el("span", { class: "links-summary-pill" }, "Links: 0/3 set");
  const linksCard = el("section", { class: "card", id: "sec-links" },
    el("div", { class: "card-head" },
      el("h2", { class: "card-title" }, "Where to buy"),
      linksSummaryEl
    )
  );
  const clicks = existing ? getProductClicks(existing.id) : { shopee: 0, tiktok: 0, lazada: 0 };
  const linkInputs = {};
  const linkValidators = {};
  const linkBadges = {};

  function updateLinksStatusUI() {
    const info = summarizeProductLinks({
      links: {
        shopee: linkInputs.shopee ? linkInputs.shopee.value : draft.links.shopee,
        tiktok: linkInputs.tiktok ? linkInputs.tiktok.value : draft.links.tiktok,
        lazada: linkInputs.lazada ? linkInputs.lazada.value : draft.links.lazada
      }
    });
    linksSummaryEl.textContent = `Links: ${info.count}/${info.total} set`;
    linksSummaryEl.className = `links-summary-pill${info.count === 0 ? " is-none" : info.count === info.total ? " is-full" : ""}`;

    for (const mp of MARKETPLACES) {
      const badge = linkBadges[mp.key];
      const inp = linkInputs[mp.key];
      if (!badge || !inp) continue;
      const cur = inp.value.trim();
      if (!cur) {
        badge.className = "link-state-badge is-empty";
        badge.textContent = "Not set";
      } else if (persistedProduct && cur === savedLinks[mp.key]) {
        badge.className = "link-state-badge is-saved";
        badge.textContent = "Saved";
      } else {
        badge.className = "link-state-badge is-unsaved";
        badge.textContent = "Not saved yet";
      }
    }
  }

  for (const mp of MARKETPLACES) {
    const inp = el("input", {
      class: "input",
      id: `pe-link-${mp.key}`,
      type: "url",
      inputmode: "url",
      placeholder: "https://... (leave empty to hide)"
    });
    const statusMsg = el("p", { class: "msg", style: "margin-top:6px;" });
    const stateBadge = el("span", { class: "link-state-badge is-empty" }, "Not set");

    const runCheck = () => {
      const res = validateLink(inp.value);
      if (!res.ok) {
        statusMsg.className = "msg error";
        statusMsg.textContent = res.error;
      } else if (res.warning) {
        statusMsg.className = "msg warn";
        statusMsg.textContent = res.warning;
      } else if (res.url) {
        statusMsg.className = "msg ok";
        statusMsg.textContent = "Valid link";
      } else {
        statusMsg.className = "msg muted";
        statusMsg.textContent = "Hidden on site until set";
      }
      return res;
    };

    const pasteBtn = el("button", {
      type: "button",
      class: "btn line compact",
      onClick: async () => {
        try {
          const text = await navigator.clipboard.readText();
          if (text) {
            inp.value = text.trim();
            draft.links[mp.key] = inp.value;
            runCheck();
            updateLinksStatusUI();
            markDirty();
          }
        } catch {
          inp.focus();
          showToast("Clipboard unavailable — paste directly into the field.", { type: "info" });
        }
      }
    }, svgIcon("paste", 16), "Paste");

    const testBtn = el("button", {
      type: "button",
      class: "btn line compact",
      onClick: () => {
        const res = runCheck();
        if (res.ok && res.url) window.open(res.url, "_blank", "noopener,noreferrer");
      }
    }, svgIcon("external", 16), "Test link");

    inp.addEventListener("input", () => {
      draft.links[mp.key] = inp.value;
      runCheck();
      updateLinksStatusUI();
      markDirty();
    });

    linkInputs[mp.key] = inp;
    linkValidators[mp.key] = runCheck;
    linkBadges[mp.key] = stateBadge;

    linksCard.appendChild(el("div", { class: "mp-editor-row" },
      el("div", { class: "mp-editor-head" },
        el("div", { class: "mp-editor-head-left" },
          el("span", { class: "mp-editor-name" }, svgIcon(mp.icon, 18), mp.label),
          stateBadge
        ),
        el("span", { class: "mp-click-note" }, `${clicks[mp.key] || 0} click(s)`)
      ),
      inp,
      el("div", { class: "mp-editor-controls" }, pasteBtn, testBtn),
      statusMsg
    ));
  }
  container.appendChild(linksCard);

  /* D) Display & Hero Settings Card */
  const displayCard = el("section", { class: "card", id: "sec-display" },
    el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Display & Hero"))
  );

  const pubCb = el("input", { type: "checkbox", id: "pe-published", checked: draft.published !== false });
  const featCb = el("input", { type: "checkbox", id: "pe-featured", checked: Boolean(draft.featured) });
  const heroWrap = el("div", { hidden: !draft.featured, style: "margin-top:12px;" });
  const orderInp = el("input", { class: "input", type: "number", id: "pe-hero-order", min: "0", step: "1" });
  const themeSel = el("select", { class: "select", id: "pe-theme" });
  for (const tKey of Object.keys(HERO_THEMES)) {
    themeSel.appendChild(el("option", { value: tKey, selected: draft.theme === tKey }, tKey.charAt(0).toUpperCase() + tKey.slice(1)));
  }

  const autoPillCb = el("input", { type: "checkbox", checked: !draft.hero_pill });
  const pillInp = el("input", { class: "input", type: "text", placeholder: "e.g. HAND-CARVED" });
  const autoHeadCb = el("input", { type: "checkbox", checked: !draft.hero_headline });
  const headInp = el("input", { class: "input", type: "text", placeholder: "Line 1 / Line 2" });
  const autoBodyCb = el("input", { type: "checkbox", checked: !draft.hero_body });
  const bodyInp = el("textarea", { class: "textarea", style: "min-height:76px;", placeholder: "Line 1\nLine 2" });
  const autoPreview = el("p", { class: "hint" });

  function updateHeroAutoPreviews() {
    pillInp.hidden = autoPillCb.checked;
    headInp.hidden = autoHeadCb.checked;
    bodyInp.hidden = autoBodyCb.checked;
    const derived = deriveHeroCopy({
      ...draft,
      hero_pill: autoPillCb.checked ? "" : draft.hero_pill,
      hero_headline: autoHeadCb.checked ? "" : draft.hero_headline,
      hero_body: autoBodyCb.checked ? "" : draft.hero_body
    });
    autoPreview.textContent = `Preview: [${derived.pill}] ${derived.headline.join(" / ")} — ${derived.body.join(" ")}`;
  }

  pubCb.addEventListener("change", () => { draft.published = pubCb.checked; markDirty(); refreshTopbar(); renderActionBar(); });
  featCb.addEventListener("change", () => { draft.featured = featCb.checked; heroWrap.hidden = !draft.featured; markDirty(); });
  orderInp.addEventListener("input", () => { draft.hero_order = Number(orderInp.value) || 0; markDirty(); });
  themeSel.addEventListener("change", () => { draft.theme = themeSel.value; markDirty(); });
  autoPillCb.addEventListener("change", () => { if (autoPillCb.checked) draft.hero_pill = ""; markDirty(); updateHeroAutoPreviews(); });
  autoHeadCb.addEventListener("change", () => { if (autoHeadCb.checked) draft.hero_headline = ""; markDirty(); updateHeroAutoPreviews(); });
  autoBodyCb.addEventListener("change", () => { if (autoBodyCb.checked) draft.hero_body = ""; markDirty(); updateHeroAutoPreviews(); });
  pillInp.addEventListener("input", () => { draft.hero_pill = pillInp.value; markDirty(); updateHeroAutoPreviews(); });
  headInp.addEventListener("input", () => { draft.hero_headline = headInp.value; markDirty(); updateHeroAutoPreviews(); });
  bodyInp.addEventListener("input", () => { draft.hero_body = bodyInp.value; markDirty(); updateHeroAutoPreviews(); });

  heroWrap.append(
    el("div", { class: "grid-2" },
      el("div", { class: "field", style: "margin-top:0;" }, el("label", { for: "pe-hero-order" }, "Hero order"), orderInp),
      el("div", { class: "field", style: "margin-top:0;" }, el("label", { for: "pe-theme" }, "Stage theme"), themeSel)
    ),
    el("div", { class: "field" }, el("label", { class: "switch-row" }, el("span", {}, "Auto hero pill"), autoPillCb), pillInp),
    el("div", { class: "field" }, el("label", { class: "switch-row" }, el("span", {}, "Auto hero headline (Line 1 / Line 2)"), autoHeadCb), headInp),
    el("div", { class: "field" }, el("label", { class: "switch-row" }, el("span", {}, "Auto hero body (2 lines)"), autoBodyCb), bodyInp),
    autoPreview
  );

  displayCard.append(
    el("label", { class: "switch-row" }, el("span", {}, "Published (visible to visitors)"), pubCb),
    el("label", { class: "switch-row" }, el("span", {}, "Show in hero slider"), featCb),
    heroWrap
  );
  container.appendChild(displayCard);

  /* E) Danger Zone */
  if (!isNew && existing) {
    const dangerCard = el("section", { class: "card danger-zone" },
      el("div", { class: "card-head" }, el("h2", { class: "card-title", style: "color:var(--ad-err);" }, "Danger zone")),
      el("button", {
        type: "button",
        class: "btn danger full",
        onClick: async () => {
          const ok = await confirmSheet({
            title: `Delete "${existing.name}"?`,
            message: "This removes the product and its uploaded files.",
            confirmLabel: "Delete product",
            danger: true
          });
          if (!ok) return;
          try {
            await deleteProduct(existing);
            state.products = state.products.filter((p) => p.id !== existing.id);
            clearLocalDraft(storageKey);
            setDirty(false);
            updateDraftBadge();
            showToast("Product deleted.", { type: "ok" });
            navigate("#/products", { replace: true });
          } catch (err) {
            showToast(friendlyError(err), { type: "error" });
          }
        }
      }, svgIcon("trash", 18), "Delete product")
    );
    container.appendChild(dangerCard);
  }

  function syncAllInputs() {
    nameInp.value = draft.name || "";
    nameCount.textContent = `${nameInp.value.length} chars`;
    slugInp.value = draft.slug || "";
    descInp.value = draft.description || "";
    descCount.textContent = `${descInp.value.length} chars`;
    altInp.value = draft.alt_text || "";
    updateCatLabel();
    for (const mp of MARKETPLACES) {
      linkInputs[mp.key].value = draft.links[mp.key] || "";
      linkValidators[mp.key]();
    }
    updateLinksStatusUI();
    pubCb.checked = draft.published !== false;
    featCb.checked = Boolean(draft.featured);
    heroWrap.hidden = !draft.featured;
    orderInp.value = String(draft.hero_order || 0);
    themeSel.value = HERO_THEMES[draft.theme] ? draft.theme : "walnut";
    autoPillCb.checked = !draft.hero_pill;
    autoHeadCb.checked = !draft.hero_headline;
    autoBodyCb.checked = !draft.hero_body;
    pillInp.value = draft.hero_pill || "";
    headInp.value = draft.hero_headline || "";
    bodyInp.value = draft.hero_body || "";
    updateHeroAutoPreviews();
  }

  async function submitProduct(targetPublished) {
    const cleanName = draft.name.trim();
    const cleanSlug = slugify(draft.slug || cleanName);
    if (!cleanName) {
      updateEditorBarStatus("Title is required.", "error");
      document.getElementById("sec-basic")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (targetPublished && (!draft.cutout_url || !draft.cutout_url.trim())) {
      updateEditorBarStatus("Add a main cover image before publishing.", "error");
      document.getElementById("sec-photos")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (!cleanSlug) {
      updateEditorBarStatus("A valid slug is required.", "error");
      return;
    }
    const slugConflict = state.products.find((p) => p.id !== draft.id && p.slug === cleanSlug);
    if (slugConflict) {
      updateEditorBarStatus(`Slug "${cleanSlug}" is already used by "${slugConflict.name}".`, "error");
      return;
    }

    let linkErr = false;
    for (const mp of MARKETPLACES) {
      const res = linkValidators[mp.key]();
      if (!res.ok) linkErr = true;
      else draft.links[mp.key] = res.url;
    }
    if (linkErr) {
      updateEditorBarStatus("Fix invalid marketplace link(s) before saving.", "error");
      return;
    }

    const saveButtons = [...document.querySelectorAll("#editor-bar button")];
    saveButtons.forEach((b) => { b.disabled = true; });
    updateEditorBarStatus("Saving...", "muted");

    try {
      const saved = await saveProduct({
        ...draft,
        id: draft.id || cleanSlug,
        name: cleanName,
        slug: cleanSlug,
        published: targetPublished,
        hero_pill: autoPillCb.checked ? "" : draft.hero_pill,
        hero_headline: autoHeadCb.checked ? "" : draft.hero_headline,
        hero_body: autoBodyCb.checked ? "" : draft.hero_body
      });

      for (const oldUrl of removedStorageUrls) {
        if (oldUrl !== saved.cutout_url && oldUrl !== saved.cutout_thumb_url && !saved.gallery.includes(oldUrl) && !(saved.gallery_thumbs || []).includes(oldUrl)) {
          deleteSiteImageByUrl(oldUrl);
        }
      }
      removedStorageUrls.length = 0;

      const idx = state.products.findIndex((p) => p.id === saved.id);
      if (idx >= 0) state.products[idx] = saved;
      else state.products.unshift(saved);

      Object.assign(draft, saved);
      persistedProduct = true;
      savedLinks.shopee = ((saved.links && saved.links.shopee) || "").trim();
      savedLinks.tiktok = ((saved.links && saved.links.tiktok) || "").trim();
      savedLinks.lazada = ((saved.links && saved.links.lazada) || "").trim();
      updateLinksStatusUI();
      clearLocalDraft(storageKey);
      clearLocalDraft(draftStorageKey(saved.id));
      setDirty(false);
      updateDraftBadge();
      refreshTopbar();
      renderActionBar();
      updateEditorBarStatus(targetPublished ? "Published!" : "Draft saved.", "ok");
      showToast(targetPublished ? "Product published." : "Draft saved.", { type: "ok" });
      if (isNew) {
        navigate(`#/products/${encodeURIComponent(saved.id)}`, { replace: true });
      }
    } catch (err) {
      updateEditorBarStatus(friendlyError(err), "error");
      showToast("Save failed — form kept so you can retry.", { type: "error" });
    } finally {
      saveButtons.forEach((b) => { b.disabled = false; });
    }
  }

  function renderActionBar() {
    const isPub = !isNew && draft.published !== false;
    if (isPub) {
      setEditorBar({
        visible: true,
        buttons: [
          el("button", { type: "button", class: "btn line full", onClick: () => submitProduct(false) }, "Unpublish"),
          el("button", { type: "button", class: "btn fill full", onClick: () => submitProduct(true) }, "Save changes")
        ]
      });
    } else {
      setEditorBar({
        visible: true,
        buttons: [
          el("button", { type: "button", class: "btn line full", onClick: () => submitProduct(false) }, "Save draft"),
          el("button", { type: "button", class: "btn fill full", onClick: () => submitProduct(true) }, "Publish")
        ]
      });
    }
  }

  syncAllInputs();
  renderPhotosGrid();
  renderQualityCard();
  renderActionBar();
}
