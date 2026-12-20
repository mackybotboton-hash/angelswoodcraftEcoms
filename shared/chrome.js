import {
  getProducts,
  getCategories,
  getSettings,
  getNav,
  getCachedSettings,
  getCachedNav,
  dataSignature,
  resolveNavHref,
  validateOptionalUrl,
  subscribeFetchActivity,
  subscribeFallbackNotice
} from "../data.js";
import { mountSearchOverlay } from "./search.js";
import { initResilience } from "./resilience.js";

const lockupObservers = typeof WeakMap !== "undefined" ? new WeakMap() : null;
let feedbackMounted = false;

export function mountGlobalFeedback() {
  if (typeof document === "undefined" || !document.body || feedbackMounted) return;
  if (typeof document.getElementById === "function" && document.getElementById("top-progress-bar")) {
    feedbackMounted = true;
    return;
  }
  feedbackMounted = true;

  const progress = document.createElement("div");
  progress.id = "top-progress-bar";
  progress.className = "top-progress-bar";
  progress.setAttribute("aria-hidden", "true");

  const hint = document.createElement("div");
  hint.id = "saved-content-hint";
  hint.className = "saved-content-hint";
  hint.setAttribute("role", "status");
  hint.setAttribute("aria-live", "polite");
  hint.hidden = true;
  hint.textContent = "Showing saved content";

  document.body.appendChild(progress);
  document.body.appendChild(hint);

  subscribeFetchActivity((active) => {
    progress.classList.toggle("is-active", Boolean(active));
  });
  subscribeFallbackNotice((show) => {
    hint.hidden = !show;
  });
}

function getSafeBrandName(settings) {
  return String(settings && settings.brand_name ? settings.brand_name : "Angels Woodcraft").trim() || "Angels Woodcraft";
}

function buildFallbackSvgFavicon(brandName) {
  const match = String(brandName || "A").match(/[A-Za-z0-9]/);
  const letter = (match ? match[0] : "A").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#3b2012"/><circle cx="32" cy="32" r="22" fill="none" stroke="#d98a22" stroke-width="2.5"/><text x="32" y="42" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="30" fill="#d98a22">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function upsertHeadLink(rel) {
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  return el;
}

let ogProbePromise = null;
function hasDefaultOgAsset() {
  if (ogProbePromise) return ogProbePromise;
  if (typeof fetch !== "function" || !window.location || !window.location.protocol.startsWith("http")) {
    ogProbePromise = Promise.resolve(false);
    return ogProbePromise;
  }
  ogProbePromise = fetch("/assets/og-default.png", { method: "HEAD" })
    .then((res) => res.ok)
    .catch(() => false);
  return ogProbePromise;
}

export function applyBrandHead(settings) {
  if (typeof document === "undefined") return;
  const brandName = getSafeBrandName(settings);
  const logoThumbCheck = validateOptionalUrl(settings && settings.logo_thumb_url, { allowRelative: true });
  const logoCheck = validateOptionalUrl(settings && settings.logo_url, { allowRelative: true });
  const logoUrl = (logoCheck.ok && logoCheck.url) || "";
  const iconSource = (logoThumbCheck.ok && logoThumbCheck.url) || logoUrl;
  const iconHref = iconSource || buildFallbackSvgFavicon(brandName);

  const iconEl = upsertHeadLink("icon");
  iconEl.setAttribute("href", iconHref);
  if (!iconSource) {
    iconEl.setAttribute("type", "image/svg+xml");
  } else {
    iconEl.removeAttribute("type");
  }

  const appleEl = upsertHeadLink("apple-touch-icon");
  appleEl.setAttribute("href", iconHref);

  if (iconSource) {
    let preloadEl = typeof document.querySelector === "function"
      ? document.querySelector('link[rel="preload"][data-brand-logo="1"]')
      : null;
    if (!preloadEl) {
      preloadEl = document.createElement("link");
      preloadEl.setAttribute("rel", "preload");
      preloadEl.setAttribute("as", "image");
      preloadEl.setAttribute("data-brand-logo", "1");
      document.head.appendChild(preloadEl);
    }
    preloadEl.setAttribute("href", iconSource);
  }

  if (logoUrl) {
    hasDefaultOgAsset().then((exists) => {
      if (exists) return;
      const ogImg = document.querySelector('meta[property="og:image"]');
      if (ogImg && (!ogImg.content || ogImg.content.endsWith("/assets/og-default.png"))) {
        ogImg.setAttribute("content", logoUrl);
      }
      const twImg = document.querySelector('meta[name="twitter:image"]');
      if (twImg && (!twImg.content || twImg.content.endsWith("/assets/og-default.png"))) {
        twImg.setAttribute("content", logoUrl);
      }
    });
  }
}

