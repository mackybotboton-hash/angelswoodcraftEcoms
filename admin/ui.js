// Safe DOM primitives, inline SVG icons (createElementNS), bottom sheets, toasts, and rich-text editor.
import { renderRichText, sanitizeHref } from "../richtext.js";
import { uploadSiteImage, validateLink } from "../data.js";

export const ADMIN_MARKETPLACES = [
  { key: "shopee", short: "S", label: "Shopee", icon: "shopee" },
  { key: "tiktok", short: "T", label: "TikTok Shop", icon: "tiktok" },
  { key: "lazada", short: "L", label: "Lazada", icon: "lazada" }
];

export function classifyMarketplaceLink(raw) {
  const res = validateLink(raw);
  if (!res.url) {
    return { state: "empty", isSet: false, ok: true, warning: "", error: "", url: "" };
  }
  if (!res.ok) {
    return { state: "warn", isSet: false, ok: false, warning: "", error: res.error, url: res.url };
  }
  if (res.warning) {
    return { state: "warn", isSet: true, ok: true, warning: res.warning, error: "", url: res.url };
  }
  return { state: "ok", isSet: true, ok: true, warning: "", error: "", url: res.url };
}

export function summarizeProductLinks(product) {
  const links = (product && product.links) || {};
  let count = 0;
  const items = ADMIN_MARKETPLACES.map((mp) => {
    const info = classifyMarketplaceLink(links[mp.key]);
    if (info.isSet) count += 1;
    return { ...mp, ...info };
  });
  return {
    count,
    total: ADMIN_MARKETPLACES.length,
    missing: ADMIN_MARKETPLACES.length - count,
    summaryText: count === 0 ? "No links" : `${count}/${ADMIN_MARKETPLACES.length} links`,
    items
  };
}

const SVG_NS = "http://www.w3.org/2000/svg";

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "checked" || k === "disabled" || k === "hidden" || k === "selected") node[k] = Boolean(v);
    else if (k === "text") node.textContent = String(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? "" : String(v));
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

