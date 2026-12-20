// Brand & Store Settings hub + Logo/Header, Contact Info, Tagline, and Affiliate Note sub-screens.
import { validateOptionalUrl, saveSettings, uploadImageWithThumb, deleteSiteImageByUrl } from "../../data.js";
import { renderBrandLockup } from "../../shared/chrome.js";
import { state, setDirty, syncBrandChrome, setTopbar, setEditorBar, updateEditorBarStatus } from "../store.js";
import { el, svgIcon, showToast, friendlyError } from "../ui.js";
import { runThumbBackfill } from "./products.js";

export function renderBrandHub(container) {
  container.appendChild(el("div", { class: "screen-head" }, el("h1", { class: "screen-title" }, "Brand")));

  const menu = el("div", { class: "menu-list" },
    el("a", { href: "#/brand/logo", class: "menu-row" },
      el("span", { class: "menu-row-icon" }, svgIcon("camera", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, "Logo & header"),
        el("div", { class: "menu-row-sub" }, state.settings.logo_url ? "Custom logo uploaded" : "Using text logo")
      ),
      svgIcon("chevron", 18)
    ),
    el("a", { href: "#/brand/contact", class: "menu-row" },
      el("span", { class: "menu-row-icon" }, svgIcon("home", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, "Contact info"),
        el("div", { class: "menu-row-sub" }, state.settings.address || "Address, hours, phone, social links")
      ),
      svgIcon("chevron", 18)
    ),
    el("a", { href: "#/brand/tagline", class: "menu-row" },
      el("span", { class: "menu-row-icon" }, svgIcon("file", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, "Site name & tagline"),
        el("div", { class: "menu-row-sub" }, state.settings.brand_name || "Angels Woodcraft")
      ),
      svgIcon("chevron", 18)
    ),
    el("a", { href: "#/brand/affiliate", class: "menu-row" },
      el("span", { class: "menu-row-icon" }, svgIcon("alert", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, "Affiliate note"),
        el("div", { class: "menu-row-sub" }, state.settings.affiliate_note ? "Custom note set" : "None configured")
      ),
      svgIcon("chevron", 18)
    )
  );
  container.appendChild(menu);

  const toolsMsg = el("p", { class: "msg muted", "aria-live": "polite" });
  const toolsCard = el("div", { class: "card" },
    el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Image maintenance")),
    el("button", {
      type: "button",
      class: "btn line full",
      onClick: async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        toolsMsg.textContent = "Checking thumbnails...";
        const { generated, errors } = await runThumbBackfill((txt) => { toolsMsg.textContent = txt; });
        if (errors.length) {
          toolsMsg.className = "msg warn";
          toolsMsg.textContent = `Generated ${generated} thumbnail(s) with ${errors.length} error(s).`;
        } else {
          toolsMsg.className = "msg ok";
          toolsMsg.textContent = generated ? `Generated ${generated} thumbnail(s).` : "All thumbnails are up to date.";
        }
        btn.disabled = false;
      }
    }, svgIcon("camera", 18), "Generate missing thumbnails"),
    toolsMsg
  );
  container.appendChild(toolsCard);
}