export function renderBrandLockup(container, settings, { sizePx = 44 } = {}) {
  if (!container) return;
  const brandName = getSafeBrandName(settings);
  const shape = settings && settings.logo_shape === "original" ? "original" : "circle";
  const showText = !settings || settings.show_brand_text !== false;
  const thumbCheck = validateOptionalUrl(settings && settings.logo_thumb_url, { allowRelative: true });
  const logoCheck = validateOptionalUrl(settings && settings.logo_url, { allowRelative: true });
  const fullUrl = logoCheck.ok && logoCheck.url ? logoCheck.url : "";
  const thumbUrl = thumbCheck.ok && thumbCheck.url ? thumbCheck.url : "";
  const primaryUrl = thumbUrl || fullUrl;

  if (lockupObservers && lockupObservers.has(container)) {
    lockupObservers.get(container).disconnect();
    lockupObservers.delete(container);
  }

  container.classList.add("brand-lockup");
  container.classList.remove("brand-lockup--icon-only");
  container.textContent = "";

  const nameSpan = document.createElement("span");
  nameSpan.className = "brand-name";
  nameSpan.textContent = brandName;

  if (primaryUrl) {
    const mark = document.createElement("span");
    mark.className = `brand-mark brand-mark--${shape}`;

    const img = document.createElement("img");
    img.src = primaryUrl;
    img.alt = "";
    img.decoding = "async";
    img.width = sizePx;
    img.height = sizePx;

    let triedFull = primaryUrl === fullUrl || !fullUrl;
    img.addEventListener("error", () => {
      if (!triedFull) {
        triedFull = true;
        img.src = fullUrl;
        return;
      }
      mark.remove();
      nameSpan.classList.remove("sr-only");
      container.classList.remove("brand-lockup--icon-only");
    });

    mark.appendChild(img);
    container.appendChild(mark);
    if (!showText) {
      nameSpan.classList.add("sr-only");
    }

    container.appendChild(nameSpan);

    if (showText && typeof ResizeObserver === "function") {
      const checkFit = () => {
        if (!mark.parentNode) return;
        const containerW = container.clientWidth || 0;
        const markW = mark.offsetWidth || 0;
        if (containerW > 0 && (containerW - markW) < 42) {
          container.classList.add("brand-lockup--icon-only");
        } else {
          container.classList.remove("brand-lockup--icon-only");
        }
      };
      const ro = new ResizeObserver(checkFit);
      ro.observe(container);
      if (container.parentElement) ro.observe(container.parentElement);
      lockupObservers.set(container, ro);
      checkFit();
    }
    return;
  }

  container.appendChild(nameSpan);
}

export function setPageMeta({ title, description } = {}) {
  if (title) {
    document.title = title;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", title);
    const twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) twTitle.setAttribute("content", title);
  }
  if (description) {
    let descEl = document.querySelector('meta[name="description"]');
    if (!descEl) {
      descEl = document.createElement("meta");
      descEl.setAttribute("name", "description");
      document.head.appendChild(descEl);
    }
    descEl.setAttribute("content", description);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", description);
    const twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) twDesc.setAttribute("content", description);
  }
}

