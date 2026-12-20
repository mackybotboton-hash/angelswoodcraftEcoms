// Seller Center Products List: search, status tabs, filter sheet, row menu, bulk select, FAB, thumbnail backfill.
import { saveProduct, deleteProduct, generateThumbFromUrl, saveSettings } from "../../data.js";
import { state, getProductClicks, updateDraftBadge, syncBrandChrome, navigate } from "../store.js";
import {
  el,
  svgIcon,
  openSheet,
  confirmSheet,
  showToast,
  friendlyError,
  fallbackThumbSvg,
  renderListSkeleton,
  summarizeProductLinks
} from "../ui.js";

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Draft" },
  { key: "hero", label: "In hero slider" },
  { key: "missing_links", label: "Missing links" }
];

export async function runThumbBackfill(onStatus) {
  let generated = 0;
  const errors = [];
  for (let i = 0; i < state.products.length; i++) {
    const p = state.products[i];
    const nextGalleryThumbs = Array.isArray(p.gallery)
      ? p.gallery.map((_, idx) => (Array.isArray(p.gallery_thumbs) ? p.gallery_thumbs[idx] || "" : ""))
      : [];
    let changed = false;
    let nextCutoutThumb = p.cutout_thumb_url || "";

    if (p.cutout_url && !nextCutoutThumb) {
      if (onStatus) onStatus(`(${i + 1}/${state.products.length}) ${p.name} cutout...`);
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
        errors.push(`${p.name}: ${friendlyError(err)}`);
      }
    }

    if (Array.isArray(p.gallery)) {
      for (let gIdx = 0; gIdx < p.gallery.length; gIdx++) {
        const gUrl = p.gallery[gIdx];
        if (gUrl && !nextGalleryThumbs[gIdx]) {
          if (onStatus) onStatus(`(${i + 1}/${state.products.length}) ${p.name} photo ${gIdx + 1}...`);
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
            errors.push(`${p.name} #${gIdx + 1}: ${friendlyError(err)}`);
          }
        }
      }
    }

    if (changed) {
      state.products[i] = await saveProduct({
        ...p,
        cutout_thumb_url: nextCutoutThumb,
        gallery_thumbs: nextGalleryThumbs
      });
    }
  }

  if (state.settings && state.settings.logo_url && !state.settings.logo_thumb_url) {
    if (onStatus) onStatus("Generating 192px logo thumbnail...");
    try {
      const res = await generateThumbFromUrl(state.settings.logo_url, {
        folder: "brand",
        thumbMaxSide: 192,
        thumbQuality: 0.85
      });
      state.settings = await saveSettings({ ...state.settings, logo_thumb_url: res.thumbUrl });
      syncBrandChrome();
      generated += 1;
    } catch (err) {
      errors.push(`Logo: ${friendlyError(err)}`);
    }
  }

  return { generated, errors };
}

