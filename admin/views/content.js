// Content Hub + Categories, Nav Bar, Pages, and Journal views.
import {
  BUILTIN_PAGE_SLUGS,
  slugify,
  validateNavUrl,
  validateCustomPageSlug,
  saveCategory,
  reorderCategories,
  deleteCategory,
  saveNavItems,
  deleteNavItem,
  getNav,
  getPages,
  savePage,
  deletePage,
  syncCustomPageNav,
  savePost,
  deletePost,
  uploadSiteImage,
  deleteSiteImageByUrl
} from "../../data.js";
import { state, setDirty, setTopbar, setEditorBar, updateEditorBarStatus, navigate } from "../store.js";
import {
  el,
  svgIcon,
  openSheet,
  confirmSheet,
  showToast,
  friendlyError,
  toDatetimeLocalValue,
  createRichTextEditor
} from "../ui.js";

const BUILTIN_KINDS = ["home", "shop", "story", "contact", "journal"];

/* ==================== #/content HUB ==================== */
export function renderContentHub(container) {
  container.appendChild(el("div", { class: "screen-head" }, el("h1", { class: "screen-title" }, "Content")));

  const menu = el("div", { class: "menu-list" });
  const rows = [
    { href: "#/content/categories", icon: "folder", title: "Categories", sub: `${state.categories.length} categories` },
    { href: "#/content/nav", icon: "nav", title: "Navigation bar", sub: `${state.navItems.filter((n) => n.visible !== false).length} visible link(s)` },
    { href: "#/content/pages", icon: "file", title: "Pages", sub: `${state.pages.length} page(s) · Story, Visit Us, custom` },
    { href: "#/content/journal", icon: "book", title: "Journal", sub: `${state.posts.length} post(s)` }
  ];
  for (const r of rows) {
    menu.appendChild(el("a", { href: r.href, class: "menu-row" },
      el("span", { class: "menu-row-icon" }, svgIcon(r.icon, 20)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, r.title),
        el("div", { class: "menu-row-sub" }, r.sub)
      ),
      svgIcon("chevron", 18)
    ));
  }
  container.appendChild(menu);
}