const ICON_PATHS = {
  home: [
    ["path", { d: "M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z" }]
  ],
  products: [
    ["path", { d: "M21 8l-9-5-9 5v8l9 5 9-5z" }],
    ["path", { d: "M3.2 8.2L12 13l8.8-4.8" }],
    ["path", { d: "M12 13v8" }]
  ],
  content: [
    ["rect", { x: "4", y: "4", width: "16", height: "16", rx: "3" }],
    ["line", { x1: "8", y1: "9", x2: "16", y2: "9" }],
    ["line", { x1: "8", y1: "13", x2: "16", y2: "13" }],
    ["line", { x1: "8", y1: "17", x2: "12", y2: "17" }]
  ],
  brand: [
    ["path", { d: "M12 3l2.6 5.3L20.5 9l-4.2 4.1 1 5.9L12 16.2 6.7 19l1-5.9L3.5 9l5.9-.7z" }]
  ],
  me: [
    ["circle", { cx: "12", cy: "8.5", r: "4" }],
    ["path", { d: "M4.5 20a7.5 7.5 0 0 1 15 0" }]
  ],
  back: [
    ["polyline", { points: "15 18 9 12 15 6" }]
  ],
  chevron: [
    ["polyline", { points: "9 18 15 12 9 6" }]
  ],
  plus: [
    ["line", { x1: "12", y1: "5", x2: "12", y2: "19" }],
    ["line", { x1: "5", y1: "12", x2: "19", y2: "12" }]
  ],
  search: [
    ["circle", { cx: "10.5", cy: "10.5", r: "6.5" }],
    ["line", { x1: "15.5", y1: "15.5", x2: "20.5", y2: "20.5" }]
  ],
  filter: [
    ["line", { x1: "4", y1: "7", x2: "20", y2: "7" }],
    ["line", { x1: "7", y1: "12", x2: "17", y2: "12" }],
    ["line", { x1: "10", y1: "17", x2: "14", y2: "17" }]
  ],
  more: [
    ["circle", { cx: "6", cy: "12", r: "1.6", fill: "currentColor", stroke: "none" }],
    ["circle", { cx: "12", cy: "12", r: "1.6", fill: "currentColor", stroke: "none" }],
    ["circle", { cx: "18", cy: "12", r: "1.6", fill: "currentColor", stroke: "none" }]
  ],
  x: [
    ["line", { x1: "6", y1: "6", x2: "18", y2: "18" }],
    ["line", { x1: "18", y1: "6", x2: "6", y2: "18" }]
  ],
  check: [
    ["polyline", { points: "20 6 9 17 4 12" }]
  ],
  alert: [
    ["circle", { cx: "12", cy: "12", r: "9" }],
    ["line", { x1: "12", y1: "8", x2: "12", y2: "12.5" }],
    ["circle", { cx: "12", cy: "16", r: "0.8", fill: "currentColor", stroke: "none" }]
  ],
  trash: [
    ["polyline", { points: "4 7 20 7" }],
    ["path", { d: "M6 7l1 13h10l1-13" }],
    ["path", { d: "M9 7V4h6v3" }]
  ],
  copy: [
    ["rect", { x: "9", y: "9", width: "11", height: "11", rx: "2" }],
    ["path", { d: "M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" }]
  ],
  external: [
    ["path", { d: "M14 4h6v6" }],
    ["line", { x1: "10", y1: "14", x2: "20", y2: "4" }],
    ["path", { d: "M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" }]
  ],
  paste: [
    ["rect", { x: "5", y: "5", width: "14", height: "16", rx: "2" }],
    ["path", { d: "M9 5V3h6v2" }]
  ],
  upload: [
    ["path", { d: "M12 16V4" }],
    ["polyline", { points: "7 9 12 4 17 9" }],
    ["path", { d: "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" }]
  ],
  lock: [
    ["rect", { x: "5", y: "11", width: "14", height: "9", rx: "2" }],
    ["path", { d: "M8 11V8a4 4 0 0 1 8 0v3" }]
  ],
  camera: [
    ["path", { d: "M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" }],
    ["circle", { cx: "12", cy: "13", r: "3.5" }]
  ],
  folder: [
    ["path", { d: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }]
  ],
  nav: [
    ["line", { x1: "4", y1: "7", x2: "20", y2: "7" }],
    ["line", { x1: "4", y1: "12", x2: "20", y2: "12" }],
    ["line", { x1: "4", y1: "17", x2: "14", y2: "17" }]
  ],
  file: [
    ["path", { d: "M6 3h8l4 4v14H6z" }],
    ["polyline", { points: "14 3 14 7 18 7" }]
  ],
  book: [
    ["path", { d: "M4 5a2 2 0 0 1 2-2h6v18H6a2 2 0 0 1-2-2z" }],
    ["path", { d: "M20 5a2 2 0 0 0-2-2h-6v18h6a2 2 0 0 0 2-2z" }]
  ],
  refresh: [
    ["path", { d: "M20 11a8 8 0 1 0 2 5.3" }],
    ["polyline", { points: "20 4 20 11 13 11" }]
  ],
  logout: [
    ["path", { d: "M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" }],
    ["polyline", { points: "15 17 20 12 15 7" }],
    ["line", { x1: "20", y1: "12", x2: "9", y2: "12" }]
  ],
  shopee: [
    ["path", { d: "M5 8h14l-1.2 12H6.2L5 8z" }],
    ["path", { d: "M8.5 8a3.5 3.5 0 0 1 7 0" }]
  ],
  tiktok: [
    ["path", { d: "M14 4v10.5a3.5 3.5 0 1 1-3-3.46" }],
    ["path", { d: "M14 4c.9 2.4 2.7 4 5 4.2" }]
  ],
  lazada: [
    ["path", { d: "M12 20s-7-4.4-8.4-9.2C2.5 7 5.2 4.5 8.2 5.4c1.6.5 2.9 1.6 3.8 3 .9-1.4 2.2-2.5 3.8-3 3-.9 5.7 1.6 4.6 5.4C19 15.6 12 20 12 20z" }]
  ],
  up: [
    ["polyline", { points: "18 15 12 9 6 15" }]
  ],
  down: [
    ["polyline", { points: "6 9 12 15 18 9" }]
  ],
  left: [
    ["polyline", { points: "15 18 9 12 15 6" }]
  ],
  right: [
    ["polyline", { points: "9 18 15 12 9 6" }]
  ]
};