export function renderProductsView(container) {
  let selectMode = false;
  const selectedIds = new Set();

  const sticky = el("div", { class: "products-sticky" });
  const headRow = el("div", { class: "screen-head", style: "margin-bottom:10px;" },
    el("h1", { class: "screen-title" }, "Products")
  );
  const headBtns = el("div", { class: "row-actions" });
  const selectToggle = el("button", { type: "button", class: "btn line compact" }, "Select");
  const filterBtn = el("button", { type: "button", class: "btn line compact" }, svgIcon("filter", 17), "Filter");
  headBtns.append(selectToggle, filterBtn);
  headRow.appendChild(headBtns);

  const searchWrap = el("div", { class: "search-input-wrap" });
  searchWrap.appendChild(svgIcon("search", 18));
  const searchInp = el("input", {
    type: "search",
    class: "input",
    placeholder: "Search by title or category...",
    "aria-label": "Search products"
  });
  searchInp.value = state.productFilters.q || "";
  searchWrap.appendChild(searchInp);

  const tabsRow = el("div", { class: "status-tabs", role: "group", "aria-label": "Product status filter" });
  sticky.append(headRow, el("div", { class: "search-row" }, searchWrap), tabsRow);

  const listWrap = el("div", { class: "product-list" });
  const bulkBar = el("div", { class: "bulk-bar", hidden: true });
  const fab = el("button", {
    type: "button",
    class: "fab",
    "aria-label": "Add product",
    onClick: () => navigate("#/products/new")
  }, svgIcon("plus", 26));

  container.append(sticky, listWrap, bulkBar, fab);

  const catNameById = () => new Map(state.categories.map((c) => [c.id, c.name]));

  function getStatusCounts() {
    return {
      all: state.products.length,
      published: state.products.filter((p) => p.published !== false).length,
      draft: state.products.filter((p) => p.published === false).length,
      hero: state.products.filter((p) => p.featured).length,
      missing_links: state.products.filter((p) => summarizeProductLinks(p).count < 3).length
    };
  }

  function filteredProducts() {
    const f = state.productFilters;
    const catMap = catNameById();
    const q = (f.q || "").trim().toLowerCase();

    const list = state.products.filter((p) => {
      if (f.status === "published" && p.published === false) return false;
      if (f.status === "draft" && p.published !== false) return false;
      if (f.status === "hero" && !p.featured) return false;
      if (f.status === "missing_links" && summarizeProductLinks(p).count >= 3) return false;
      if (f.categoryId && p.category_id !== f.categoryId) return false;
      if (q) {
        const catName = (catMap.get(p.category_id) || "").toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !catName.includes(q)) return false;
      }
      return true;
    });

    if (f.sort === "az") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (f.sort === "clicks") {
      list.sort((a, b) => getProductClicks(b.id).total - getProductClicks(a.id).total || a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")) || a.sort_order - b.sort_order);
    }
    return list;
  }

  function renderTabs() {
    tabsRow.textContent = "";
    const counts = getStatusCounts();
    for (const tab of STATUS_TABS) {
      const active = state.productFilters.status === tab.key;
      const btn = el("button", {
        type: "button",
        class: "status-tab",
        "aria-pressed": active ? "true" : "false",
        onClick: () => {
          state.productFilters.status = tab.key;
          renderTabs();
          renderList();
        }
      }, `${tab.label} (${counts[tab.key]})`);
      tabsRow.appendChild(btn);
    }
  }

  function renderBulkBar() {
    bulkBar.textContent = "";
    if (!selectMode || selectedIds.size === 0) {
      bulkBar.hidden = true;
      return;
    }
    bulkBar.hidden = false;
    bulkBar.append(
      el("span", { style: "font-weight:600;font-size:14px;margin-right:auto;" }, `${selectedIds.size} selected`),
      el("button", { type: "button", class: "btn line compact", onClick: () => bulkSetPublished(true) }, "Publish"),
      el("button", { type: "button", class: "btn line compact", onClick: () => bulkSetPublished(false) }, "Unpublish"),
      el("button", { type: "button", class: "btn danger compact", onClick: bulkDelete }, "Delete")
    );
  }

  async function togglePublishedOptimistic(product, nextPublished) {
    const prev = product.published !== false;
    const idx = state.products.findIndex((p) => p.id === product.id);
    if (idx < 0) return;
    state.products[idx] = { ...product, published: nextPublished };
    updateDraftBadge();
    renderTabs();
    renderList();

    try {
      const saved = await saveProduct({ ...product, published: nextPublished });
      state.products[idx] = saved;
      showToast(nextPublished ? `Published "${saved.name}"` : `Moved "${saved.name}" to Draft`, {
        type: "ok",
        actionLabel: "Undo",
        onAction: async () => {
          await togglePublishedOptimistic(saved, prev);
        }
      });
    } catch (err) {
      state.products[idx] = { ...product, published: prev };
      updateDraftBadge();
      renderTabs();
      renderList();
      showToast(friendlyError(err), { type: "error" });
    }
  }

  async function bulkSetPublished(nextPublished) {
    const ids = [...selectedIds];
    const snapshot = state.products.map((p) => ({ ...p }));
    state.products = state.products.map((p) => (ids.includes(p.id) ? { ...p, published: nextPublished } : p));
    selectMode = false;
    selectedIds.clear();
    selectToggle.textContent = "Select";
    updateDraftBadge();
    renderTabs();
    renderList();
    renderBulkBar();

    try {
      for (const id of ids) {
        const target = snapshot.find((p) => p.id === id);
        if (target) {
          const saved = await saveProduct({ ...target, published: nextPublished });
          const i = state.products.findIndex((p) => p.id === id);
          if (i >= 0) state.products[i] = saved;
        }
      }
      showToast(`${nextPublished ? "Published" : "Unpublished"} ${ids.length} product(s).`, { type: "ok" });
    } catch (err) {
      state.products = snapshot;
      updateDraftBadge();
      renderTabs();
      renderList();
      showToast(friendlyError(err), { type: "error" });
    }
  }

  async function bulkDelete() {
    const ids = [...selectedIds];
    const ok = await confirmSheet({
      title: `Delete ${ids.length} product(s)?`,
      message: "Their uploaded images will also be removed best effort. This cannot be undone.",
      confirmLabel: "Delete",
      danger: true
    });
    if (!ok) return;

    for (const id of ids) {
      const target = state.products.find((p) => p.id === id);
      if (!target) continue;
      try {
        await deleteProduct(target);
        state.products = state.products.filter((p) => p.id !== id);
      } catch (err) {
        showToast(friendlyError(err), { type: "error" });
      }
    }
    selectMode = false;
    selectedIds.clear();
    selectToggle.textContent = "Select";
    updateDraftBadge();
    renderTabs();
    renderList();
    renderBulkBar();
    showToast("Selected products deleted.", { type: "ok" });
  }

  async function duplicateProduct(product) {
    try {
      const copySlug = `${product.slug || product.id}-copy-${Date.now().toString(36).slice(-4)}`;
      const saved = await saveProduct({
        ...product,
        id: copySlug,
        slug: copySlug,
        name: `${product.name} (Copy)`,
        published: false,
        featured: false,
        slide: 0,
        hero_order: 0
      });
      state.products.unshift(saved);
      updateDraftBadge();
      renderTabs();
      renderList();
      showToast(`Duplicated "${product.name}" as Draft.`, { type: "ok" });
    } catch (err) {
      showToast(friendlyError(err), { type: "error" });
    }
  }

  function openRowMenu(product) {
    const isPub = product.published !== false;
    openSheet({
      title: product.name || "Untitled product",
      renderBody: (body, close) => {
        body.append(
          el("button", { type: "button", class: "sheet-action", onClick: () => { close(); navigate(`#/products/${encodeURIComponent(product.id)}`); } },
            svgIcon("file", 19), "Edit product"),
          el("button", { type: "button", class: "sheet-action", onClick: () => { close(); togglePublishedOptimistic(product, !isPub); } },
            svgIcon(isPub ? "lock" : "check", 19), isPub ? "Unpublish (move to Draft)" : "Publish"),
          el("button", { type: "button", class: "sheet-action", onClick: () => { close(); duplicateProduct(product); } },
            svgIcon("copy", 19), "Duplicate"),
          el("a", { href: `/product/${encodeURIComponent(product.slug || product.id)}`, target: "_blank", rel: "noopener noreferrer", class: "sheet-action", onClick: close },
            svgIcon("external", 19), "View on site"),
          el("button", {
            type: "button",
            class: "sheet-action danger",
            onClick: async () => {
              close();
              const ok = await confirmSheet({
                title: `Delete "${product.name}"?`,
                message: "This removes the product and its uploaded images.",
                confirmLabel: "Delete",
                danger: true
              });
              if (!ok) return;
              try {
                await deleteProduct(product);
                state.products = state.products.filter((p) => p.id !== product.id);
                updateDraftBadge();
                renderTabs();
                renderList();
                showToast("Product deleted.", { type: "ok" });
              } catch (err) {
                showToast(friendlyError(err), { type: "error" });
              }
            }
          }, svgIcon("trash", 19), "Delete")
        );
      }
    });
  }

  function openFilterSheet() {
    openSheet({
      title: "Filter & Tools",
      renderBody: (body, close) => {
        const catSel = el("select", { class: "select" },
          el("option", { value: "" }, "All categories")
        );
        for (const c of state.categories) {
          const opt = el("option", { value: c.id, selected: state.productFilters.categoryId === c.id }, c.name);
          catSel.appendChild(opt);
        }
        const sortSel = el("select", { class: "select" },
          el("option", { value: "newest", selected: state.productFilters.sort === "newest" }, "Newest updated"),
          el("option", { value: "az", selected: state.productFilters.sort === "az" }, "A–Z title"),
          el("option", { value: "clicks", selected: state.productFilters.sort === "clicks" }, "Most clicks")
        );
        const applyBtn = el("button", {
          type: "button",
          class: "btn fill full",
          onClick: () => {
            state.productFilters.categoryId = catSel.value;
            state.productFilters.sort = sortSel.value;
            close();
            renderList();
          }
        }, "Apply filters");
        const backfillMsg = el("p", { class: "msg muted", "aria-live": "polite", style: "margin:0;" });
        const backfillBtn = el("button", {
          type: "button",
          class: "btn line full",
          onClick: async () => {
            backfillBtn.disabled = true;
            backfillMsg.textContent = "Checking images...";
            const { generated, errors } = await runThumbBackfill((txt) => { backfillMsg.textContent = txt; });
            if (errors.length) {
              backfillMsg.className = "msg warn";
              backfillMsg.textContent = `Generated ${generated} thumb(s), ${errors.length} error(s): ${errors.join("; ")}`;
            } else {
              backfillMsg.className = "msg ok";
              backfillMsg.textContent = generated ? `Generated ${generated} thumbnail(s).` : "All images already have thumbnails.";
            }
            backfillBtn.disabled = false;
            renderList();
          }
        }, svgIcon("camera", 18), "Generate thumbnails for existing products");

        body.append(
          el("div", { class: "field" }, el("label", {}, "Category"), catSel),
          el("div", { class: "field" }, el("label", {}, "Sort by"), sortSel),
          applyBtn,
          el("hr", { style: "border:none;border-top:1px solid var(--ad-border);margin:6px 0;" }),
          backfillBtn,
          backfillMsg
        );
      }
    });
  }

  function renderList() {
    listWrap.textContent = "";
    if (state.loading && !state.products.length) {
      listWrap.appendChild(renderListSkeleton(5));
      return;
    }

    const catMap = catNameById();
    const items = filteredProducts();
    if (!items.length) {
      listWrap.appendChild(el("div", { class: "empty-card" },
        el("h2", {}, state.products.length ? "No matching products" : "No products yet"),
        el("p", { class: "msg muted" }, state.products.length ? "Try clearing your search or filters." : "Add your first hand-carved craft to start managing links."),
        el("button", {
          type: "button",
          class: "btn fill",
          style: "margin-top:12px;",
          onClick: () => {
            if (state.products.length) {
              state.productFilters = { status: "all", q: "", categoryId: "", sort: "newest" };
              searchInp.value = "";
              renderTabs();
              renderList();
            } else {
              navigate("#/products/new");
            }
          }
        }, state.products.length ? "Clear filters" : "Add product")
      ));
      return;
    }

    items.forEach((p, idx) => {
      const isPub = p.published !== false;
      const clicks = getProductClicks(p.id);
      const isSelected = selectedIds.has(p.id);
      const card = el("div", {
        class: `prod-card${selectMode ? " is-selecting" : ""}${isSelected ? " is-selected" : ""}`
      });

      let pressTimer = null;
      card.addEventListener("pointerdown", () => {
        if (selectMode) return;
        pressTimer = setTimeout(() => {
          selectMode = true;
          selectedIds.add(p.id);
          selectToggle.textContent = "Done";
          renderList();
          renderBulkBar();
        }, 500);
      });
      const clearPress = () => { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } };
      card.addEventListener("pointerup", clearPress);
      card.addEventListener("pointerleave", clearPress);
      card.addEventListener("pointercancel", clearPress);

      if (selectMode) {
        const cb = el("input", { type: "checkbox", class: "prod-check", checked: isSelected, "aria-label": `Select ${p.name}` });
        cb.addEventListener("change", () => {
          if (cb.checked) selectedIds.add(p.id);
          else selectedIds.delete(p.id);
          card.classList.toggle("is-selected", cb.checked);
          renderBulkBar();
        });
        card.appendChild(cb);
      }

      const thumb = el("img", {
        class: "prod-thumb",
        alt: p.name,
        src: p.cutout_thumb_url || p.cutout_url || fallbackThumbSvg(p.slide || idx + 1)
      });
      thumb.addEventListener("error", () => { thumb.src = fallbackThumbSvg(p.slide || idx + 1); }, { once: true });

      const meta = el("div", { class: "prod-meta" },
        el("span", { class: `status-chip ${isPub ? "published" : "draft"}` }, isPub ? "Published" : "Draft")
      );
      if (p.featured) meta.appendChild(el("span", { class: "status-chip hero" }, `Hero #${p.hero_order || p.slide || 1}`));
      if (p.category_id && catMap.has(p.category_id)) {
        meta.appendChild(el("span", { class: "prod-cat" }, catMap.get(p.category_id)));
      }

      const linkInfo = summarizeProductLinks(p);
      const chipsWrap = el("div", { class: "mp-chips", "aria-label": "Marketplace links status" });
      for (const item of linkInfo.items) {
        const countVal = clicks[item.key] || 0;
        const tip = item.state === "ok"
          ? `${item.label}: valid link (${countVal} clicks)`
          : item.state === "warn"
            ? `${item.label}: ${item.error || item.warning || "check link"} (${countVal} clicks)`
            : `${item.label}: empty (${countVal} clicks)`;
        chipsWrap.appendChild(
          el("span", { class: `mp-chip is-${item.state}`, title: tip, "aria-label": tip },
            el("span", { class: "mp-chip-letter" }, item.short),
            el("span", { class: "mp-chip-count" }, String(countVal))
          )
        );
      }

      const summaryCls = `prod-links-summary${linkInfo.count === 0 ? " is-none" : linkInfo.count === 3 ? " is-full" : ""}`;
      const linksRow = el("div", { class: "prod-links-row" },
        chipsWrap,
        el("span", { class: summaryCls }, linkInfo.summaryText)
      );

      const mainArea = el("a", {
        href: `#/products/${encodeURIComponent(p.id)}`,
        class: "prod-main",
        onClick: (e) => {
          if (!selectMode) return;
          e.preventDefault();
          if (selectedIds.has(p.id)) selectedIds.delete(p.id);
          else selectedIds.add(p.id);
          renderList();
          renderBulkBar();
        }
      },
      el("div", { class: "prod-title" }, p.name || "Untitled product"),
      meta,
      linksRow
      );

      card.append(thumb, mainArea);
      if (!selectMode) {
        const moreBtn = el("button", {
          type: "button",
          class: "icon-btn",
          "aria-label": `Actions for ${p.name}`,
          onClick: () => openRowMenu(p)
        }, svgIcon("more", 20));
        card.appendChild(moreBtn);
      }
      listWrap.appendChild(card);
    });
  }

  selectToggle.addEventListener("click", () => {
    selectMode = !selectMode;
    selectedIds.clear();
    selectToggle.textContent = selectMode ? "Done" : "Select";
    renderList();
    renderBulkBar();
  });
  filterBtn.addEventListener("click", openFilterSheet);
  searchInp.addEventListener("input", () => {
    state.productFilters.q = searchInp.value;
    renderList();
  });

  renderTabs();
  renderList();
  renderBulkBar();
}