/* ==================== #/content/categories ==================== */
export function renderCategoriesView(container) {
  const addBtn = el("button", {
    type: "button",
    class: "btn fill compact",
    onClick: () => openAddCategorySheet()
  }, svgIcon("plus", 16), "Add");

  setTopbar({ visible: true, title: "Categories", backHash: "#/content", actionNode: addBtn });

  const listWrap = el("div", { class: "menu-list" });
  container.appendChild(listWrap);

  function openAddCategorySheet() {
    openSheet({
      title: "Add category",
      renderBody: (body, close) => {
        const inp = el("input", { class: "input", type: "text", placeholder: "e.g. Dining Sets" });
        const saveBtn = el("button", {
          type: "button",
          class: "btn fill full",
          onClick: async () => {
            const name = inp.value.trim();
            if (!name) return;
            saveBtn.disabled = true;
            try {
              const saved = await saveCategory({ name, slug: slugify(name), sort_order: state.categories.length + 1 });
              state.categories.push(saved);
              close();
              renderRows();
              showToast(`Added "${saved.name}".`, { type: "ok" });
            } catch (err) {
              showToast(friendlyError(err), { type: "error" });
            } finally {
              saveBtn.disabled = false;
            }
          }
        }, "Add category");
        body.append(el("div", { class: "field" }, el("label", {}, "Category name"), inp), saveBtn);
        inp.focus();
      }
    });
  }

  function openRenameSheet(cat, idx) {
    openSheet({
      title: "Rename category",
      renderBody: (body, close) => {
        const inp = el("input", { class: "input", type: "text" });
        inp.value = cat.name;
        const saveBtn = el("button", {
          type: "button",
          class: "btn fill full",
          onClick: async () => {
            const name = inp.value.trim();
            if (!name) return;
            saveBtn.disabled = true;
            try {
              const saved = await saveCategory({ ...cat, name, slug: slugify(name) });
              state.categories[idx] = saved;
              close();
              renderRows();
              showToast("Category renamed.", { type: "ok" });
            } catch (err) {
              showToast(friendlyError(err), { type: "error" });
            } finally {
              saveBtn.disabled = false;
            }
          }
        }, "Save name");
        body.append(el("div", { class: "field" }, el("label", {}, "Name"), inp), saveBtn);
        inp.focus();
      }
    });
  }

  function renderRows() {
    listWrap.textContent = "";
    if (!state.categories.length) {
      listWrap.appendChild(el("div", { class: "empty-card", style: "border:none;" },
        el("h2", {}, "No categories"),
        el("p", { class: "msg muted" }, "Tap Add to create your first category.")
      ));
      return;
    }
    state.categories.forEach((cat, idx) => {
      const move = async (delta) => {
        const copy = [...state.categories];
        [copy[idx], copy[idx + delta]] = [copy[idx + delta], copy[idx]];
        try {
          await reorderCategories(copy);
          state.categories = copy.map((c, i) => ({ ...c, sort_order: i + 1 }));
          renderRows();
        } catch (err) {
          showToast(friendlyError(err), { type: "error" });
        }
      };

      const row = el("div", { class: "menu-row", style: "cursor:default;" },
        el("div", { class: "menu-row-text", style: "cursor:pointer;", onClick: () => openRenameSheet(cat, idx) },
          el("div", { class: "menu-row-title" }, cat.name),
          el("div", { class: "menu-row-sub" }, cat.slug)
        ),
        el("div", { class: "row-actions" },
          el("button", { type: "button", class: "icon-btn", disabled: idx === 0, "aria-label": `Move ${cat.name} up`, onClick: () => move(-1) }, svgIcon("up", 18)),
          el("button", { type: "button", class: "icon-btn", disabled: idx === state.categories.length - 1, "aria-label": `Move ${cat.name} down`, onClick: () => move(1) }, svgIcon("down", 18)),
          el("button", {
            type: "button",
            class: "icon-btn",
            "aria-label": `Delete ${cat.name}`,
            style: "color:var(--ad-err);",
            onClick: async () => {
              const ok = await confirmSheet({
                title: `Delete "${cat.name}"?`,
                message: "Products in this category will remain published as Uncategorized.",
                confirmLabel: "Delete",
                danger: true
              });
              if (!ok) return;
              try {
                await deleteCategory(cat.id);
                state.categories = state.categories.filter((c) => c.id !== cat.id);
                state.products = state.products.map((p) => (p.category_id === cat.id ? { ...p, category_id: null } : p));
                renderRows();
                showToast("Category deleted.", { type: "ok" });
              } catch (err) {
                showToast(friendlyError(err), { type: "error" });
              }
            }
          }, svgIcon("trash", 18))
        )
      );
      listWrap.appendChild(row);
    });
  }

  renderRows();
}