export function svgIcon(name, size = 20) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const shapes = ICON_PATHS[name] || ICON_PATHS.products;
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
    svg.appendChild(node);
  }
  return svg;
}

export function fallbackThumbSvg(seed = 1) {
  const idx = ((Number(seed) || 1) - 1) % 3;
  const shapes = [
    `<ellipse cx="90" cy="64" rx="68" ry="34" fill="#694d36"/>`,
    `<rect x="18" y="42" width="120" height="44" rx="14" fill="#654a34"/><rect x="134" y="54" width="28" height="20" rx="8" fill="#654a34"/>`,
    `<circle cx="90" cy="64" r="46" fill="#684d37"/>`
  ];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 128">${shapes[idx]}</svg>`)}`;
}

export function friendlyError(err) {
  const msg = (err && err.message) ? String(err.message) : "Request failed.";
  if (/row-level security|permission denied|42501/i.test(msg)) {
    return "Permission denied. Confirm you are signed in with the owner account.";
  }
  if (/duplicate key|unique constraint|23505/i.test(msg)) {
    return "That slug already exists. Choose a unique slug.";
  }
  if (/timed out/i.test(msg)) {
    return "Connection timed out after 6 seconds. Check your signal and tap Retry.";
  }
  return msg;
}

export function toDatetimeLocalValue(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ==================== TOASTS ==================== */
export function showToast(message, { type = "info", actionLabel = "", onAction = null, durationMs = 4200 } = {}) {
  const root = document.getElementById("toast-root");
  if (!root) return () => {};
  const toast = el("div", { class: `toast ${type}` });
  const text = el("span", { text: message });
  toast.appendChild(text);

  let closed = false;
  const dismiss = () => {
    if (closed) return;
    closed = true;
    toast.remove();
  };

  if (actionLabel && typeof onAction === "function") {
    const btn = el("button", { type: "button", class: "toast-action" }, actionLabel);
    btn.addEventListener("click", () => {
      dismiss();
      onAction();
    });
    toast.appendChild(btn);
  }

  root.appendChild(toast);
  const timer = setTimeout(dismiss, durationMs);
  return () => {
    clearTimeout(timer);
    dismiss();
  };
}

/* ==================== BOTTOM SHEET / MODAL ==================== */
let sheetOpen = false;
let sheetLastFocus = null;
let sheetPrevOverflow = "";
let sheetOnClose = null;
let sheetWired = false;

function wireSheetOnce() {
  if (sheetWired) return;
  const root = document.getElementById("sheet-root");
  const closeBtn = document.getElementById("sheet-close");
  if (!root || !closeBtn) return;
  sheetWired = true;
  closeBtn.appendChild(svgIcon("x", 20));
  closeBtn.addEventListener("click", () => closeSheet());
  root.addEventListener("click", (e) => {
    if (e.target === root) closeSheet();
  });
  window.addEventListener("keydown", (e) => {
    if (!sheetOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeSheet();
      return;
    }
    if (e.key === "Tab") {
      const panel = document.getElementById("sheet-panel");
      if (!panel) return;
      const focusables = [...panel.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

export function isSheetOpen() {
  return sheetOpen;
}

export function closeSheet() {
  const root = document.getElementById("sheet-root");
  if (!root || !sheetOpen) return;
  sheetOpen = false;
  root.hidden = true;
  root.setAttribute("aria-hidden", "true");
  document.documentElement.style.overflow = sheetPrevOverflow;
  const cb = sheetOnClose;
  sheetOnClose = null;
  const t = sheetLastFocus;
  sheetLastFocus = null;
  if (cb) cb();
  if (t && typeof t.focus === "function") {
    t.focus({ preventScroll: true });
  }
}

export function openSheet({ title = "", subtitle = "", renderBody, onClose } = {}) {
  wireSheetOnce();
  const root = document.getElementById("sheet-root");
  const titleEl = document.getElementById("sheet-title");
  const subEl = document.getElementById("sheet-sub");
  const bodyEl = document.getElementById("sheet-body");
  if (!root || !titleEl || !subEl || !bodyEl) return;

  if (!sheetOpen) {
    sheetLastFocus = document.activeElement;
    sheetPrevOverflow = document.documentElement.style.overflow;
  }
  sheetOnClose = onClose || null;
  sheetOpen = true;
  titleEl.textContent = title;
  if (subtitle) {
    subEl.textContent = subtitle;
    subEl.hidden = false;
  } else {
    subEl.textContent = "";
    subEl.hidden = true;
  }
  bodyEl.textContent = "";
  if (typeof renderBody === "function") {
    renderBody(bodyEl, closeSheet);
  }
  root.hidden = false;
  root.setAttribute("aria-hidden", "false");
  document.documentElement.style.overflow = "hidden";
  const closeBtn = document.getElementById("sheet-close");
  if (closeBtn && typeof closeBtn.focus === "function") {
    closeBtn.focus({ preventScroll: true });
  }
}

export function confirmSheet({ title = "Are you sure?", message = "", confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    openSheet({
      title,
      subtitle: message,
      onClose: () => finish(false),
      renderBody: (body, close) => {
        const confirmBtn = el("button", { type: "button", class: `btn full ${danger ? "danger" : "fill"}` }, confirmLabel);
        const cancelBtn = el("button", { type: "button", class: "btn line full" }, cancelLabel);
        confirmBtn.addEventListener("click", () => {
          finish(true);
          close();
        });
        cancelBtn.addEventListener("click", () => {
          finish(false);
          close();
        });
        body.append(confirmBtn, cancelBtn);
      }
    });
  });
}

/* ==================== SKELETONS ==================== */
export function renderHomeSkeleton() {
  const wrap = el("div", { "aria-hidden": "true" });
  const grid = el("div", { class: "stat-grid" });
  for (let i = 0; i < 4; i++) grid.appendChild(el("div", { class: "ad-skel", style: "height:82px;" }));
  wrap.append(
    el("div", { class: "ad-skel", style: "height:44px;width:62%;margin-bottom:14px;" }),
    grid,
    el("div", { class: "ad-skel", style: "height:120px;margin-bottom:14px;" }),
    el("div", { class: "ad-skel", style: "height:160px;" })
  );
  return wrap;
}

export function renderListSkeleton(count = 5) {
  const wrap = el("div", { class: "product-list", "aria-hidden": "true" });
  for (let i = 0; i < count; i++) {
    wrap.appendChild(el("div", { class: "ad-skel", style: "height:88px;border-radius:16px;" }));
  }
  return wrap;
}

export function renderEditorSkeleton() {
  const wrap = el("div", { "aria-hidden": "true" });
  wrap.append(
    el("div", { class: "ad-skel", style: "height:120px;margin-bottom:14px;" }),
    el("div", { class: "ad-skel", style: "height:160px;margin-bottom:14px;" }),
    el("div", { class: "ad-skel", style: "height:220px;" })
  );
  return wrap;
}

/* ==================== SHARED RICH TEXT EDITOR ==================== */
export function createRichTextEditor({ idPrefix, labelText, initialValue, getUploadFolder, onChange }) {
  const wrap = el("div", { class: "field" });
  const textareaId = `${idPrefix}-body`;
  wrap.appendChild(el("label", { for: textareaId }, labelText));

  const toolbar = el("div", { class: "rt-toolbar", role: "toolbar", "aria-label": "Formatting tools" });
  const inlineBar = el("div", { class: "rt-inline-bar", hidden: true });
  const uploadMsg = el("p", { class: "msg muted", "aria-live": "polite" });
  const textarea = el("textarea", { class: "textarea", id: textareaId, style: "min-height:220px;" });
  textarea.value = initialValue || "";
  const previewBox = el("div", { class: "rt-preview", hidden: true });
  let previewMode = false;

  function insertAtCursor(before, after = "", placeholder = "") {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const selected = textarea.value.slice(start, end) || placeholder;
    textarea.value = textarea.value.slice(0, start) + before + selected + after + textarea.value.slice(end);
    const pos = start + before.length + selected.length + after.length;
    textarea.focus();
    if (typeof textarea.setSelectionRange === "function") textarea.setSelectionRange(pos, pos);
    onChange(textarea.value);
  }

  function insertLinePrefix(prefix) {
    const start = textarea.selectionStart ?? 0;
    const lineStart = textarea.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    textarea.value = textarea.value.slice(0, lineStart) + prefix + textarea.value.slice(lineStart);
    textarea.focus();
    onChange(textarea.value);
  }

  const hBtn = el("button", { type: "button", class: "btn line compact" }, "Heading");
  const bBtn = el("button", { type: "button", class: "btn line compact" }, "Bold");
  const iBtn = el("button", { type: "button", class: "btn line compact" }, "Italic");
  const ulBtn = el("button", { type: "button", class: "btn line compact" }, "List");
  const linkBtn = el("button", { type: "button", class: "btn line compact" }, "Link");
  const imgBtn = el("button", { type: "button", class: "btn line compact" }, "Image");
  const prevBtn = el("button", { type: "button", class: "btn line compact", "aria-pressed": "false" }, "Preview");

  hBtn.addEventListener("click", () => insertLinePrefix("## "));
  bBtn.addEventListener("click", () => insertAtCursor("**", "**", "bold text"));
  iBtn.addEventListener("click", () => insertAtCursor("*", "*", "italic text"));
  ulBtn.addEventListener("click", () => insertLinePrefix("- "));

  linkBtn.addEventListener("click", () => {
    inlineBar.textContent = "";
    inlineBar.hidden = false;
    const lTxt = el("input", { class: "input", type: "text", placeholder: "Link text" });
    const lUrl = el("input", { class: "input", type: "url", placeholder: "https://, mailto:, tel:, or /path" });
    const err = el("p", { class: "msg error" });
    const add = el("button", { type: "button", class: "btn fill compact" }, "Insert");
    const cancel = el("button", { type: "button", class: "btn line compact" }, "Cancel");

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
    inlineBar.append(el("div", { class: "grid-2" }, lTxt, lUrl), el("div", { class: "row-actions", style: "margin-top:8px;" }, add, cancel), err);
    lTxt.focus();
  });

  imgBtn.addEventListener("click", () => {
    inlineBar.textContent = "";
    inlineBar.hidden = false;
    const altInp = el("input", { class: "input", type: "text", placeholder: "Required image alt description" });
    const fileInp = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
    const chooseBtn = el("button", { type: "button", class: "btn fill compact" }, "Choose & Upload");
    const cancelBtn = el("button", { type: "button", class: "btn line compact" }, "Cancel");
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
    inlineBar.append(altInp, fileInp, el("div", { class: "row-actions", style: "margin-top:8px;" }, chooseBtn, cancelBtn), err);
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
  wrap.append(toolbar, inlineBar, textarea, previewBox, uploadMsg);
  return { element: wrap, getValue: () => textarea.value };
}