function isCurrentRoute(href, currentPath) {
  if (!href || href.startsWith("http")) return false;
  const norm = (p) => (p === "/" ? "/" : p.replace(/\/+$/, ""));
  const cur = norm(currentPath || window.location.pathname);
  const tgt = norm(href);
  if (tgt === "/") return cur === "/";
  return cur === tgt || cur.startsWith(`${tgt}/`);
}

export function mountMobileNavSheet({ getNavFn = getNav, getSettingsFn = getSettings, currentPath, onOpenChange } = {}) {
  const sheet = document.createElement("div");
  sheet.className = "mobile-nav-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", "Mobile navigation");
  sheet.setAttribute("aria-hidden", "true");
  sheet.inert = true;

  const head = document.createElement("div");
  head.className = "mobile-nav-head";

  const brand = document.createElement("span");
  brand.className = "mobile-nav-brand brand-lockup";
  brand.textContent = "Angels Woodcraft";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "mobile-nav-close";
  closeBtn.setAttribute("aria-label", "Close menu");
  closeBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;

  head.append(brand, closeBtn);

  const linksWrap = document.createElement("nav");
  linksWrap.className = "mobile-nav-links";
  linksWrap.setAttribute("aria-label", "Mobile primary");

  const cta = document.createElement("a");
  cta.className = "mobile-nav-cta";
  cta.href = "/shop";
  cta.textContent = "Where to Buy";

  sheet.append(head, linksWrap, cta);
  document.body.appendChild(sheet);

  let openState = false;
  let lastTrigger = null;
  let prevDocOverflow = "";

  let lastSig = "";

  function renderSheetContent(items, settings) {
    const sig = dataSignature({ items, settings });
    if (sig === lastSig) return;
    lastSig = sig;
    renderBrandLockup(brand, settings, { sizePx: 34 });

    linksWrap.textContent = "";
    for (const item of items) {
      if (!item || item.visible === false) continue;
      const href = resolveNavHref(item);
      if (!href || href === "#") continue;
      const a = document.createElement("a");
      a.href = href;
      a.textContent = String(item.label || "").trim();
      if (href.startsWith("https://")) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else if (isCurrentRoute(href, currentPath)) {
        a.setAttribute("aria-current", "page");
      }
      a.addEventListener("click", () => close());
      linksWrap.appendChild(a);
    }
  }

  function syncContent() {
    renderSheetContent(getCachedNav().data, getCachedSettings().data);
    Promise.all([getNavFn(), getSettingsFn()])
      .then(([items, settings]) => renderSheetContent(items, settings))
      .catch(() => {});
  }

  function open(triggerEl) {
    if (openState) return;
    openState = true;
    lastTrigger = triggerEl || document.activeElement;
    prevDocOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    sheet.inert = false;
    sheet.setAttribute("aria-hidden", "false");
    sheet.classList.add("is-open");
    if (onOpenChange) onOpenChange(true);
    syncContent();
    closeBtn.focus({ preventScroll: true });
  }

  function close() {
    if (!openState) return;
    openState = false;
    document.documentElement.style.overflow = prevDocOverflow;
    sheet.classList.remove("is-open");
    sheet.setAttribute("aria-hidden", "true");
    sheet.inert = true;
    if (onOpenChange) onOpenChange(false);
    const t = lastTrigger;
    lastTrigger = null;
    if (t && typeof t.focus === "function") {
      t.focus({ preventScroll: true });
    }
  }

  closeBtn.addEventListener("click", close);
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) close();
  });

  window.addEventListener("keydown", (e) => {
    if (!openState) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab") {
      const focusables = [closeBtn, ...linksWrap.querySelectorAll("a"), cta];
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

  syncContent();
  return { open, close, isOpen: () => openState };
}

export function mountPageChrome({ navEl, footerEl, currentPath, onWhereToBuy, onOverlayChange } = {}) {
  initResilience();
  const pathNow = currentPath || window.location.pathname;
  let searchOverlay = null;
  let mobileSheet = null;

  mountGlobalFeedback();

  const isAnyOpen = () => Boolean(
    (searchOverlay && searchOverlay.isOpen()) ||
    (mobileSheet && mobileSheet.isOpen())
  );

  searchOverlay = mountSearchOverlay({
    getProducts,
    getCategories,
    isBlocked: () => mobileSheet && mobileSheet.isOpen(),
    onOpenChange: (open) => {
      if (onOverlayChange) onOverlayChange(open || isAnyOpen());
    }
  });

  mobileSheet = mountMobileNavSheet({
    getNavFn: getNav,
    getSettingsFn: getSettings,
    currentPath: pathNow,
    onOpenChange: (open) => {
      if (onOverlayChange) onOverlayChange(open || isAnyOpen());
    }
  });

  let logoEl = null;
  let linksEl = null;

  if (navEl) {
    navEl.className = "site-nav";
    navEl.textContent = "";
    const inner = document.createElement("div");
    inner.className = "site-nav-inner";

    logoEl = document.createElement("a");
    logoEl.className = "site-logo brand-lockup";
    logoEl.href = "/";
    const brandSkel = document.createElement("span");
    brandSkel.className = "skel-block skel-brand-pill";
    brandSkel.setAttribute("aria-hidden", "true");
    logoEl.appendChild(brandSkel);
    logoEl.setAttribute("aria-label", "Angels Woodcraft");

    linksEl = document.createElement("nav");
    linksEl.className = "site-nav-links";
    linksEl.setAttribute("aria-label", "Primary");
    for (let i = 0; i < 4; i++) {
      const sk = document.createElement("span");
      sk.className = "skel-block skel-nav-pill";
      sk.setAttribute("aria-hidden", "true");
      linksEl.appendChild(sk);
    }

    const right = document.createElement("div");
    right.className = "site-nav-right";

    const searchBtn = document.createElement("button");
    searchBtn.type = "button";
    searchBtn.className = "site-search-btn";
    searchBtn.setAttribute("aria-label", "Search products");
    searchBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><line x1="16" y1="16" x2="21.5" y2="21.5"/></svg>`;
    searchBtn.addEventListener("click", () => searchOverlay.open(searchBtn));

    const fillCtaContent = (el) => {
      el.setAttribute("aria-label", "Where to Buy");
      const full = document.createElement("span");
      full.className = "cta-label-full";
      full.textContent = "Where to Buy";
      const short = document.createElement("span");
      short.className = "cta-label-short";
      short.setAttribute("aria-hidden", "true");
      short.textContent = "Buy";
      el.append(full, short);
    };

    let ctaEl;
    if (onWhereToBuy) {
      ctaEl = document.createElement("button");
      ctaEl.type = "button";
      ctaEl.className = "site-cta";
      fillCtaContent(ctaEl);
      ctaEl.addEventListener("click", () => onWhereToBuy(ctaEl));
    } else {
      ctaEl = document.createElement("a");
      ctaEl.className = "site-cta";
      ctaEl.href = "/shop";
      fillCtaContent(ctaEl);
    }

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "site-menu-btn";
    menuBtn.setAttribute("aria-label", "Open menu");
    menuBtn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>`;
    menuBtn.addEventListener("click", () => mobileSheet.open(menuBtn));

    right.append(searchBtn, ctaEl, menuBtn);
    inner.append(logoEl, linksEl, right);
    navEl.appendChild(inner);
  }

  let lastChromeSig = "";

  function applyChromeData(settings, navItems) {
    const sig = dataSignature({ settings, navItems });
    if (sig === lastChromeSig) return;
    lastChromeSig = sig;
    applyBrandHead(settings);

    if (logoEl && linksEl) {
      logoEl.removeAttribute("aria-label");
      renderBrandLockup(logoEl, settings, { sizePx: 44 });

      linksEl.textContent = "";
      for (const item of navItems) {
        if (!item || item.visible === false) continue;
        const href = resolveNavHref(item);
        if (!href || href === "#") continue;
        const a = document.createElement("a");
        a.href = href;
        a.textContent = String(item.label || "").trim();
        if (href.startsWith("https://")) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        } else if (isCurrentRoute(href, pathNow)) {
          a.setAttribute("aria-current", "page");
        }
        linksEl.appendChild(a);
      }
    }

    if (footerEl) {
      footerEl.className = "site-footer";
      footerEl.textContent = "";
      const inner = document.createElement("div");
      inner.className = "footer-inner";

      const col1 = document.createElement("div");
      const footerBrand = document.createElement("div");
      footerBrand.className = "footer-brand";
      renderBrandLockup(footerBrand, settings, { sizePx: 40 });
      col1.appendChild(footerBrand);
      if (settings.tagline) {
        col1.appendChild(Object.assign(document.createElement("p"), {
          className: "footer-tagline",
          textContent: settings.tagline
        }));
      }
      if (settings.address) {
        col1.appendChild(Object.assign(document.createElement("p"), {
          className: "footer-address",
          textContent: settings.address
        }));
      }

      const col2 = document.createElement("div");
      col2.appendChild(Object.assign(document.createElement("div"), {
        className: "footer-heading",
        textContent: "Explore"
      }));
      const quick = document.createElement("nav");
      quick.className = "footer-links";
      quick.setAttribute("aria-label", "Footer navigation");
      for (const item of navItems) {
        if (!item || item.visible === false) continue;
        const href = resolveNavHref(item);
        if (!href || href === "#") continue;
        const a = document.createElement("a");
        a.href = href;
        a.textContent = String(item.label || "").trim();
        if (href.startsWith("https://")) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        quick.appendChild(a);
      }
      col2.appendChild(quick);

      const col3 = document.createElement("div");
      col3.appendChild(Object.assign(document.createElement("div"), {
        className: "footer-heading",
        textContent: "Connect"
      }));
      const socials = document.createElement("div");
      socials.className = "footer-links";
      const addSocial = (label, url) => {
        const check = validateOptionalUrl(url);
        if (!check.ok || !check.url) return;
        const a = document.createElement("a");
        a.href = check.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = label;
        socials.appendChild(a);
      };
      addSocial("Facebook", settings.facebook_url);
      addSocial("Messenger", settings.messenger_url);
      addSocial("View Map", settings.map_url);
      if (settings.phone) {
        const tel = document.createElement("a");
        tel.href = `tel:${settings.phone.replace(/[^\d+()-]/g, "")}`;
        tel.textContent = settings.phone;
        socials.appendChild(tel);
      }
      if (settings.email) {
        const mail = document.createElement("a");
        mail.href = `mailto:${settings.email.trim()}`;
        mail.textContent = settings.email.trim();
        socials.appendChild(mail);
      }
      col3.appendChild(socials);

      inner.append(col1, col2, col3);
      footerEl.appendChild(inner);

      if (settings.affiliate_note) {
        const bottom = document.createElement("div");
        bottom.className = "footer-bottom";
        bottom.textContent = settings.affiliate_note;
        footerEl.appendChild(bottom);
      }
    }
  }

  // Paint immediately from persistent cache or built-in defaults (zero network wait).
  const initialSettings = getCachedSettings().data;
  const initialNav = getCachedNav().data;
  let latestSettings = initialSettings;
  let latestNav = initialNav;
  applyChromeData(initialSettings, initialNav);

  // Revalidate in background and re-render only if data actually changed.
  const ready = Promise.all([
    getSettings({ onUpdate: (fresh) => { latestSettings = fresh || latestSettings; applyChromeData(latestSettings, latestNav); } }),
    getNav({ onUpdate: (fresh) => { latestNav = fresh || latestNav; applyChromeData(latestSettings, latestNav); } })
  ])
    .then(([freshSettings, freshNav]) => {
      latestSettings = freshSettings || latestSettings;
      latestNav = freshNav || latestNav;
      applyChromeData(latestSettings, latestNav);
      return { settings: latestSettings, navItems: latestNav };
    })
    .catch(() => ({ settings: latestSettings, navItems: latestNav }));

  return { settings: initialSettings, navItems: initialNav, searchOverlay, mobileSheet, ready };
}