/* ==================== #/content/nav ==================== */
export function renderNavView(container) {
  const draft = state.navItems.map((n) => ({ ...n }));

  const addCustomBtn = el("button", {
    type: "button",
    class: "btn line compact",
    onClick: () => {
      openSheet({
        title: "Add custom link",
        renderBody: (body, close) => {
          const lInp = el("input", { class: "input", type: "text", placeholder: "e.g. FAQ" });
          const uInp = el("input", { class: "input", type: "text", placeholder: "https://... or /p/faq" });
          const err = el("p", { class: "msg error" });
          const addBtn = el("button", {
            type: "button",
            class: "btn fill full",
            onClick: () => {
              err.textContent = "";
              const label = lInp.value.trim();
              const check = validateNavUrl(uInp.value);
              if (!label) { err.textContent = "Label is required."; return; }
              if (!check.ok) { err.textContent = check.error; return; }
              draft.push({ id: `nav-tmp-${Date.now()}`, label, kind: "custom", url: check.url, position: draft.length + 1, visible: true });
              setDirty(true);
              renderPreview();
              renderRows();
              close();
            }
          }, "Add link");
          body.append(
            el("div", { class: "field" }, el("label", {}, "Label"), lInp),
            el("div", { class: "field" }, el("label", {}, "URL (https:// or /path)"), uInp),
            err,
            addBtn
          );
          lInp.focus();
        }
      });
    }
  }, svgIcon("plus", 16), "Link");

  setTopbar({ visible: true, title: "Navigation Bar", backHash: "#/content", actionNode: addCustomBtn });

  const preview = el("div", { class: "nav-preview", "aria-label": "Navigation preview" });
  const listWrap = el("div");
  container.append(preview, listWrap);

  function renderPreview() {
    preview.textContent = "";
    const shown = draft.filter((n) => n.visible !== false && n.label.trim());
    if (!shown.length) {
      preview.appendChild(el("span", { class: "msg muted", style: "margin:0;" }, "No visible links."));
      return;
    }
    shown.forEach((n) => preview.appendChild(el("span", {}, n.label.trim())));
  }

  function renderRows() {
    listWrap.textContent = "";
    draft.forEach((item, idx) => {
      const card = el("div", { class: "card" });
      const labelInp = el("input", { class: "input", type: "text", "aria-label": `Label for ${item.kind}` });
      labelInp.value = item.label;
      labelInp.addEventListener("input", () => { item.label = labelInp.value; setDirty(true); renderPreview(); });

      const visCb = el("input", { type: "checkbox", checked: item.visible !== false });
      visCb.addEventListener("change", () => { item.visible = visCb.checked; setDirty(true); renderPreview(); });

      const head = el("div", { class: "card-head" },
        el("span", { class: "status-chip hero" }, BUILTIN_KINDS.includes(item.kind) ? item.kind : "custom"),
        el("div", { class: "row-actions" },
          el("button", { type: "button", class: "icon-btn", disabled: idx === 0, "aria-label": "Move up", onClick: () => { [draft[idx - 1], draft[idx]] = [draft[idx], draft[idx - 1]]; setDirty(true); renderRows(); renderPreview(); } }, svgIcon("up", 18)),
          el("button", { type: "button", class: "icon-btn", disabled: idx === draft.length - 1, "aria-label": "Move down", onClick: () => { [draft[idx], draft[idx + 1]] = [draft[idx + 1], draft[idx]]; setDirty(true); renderRows(); renderPreview(); } }, svgIcon("down", 18))
        )
      );

      card.append(head, labelInp);
      if (item.kind === "custom") {
        const urlInp = el("input", { class: "input", type: "text", placeholder: "https://... or /path", style: "margin-top:8px;" });
        urlInp.value = item.url || "";
        urlInp.addEventListener("input", () => { item.url = urlInp.value; setDirty(true); });
        card.appendChild(urlInp);
      }

      const foot = el("div", { class: "row-actions", style: "justify-content:space-between;margin-top:8px;" },
        el("label", { class: "switch-row", style: "flex:1;" }, el("span", {}, "Visible"), visCb)
      );
      if (item.kind === "custom") {
        foot.appendChild(el("button", {
          type: "button",
          class: "btn danger compact",
          onClick: async () => {
            try {
              await deleteNavItem(item);
              draft.splice(idx, 1);
              state.navItems = draft.map((n) => ({ ...n }));
              renderRows();
              renderPreview();
              showToast("Custom link deleted.", { type: "ok" });
            } catch (err) {
              showToast(friendlyError(err), { type: "error" });
            }
          }
        }, svgIcon("trash", 16), "Delete"));
      }
      card.appendChild(foot);
      listWrap.appendChild(card);
    });
  }

  const saveBtn = el("button", {
    type: "button",
    class: "btn fill full",
    onClick: async () => {
      saveBtn.disabled = true;
      updateEditorBarStatus("Saving navigation...", "muted");
      try {
        state.navItems = await saveNavItems(draft);
        setDirty(false);
        updateEditorBarStatus("Navigation saved.", "ok");
        showToast("Navigation updated.", { type: "ok" });
      } catch (err) {
        updateEditorBarStatus(friendlyError(err), "error");
      } finally {
        saveBtn.disabled = false;
      }
    }
  }, "Save navigation");

  renderPreview();
  renderRows();
  setEditorBar({ visible: true, buttons: [saveBtn] });
}