export function renderBrandLogoView(container) {
  setTopbar({ visible: true, title: "Logo & header", backHash: "#/brand" });
  const draft = {
    ...state.settings,
    logo_shape: state.settings.logo_shape === "original" ? "original" : "circle",
    show_brand_text: state.settings.show_brand_text !== false
  };

  const card = el("div", { class: "card" });
  card.appendChild(el("p", { class: "hint", style: "margin-top:0;margin-bottom:12px;" }, "Square image, at least 512px; a transparent PNG works best."));

  const fileInp = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  const upBtn = el("button", { type: "button", class: "btn fill compact" }, draft.logo_url ? "Replace logo" : "Upload logo");
  const rmBtn = el("button", { type: "button", class: "btn danger compact", hidden: !draft.logo_url }, "Remove logo");
  const logoMsg = el("p", { class: "msg muted", "aria-live": "polite" });

  const shapeSel = el("select", { class: "select", id: "br-shape" },
    el("option", { value: "circle", selected: draft.logo_shape === "circle" }, "Circle crop"),
    el("option", { value: "original", selected: draft.logo_shape === "original" }, "Original")
  );
  const showTextCb = el("input", { type: "checkbox", id: "br-show-text", checked: draft.show_brand_text });

  const previewGrid = el("div", { class: "logo-preview-grid" });
  const slots = [
    ["dark", "Dark brown header"],
    ["amber", "Amber accent"],
    ["cream", "Cream background"]
  ].map(([bg, label]) => {
    const slot = el("div", { class: "brand-lockup" });
    previewGrid.appendChild(el("div", { class: "logo-swatch", "data-bg": bg },
      el("span", { class: "logo-swatch-label" }, label),
      slot
    ));
    return slot;
  });

  const refreshPreviews = () => {
    slots.forEach((slot) => renderBrandLockup(slot, draft, { sizePx: 38 }));
  };

  upBtn.addEventListener("click", () => fileInp.click());
  rmBtn.addEventListener("click", () => {
    if (draft.logo_url) deleteSiteImageByUrl(draft.logo_url);
    if (draft.logo_thumb_url) deleteSiteImageByUrl(draft.logo_thumb_url);
    draft.logo_url = "";
    draft.logo_thumb_url = "";
    rmBtn.hidden = true;
    upBtn.textContent = "Upload logo";
    setDirty(true);
    refreshPreviews();
  });

  fileInp.addEventListener("change", async () => {
    const f = fileInp.files && fileInp.files[0];
    fileInp.value = "";
    if (!f) return;
    upBtn.disabled = true;
    try {
      const oldFull = draft.logo_url;
      const oldThumb = draft.logo_thumb_url;
      const { publicUrl, thumbUrl } = await uploadImageWithThumb(f, {
        folder: "brand",
        preservePng: true,
        maxSide: 512,
        thumbMaxSide: 192,
        thumbQuality: 0.85,
        onProgress: (txt) => { logoMsg.textContent = txt; }
      });
      if (oldFull) deleteSiteImageByUrl(oldFull);
      if (oldThumb) deleteSiteImageByUrl(oldThumb);
      draft.logo_url = publicUrl;
      draft.logo_thumb_url = thumbUrl;
      rmBtn.hidden = false;
      upBtn.textContent = "Replace logo";
      logoMsg.className = "msg ok";
      logoMsg.textContent = "Logo & 192px thumbnail uploaded.";
      setDirty(true);
      refreshPreviews();
    } catch (err) {
      logoMsg.className = "msg error";
      logoMsg.textContent = friendlyError(err);
    } finally {
      upBtn.disabled = false;
    }
  });

  shapeSel.addEventListener("change", () => { draft.logo_shape = shapeSel.value; setDirty(true); refreshPreviews(); });
  showTextCb.addEventListener("change", () => { draft.show_brand_text = showTextCb.checked; setDirty(true); refreshPreviews(); });

  card.append(
    el("div", { class: "row-actions" }, upBtn, rmBtn, fileInp),
    logoMsg,
    el("div", { class: "field" }, el("label", { for: "br-shape" }, "Logo shape"), shapeSel),
    el("label", { class: "switch-row", style: "margin-top:8px;" }, el("span", {}, "Show brand name next to the logo"), showTextCb),
    previewGrid
  );
  container.appendChild(card);
  refreshPreviews();

  const saveBtn = el("button", {
    type: "button",
    class: "btn fill full",
    onClick: async () => {
      saveBtn.disabled = true;
      updateEditorBarStatus("Saving...", "muted");
      try {
        state.settings = await saveSettings(draft);
        syncBrandChrome();
        setDirty(false);
        updateEditorBarStatus("Saved.", "ok");
        showToast("Logo settings saved.", { type: "ok" });
      } catch (err) {
        updateEditorBarStatus(friendlyError(err), "error");
      } finally {
        saveBtn.disabled = false;
      }
    }
  }, "Save logo settings");
  setEditorBar({ visible: true, buttons: [saveBtn] });
}

export function renderBrandContactView(container) {
  setTopbar({ visible: true, title: "Contact info", backHash: "#/brand" });
  const draft = { ...state.settings };
  const card = el("div", { class: "card" });
  const fields = [
    ["address", "Store address", "text"],
    ["hours", "Opening hours", "text"],
    ["phone", "Phone / Mobile", "tel"],
    ["email", "Email", "email"],
    ["facebook_url", "Facebook URL (https://)", "url"],
    ["messenger_url", "Messenger URL (https://)", "url"],
    ["map_url", "Google Maps URL (https://)", "url"]
  ];
  for (const [key, label, type] of fields) {
    const inp = el("input", { class: "input", id: `br-${key}`, type });
    inp.value = draft[key] || "";
    inp.addEventListener("input", () => { draft[key] = inp.value; setDirty(true); });
    card.appendChild(el("div", { class: "field" }, el("label", { for: `br-${key}` }, label), inp));
  }
  container.appendChild(card);

  const saveBtn = el("button", {
    type: "button",
    class: "btn fill full",
    onClick: async () => {
      for (const uKey of ["facebook_url", "messenger_url", "map_url"]) {
        const res = validateOptionalUrl(draft[uKey]);
        if (!res.ok) { updateEditorBarStatus(`${uKey}: ${res.error}`, "error"); return; }
        draft[uKey] = res.url;
      }
      saveBtn.disabled = true;
      updateEditorBarStatus("Saving...", "muted");
      try {
        state.settings = await saveSettings(draft);
        setDirty(false);
        updateEditorBarStatus("Saved.", "ok");
        showToast("Contact info saved.", { type: "ok" });
      } catch (err) {
        updateEditorBarStatus(friendlyError(err), "error");
      } finally {
        saveBtn.disabled = false;
      }
    }
  }, "Save contact info");
  setEditorBar({ visible: true, buttons: [saveBtn] });
}

export function renderBrandTaglineView(container) {
  setTopbar({ visible: true, title: "Site name & tagline", backHash: "#/brand" });
  const draft = { ...state.settings };
  const nameInp = el("input", { class: "input", id: "br-name", type: "text" });
  nameInp.value = draft.brand_name || "";
  const tagInp = el("input", { class: "input", id: "br-tagline", type: "text" });
  tagInp.value = draft.tagline || "";
  nameInp.addEventListener("input", () => { draft.brand_name = nameInp.value; setDirty(true); });
  tagInp.addEventListener("input", () => { draft.tagline = tagInp.value; setDirty(true); });

  container.appendChild(el("div", { class: "card" },
    el("div", { class: "field" }, el("label", { for: "br-name" }, "Brand name"), nameInp),
    el("div", { class: "field" }, el("label", { for: "br-tagline" }, "Site tagline"), tagInp)
  ));

  const saveBtn = el("button", {
    type: "button",
    class: "btn fill full",
    onClick: async () => {
      saveBtn.disabled = true;
      updateEditorBarStatus("Saving...", "muted");
      try {
        state.settings = await saveSettings(draft);
        syncBrandChrome();
        setDirty(false);
        updateEditorBarStatus("Saved.", "ok");
        showToast("Site details saved.", { type: "ok" });
      } catch (err) {
        updateEditorBarStatus(friendlyError(err), "error");
      } finally {
        saveBtn.disabled = false;
      }
    }
  }, "Save");
  setEditorBar({ visible: true, buttons: [saveBtn] });
}

export function renderBrandAffiliateView(container) {
  setTopbar({ visible: true, title: "Affiliate note", backHash: "#/brand" });
  const draft = { ...state.settings };
  const ta = el("textarea", { class: "textarea", id: "br-aff", placeholder: "Plain text disclosure shown in the chooser and footer..." });
  ta.value = draft.affiliate_note || "";
  ta.addEventListener("input", () => { draft.affiliate_note = ta.value; setDirty(true); });

  container.appendChild(el("div", { class: "card" },
    el("div", { class: "field" }, el("label", { for: "br-aff" }, "Affiliate / marketplace note (plain text)"), ta)
  ));

  const saveBtn = el("button", {
    type: "button",
    class: "btn fill full",
    onClick: async () => {
      saveBtn.disabled = true;
      updateEditorBarStatus("Saving...", "muted");
      try {
        state.settings = await saveSettings(draft);
        setDirty(false);
        updateEditorBarStatus("Saved.", "ok");
        showToast("Affiliate note saved.", { type: "ok" });
      } catch (err) {
        updateEditorBarStatus(friendlyError(err), "error");
      } finally {
        saveBtn.disabled = false;
      }
    }
  }, "Save note");
  setEditorBar({ visible: true, buttons: [saveBtn] });
}