/* ==================== #/content/pages & EDITOR ==================== */
export function renderPagesListView(container) {
  const newBtn = el("button", { type: "button", class: "btn fill compact", onClick: () => navigate("#/content/pages/new") }, svgIcon("plus", 16), "Add");
  setTopbar({ visible: true, title: "Pages", backHash: "#/content", actionNode: newBtn });

  const list = el("div", { class: "menu-list" });
  state.pages.forEach((p) => {
    const isBuiltin = BUILTIN_PAGE_SLUGS.includes(p.slug);
    list.appendChild(el("a", { href: `#/content/pages/${encodeURIComponent(p.slug)}`, class: "menu-row" },
      el("span", { class: "menu-row-icon" }, svgIcon(isBuiltin ? "lock" : "file", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, p.title || p.slug),
        el("div", { class: "menu-row-sub" }, isBuiltin ? `/${p.slug} · Built-in` : `/p/${p.slug}`)
      ),
      el("span", { class: `status-chip ${p.published !== false ? "published" : "draft"}` }, p.published !== false ? "Published" : "Draft"),
      svgIcon("chevron", 18)
    ));
  });
  container.appendChild(list);
}

export function renderPageEditorView(container, route) {
  const isNew = Boolean(route.isNew);
  const existing = isNew ? null : state.pages.find((p) => p.slug === route.slug);
  const isBuiltin = !isNew && existing && BUILTIN_PAGE_SLUGS.includes(existing.slug);
  const matchingNav = (!isNew && existing && !isBuiltin)
    ? state.navItems.find((n) => n.kind === "custom" && n.url === `/p/${existing.slug}`)
    : null;

  const draft = {
    slug: existing ? existing.slug : "",
    previousSlug: existing ? existing.slug : "",
    title: existing ? existing.title : "",
    body: existing ? existing.body : "",
    cover_url: existing ? existing.cover_url : "",
    published: existing ? existing.published !== false : true,
    sort_order: existing ? existing.sort_order : state.pages.length + 1,
    showInNav: Boolean(matchingNav),
    navLabel: matchingNav ? matchingNav.label : (existing ? existing.title : "")
  };
  const removedStorage = [];
  let slugEdited = !isNew;

  setTopbar({
    visible: true,
    title: isNew ? "New page" : (draft.title || draft.slug),
    statusText: draft.published ? "Published" : "Draft",
    statusKind: draft.published ? "published" : "draft",
    backHash: "#/content/pages"
  });

  const infoCard = el("div", { class: "card" });
  const titleInp = el("input", { class: "input", type: "text", id: "pg-title", placeholder: "Page title" });
  titleInp.value = draft.title;
  const slugInp = el("input", { class: "input", type: "text", id: "pg-slug", disabled: isBuiltin });
  slugInp.value = draft.slug;
  const slugHint = el("p", { class: "hint" }, isBuiltin ? `Built-in slug (/${draft.slug})` : `Route: /p/${draft.slug || "..."}`);

  titleInp.addEventListener("input", () => {
    draft.title = titleInp.value;
    setDirty(true);
    if (!isBuiltin && !slugEdited) {
      draft.slug = slugify(draft.title);
      slugInp.value = draft.slug;
      slugHint.textContent = `Route: /p/${draft.slug || "..."}`;
    }
  });
  if (!isBuiltin) {
    slugInp.addEventListener("input", () => {
      slugEdited = true;
      draft.slug = slugify(slugInp.value);
      setDirty(true);
      const res = validateCustomPageSlug(draft.slug, state.pages, draft.previousSlug);
      slugHint.className = res.ok ? "hint" : "msg error";
      slugHint.textContent = res.ok ? `Route: /p/${res.slug}` : res.error;
    });
  }
  infoCard.append(
    el("div", { class: "field" }, el("label", { for: "pg-title" }, "Title"), titleInp),
    el("div", { class: "field" }, el("label", { for: "pg-slug" }, "Slug"), slugInp, slugHint)
  );
  container.appendChild(infoCard);

  /* Cover */
  const coverCard = el("div", { class: "card" }, el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Cover image")));
  const coverImg = el("img", { class: "cover-thumb", alt: "Page cover", hidden: !draft.cover_url });
  if (draft.cover_url) coverImg.src = draft.cover_url;
  const coverFile = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const coverBtn = el("button", { type: "button", class: "btn line compact" }, draft.cover_url ? "Replace" : "Upload");
  const coverRm = el("button", { type: "button", class: "btn danger compact", hidden: !draft.cover_url }, "Remove");
  const coverMsg = el("p", { class: "msg muted" });

  coverBtn.addEventListener("click", () => coverFile.click());
  coverRm.addEventListener("click", () => {
    if (draft.cover_url) removedStorage.push(draft.cover_url);
    draft.cover_url = "";
    coverImg.hidden = true;
    coverRm.hidden = true;
    coverBtn.textContent = "Upload";
    setDirty(true);
  });
  coverFile.addEventListener("change", async () => {
    const f = coverFile.files && coverFile.files[0];
    coverFile.value = "";
    if (!f) return;
    coverBtn.disabled = true;
    try {
      const { publicUrl } = await uploadSiteImage(f, {
        folder: `pages/${slugify(draft.slug || draft.title || "draft")}`,
        preservePng: f.type === "image/png",
        onProgress: (txt) => { coverMsg.textContent = txt; }
      });
      if (draft.cover_url) removedStorage.push(draft.cover_url);
      draft.cover_url = publicUrl;
      coverImg.src = publicUrl;
      coverImg.hidden = false;
      coverRm.hidden = false;
      coverBtn.textContent = "Replace";
      coverMsg.className = "msg ok";
      coverMsg.textContent = "Cover uploaded.";
      setDirty(true);
    } catch (err) {
      coverMsg.className = "msg error";
      coverMsg.textContent = friendlyError(err);
    } finally {
      coverBtn.disabled = false;
    }
  });
  coverCard.append(el("div", { class: "row-actions" }, coverImg, coverBtn, coverRm, coverFile), coverMsg);
  container.appendChild(coverCard);

  /* Body */
  const bodyCard = el("div", { class: "card" });
  const editor = createRichTextEditor({
    idPrefix: "pg",
    labelText: "Page content (Markdown subset)",
    initialValue: draft.body,
    getUploadFolder: () => `pages/${slugify(draft.slug || draft.title || "draft")}`,
    onChange: (val) => { draft.body = val; setDirty(true); }
  });
  bodyCard.appendChild(editor.element);
  container.appendChild(bodyCard);

  /* Visibility & Nav */
  const visCard = el("div", { class: "card" });
  const pubCb = el("input", { type: "checkbox", checked: draft.published });
  pubCb.addEventListener("change", () => { draft.published = pubCb.checked; setDirty(true); });
  visCard.appendChild(el("label", { class: "switch-row" }, el("span", {}, "Published"), pubCb));

  const navLabelInp = el("input", { class: "input", type: "text", placeholder: "Nav bar label" });
  navLabelInp.value = draft.navLabel;
  if (!isBuiltin) {
    const navWrap = el("div", { class: "field", hidden: !draft.showInNav }, el("label", {}, "Nav bar label"), navLabelInp);
    const navCb = el("input", { type: "checkbox", checked: draft.showInNav });
    navCb.addEventListener("change", () => { draft.showInNav = navCb.checked; navWrap.hidden = !draft.showInNav; setDirty(true); });
    navLabelInp.addEventListener("input", () => { draft.navLabel = navLabelInp.value; setDirty(true); });
    visCard.append(el("label", { class: "switch-row" }, el("span", {}, "Show in nav bar"), navCb), navWrap);
  }
  container.appendChild(visCard);

  if (!isNew && !isBuiltin && existing) {
    container.appendChild(el("div", { class: "card danger-zone" },
      el("button", {
        type: "button",
        class: "btn danger full",
        onClick: async () => {
          const ok = await confirmSheet({ title: `Delete "${existing.title}"?`, message: "Custom page and nav link will be removed.", confirmLabel: "Delete page", danger: true });
          if (!ok) return;
          try {
            await deletePage(existing);
            state.pages = state.pages.filter((p) => p.slug !== existing.slug);
            state.navItems = await getNav({ forceRefresh: true });
            setDirty(false);
            showToast("Page deleted.", { type: "ok" });
            navigate("#/content/pages", { replace: true });
          } catch (err) {
            showToast(friendlyError(err), { type: "error" });
          }
        }
      }, svgIcon("trash", 18), "Delete page")
    ));
  }

  const submitPage = async (targetPublished) => {
    const cleanTitle = draft.title.trim();
    if (!cleanTitle) { updateEditorBarStatus("Title is required.", "error"); return; }
    const cleanSlug = isBuiltin ? existing.slug : slugify(draft.slug || cleanTitle);
    if (!isBuiltin) {
      const check = validateCustomPageSlug(cleanSlug, state.pages, draft.previousSlug);
      if (!check.ok) { updateEditorBarStatus(check.error, "error"); return; }
    }
    updateEditorBarStatus("Saving...", "muted");
    try {
      const saved = await savePage({
        slug: cleanSlug,
        previousSlug: draft.previousSlug,
        title: cleanTitle,
        body: editor.getValue(),
        published: targetPublished,
        cover_url: draft.cover_url,
        sort_order: draft.sort_order
      });
      if (!isBuiltin) {
        await syncCustomPageNav(saved.slug, draft.showInNav, draft.navLabel || cleanTitle);
        state.navItems = await getNav({ forceRefresh: true });
      }
      for (const u of removedStorage) {
        if (u !== saved.cover_url) deleteSiteImageByUrl(u);
      }
      state.pages = await getPages({ includeDrafts: true, forceRefresh: true });
      setDirty(false);
      updateEditorBarStatus("Saved.", "ok");
      showToast("Page saved.", { type: "ok" });
      if (isNew) navigate(`#/content/pages/${encodeURIComponent(saved.slug)}`, { replace: true });
    } catch (err) {
      updateEditorBarStatus(friendlyError(err), "error");
    }
  };

  setEditorBar({
    visible: true,
    buttons: [
      el("button", { type: "button", class: "btn line full", onClick: () => submitPage(false) }, "Save draft"),
      el("button", { type: "button", class: "btn fill full", onClick: () => submitPage(true) }, "Publish")
    ]
  });
}

/* ==================== #/content/journal & EDITOR ==================== */
export function renderJournalListView(container) {
  const newBtn = el("button", { type: "button", class: "btn fill compact", onClick: () => navigate("#/content/journal/new") }, svgIcon("plus", 16), "New");
  setTopbar({ visible: true, title: "Journal", backHash: "#/content", actionNode: newBtn });

  if (!state.posts.length) {
    container.appendChild(el("div", { class: "empty-card" },
      el("h2", {}, "No journal posts yet"),
      el("p", { class: "msg muted" }, "Share workshop stories and ironwood care tips."),
      el("a", { href: "#/content/journal/new", class: "btn fill", style: "margin-top:12px;" }, "New post")
    ));
    return;
  }

  const list = el("div", { class: "menu-list" });
  state.posts.forEach((post) => {
    const dateStr = post.published_at ? new Date(post.published_at).toLocaleDateString() : "";
    list.appendChild(el("a", { href: `#/content/journal/${encodeURIComponent(post.id)}`, class: "menu-row" },
      post.cover_url ? el("img", { class: "menu-row-thumb", src: post.cover_url, alt: post.title }) : el("span", { class: "menu-row-icon" }, svgIcon("book", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, post.title),
        el("div", { class: "menu-row-sub" }, dateStr || post.slug)
      ),
      el("span", { class: `status-chip ${post.published ? "published" : "draft"}` }, post.published ? "Published" : "Draft"),
      svgIcon("chevron", 18)
    ));
  });
  container.appendChild(list);
}

export function renderJournalEditorView(container, route) {
  const isNew = Boolean(route.isNew);
  const existing = isNew ? null : state.posts.find((p) => p.id === route.id || p.slug === route.id);
  const draft = existing
    ? { ...existing }
    : { id: null, title: "", slug: "", excerpt: "", body: "", cover_url: "", published: false, published_at: new Date().toISOString() };
  const removedStorage = [];
  let slugEdited = !isNew;

  setTopbar({
    visible: true,
    title: isNew ? "New post" : "Edit post",
    statusText: draft.published ? "Published" : "Draft",
    statusKind: draft.published ? "published" : "draft",
    backHash: "#/content/journal"
  });

  const infoCard = el("div", { class: "card" });
  const tInp = el("input", { class: "input", type: "text", id: "post-title" });
  tInp.value = draft.title;
  const sInp = el("input", { class: "input", type: "text", id: "post-slug" });
  sInp.value = draft.slug;
  const exInp = el("textarea", { class: "textarea", id: "post-excerpt", style: "min-height:80px;" });
  exInp.value = draft.excerpt || "";
  const dateInp = el("input", { class: "input", type: "datetime-local", id: "post-date" });
  dateInp.value = toDatetimeLocalValue(draft.published_at);

  tInp.addEventListener("input", () => {
    draft.title = tInp.value;
    setDirty(true);
    if (!slugEdited) { draft.slug = slugify(draft.title); sInp.value = draft.slug; }
  });
  sInp.addEventListener("input", () => { slugEdited = true; draft.slug = slugify(sInp.value); setDirty(true); });
  exInp.addEventListener("input", () => { draft.excerpt = exInp.value; setDirty(true); });
  dateInp.addEventListener("input", () => {
    setDirty(true);
    const d = new Date(dateInp.value);
    if (!Number.isNaN(d.getTime())) draft.published_at = d.toISOString();
  });

  infoCard.append(
    el("div", { class: "field" }, el("label", { for: "post-title" }, "Title"), tInp),
    el("div", { class: "field" }, el("label", { for: "post-slug" }, "Slug"), sInp),
    el("div", { class: "field" }, el("label", { for: "post-excerpt" }, "Excerpt"), exInp),
    el("div", { class: "field" }, el("label", { for: "post-date" }, "Publish date"), dateInp)
  );
  container.appendChild(infoCard);

  /* Cover */
  const coverCard = el("div", { class: "card" }, el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Cover image")));
  const coverImg = el("img", { class: "cover-thumb", alt: "Post cover", hidden: !draft.cover_url });
  if (draft.cover_url) coverImg.src = draft.cover_url;
  const coverFile = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const coverBtn = el("button", { type: "button", class: "btn line compact" }, draft.cover_url ? "Replace" : "Upload");
  const coverRm = el("button", { type: "button", class: "btn danger compact", hidden: !draft.cover_url }, "Remove");
  const coverMsg = el("p", { class: "msg muted" });
  coverBtn.addEventListener("click", () => coverFile.click());
  coverRm.addEventListener("click", () => {
    if (draft.cover_url) removedStorage.push(draft.cover_url);
    draft.cover_url = "";
    coverImg.hidden = true;
    coverRm.hidden = true;
    coverBtn.textContent = "Upload";
    setDirty(true);
  });
  coverFile.addEventListener("change", async () => {
    const f = coverFile.files && coverFile.files[0];
    coverFile.value = "";
    if (!f) return;
    coverBtn.disabled = true;
    try {
      const { publicUrl } = await uploadSiteImage(f, {
        folder: `posts/${slugify(draft.slug || draft.title || "draft")}`,
        preservePng: f.type === "image/png",
        onProgress: (txt) => { coverMsg.textContent = txt; }
      });
      if (draft.cover_url) removedStorage.push(draft.cover_url);
      draft.cover_url = publicUrl;
      coverImg.src = publicUrl;
      coverImg.hidden = false;
      coverRm.hidden = false;
      coverBtn.textContent = "Replace";
      coverMsg.className = "msg ok";
      coverMsg.textContent = "Cover uploaded.";
      setDirty(true);
    } catch (err) {
      coverMsg.className = "msg error";
      coverMsg.textContent = friendlyError(err);
    } finally {
      coverBtn.disabled = false;
    }
  });
  coverCard.append(el("div", { class: "row-actions" }, coverImg, coverBtn, coverRm, coverFile), coverMsg);
  container.appendChild(coverCard);

  const bodyCard = el("div", { class: "card" });
  const editor = createRichTextEditor({
    idPrefix: "post",
    labelText: "Post body (Markdown subset)",
    initialValue: draft.body,
    getUploadFolder: () => `posts/${slugify(draft.slug || draft.title || "draft")}`,
    onChange: (val) => { draft.body = val; setDirty(true); }
  });
  bodyCard.appendChild(editor.element);
  container.appendChild(bodyCard);

  if (!isNew && existing) {
    container.appendChild(el("div", { class: "card danger-zone" },
      el("button", {
        type: "button",
        class: "btn danger full",
        onClick: async () => {
          const ok = await confirmSheet({ title: `Delete "${existing.title}"?`, message: "This removes the journal post and its cover.", confirmLabel: "Delete post", danger: true });
          if (!ok) return;
          try {
            await deletePost(existing);
            state.posts = state.posts.filter((p) => p.id !== existing.id);
            setDirty(false);
            showToast("Post deleted.", { type: "ok" });
            navigate("#/content/journal", { replace: true });
          } catch (err) {
            showToast(friendlyError(err), { type: "error" });
          }
        }
      }, svgIcon("trash", 18), "Delete post")
    ));
  }

  const submitPost = async (targetPublished) => {
    const cleanTitle = draft.title.trim();
    if (!cleanTitle) { updateEditorBarStatus("Title is required.", "error"); return; }
    updateEditorBarStatus("Saving...", "muted");
    try {
      const saved = await savePost({
        ...draft,
        title: cleanTitle,
        slug: slugify(draft.slug || cleanTitle),
        body: editor.getValue(),
        published: targetPublished
      });
      for (const u of removedStorage) {
        if (u !== saved.cover_url) deleteSiteImageByUrl(u);
      }
      const idx = state.posts.findIndex((p) => p.id === saved.id);
      if (idx >= 0) state.posts[idx] = saved;
      else state.posts.unshift(saved);
      setDirty(false);
      updateEditorBarStatus(targetPublished ? "Published." : "Draft saved.", "ok");
      showToast(targetPublished ? "Post published." : "Draft saved.", { type: "ok" });
      if (isNew) navigate(`#/content/journal/${encodeURIComponent(saved.id)}`, { replace: true });
    } catch (err) {
      updateEditorBarStatus(friendlyError(err), "error");
    }
  };

  setEditorBar({
    visible: true,
    buttons: [
      el("button", { type: "button", class: "btn line full", onClick: () => submitPost(false) }, "Save draft"),
      el("button", { type: "button", class: "btn fill full", onClick: () => submitPost(true) }, "Publish")
    ]
  });
}
