// Shared progressive image frame, retry handler, and page skeleton builders (plain-text DOM only).

export function appendRetryBust(url) {
  const s = String(url || "").trim();
  if (!s || /^data:/i.test(s) || /^blob:/i.test(s)) return s;
  const cleaned = s.replace(/([?&])retry=\d+(&?)/g, (_, pre, post) => {
    if (pre === "?" && post) return "?";
    if (pre === "&" && post) return "&";
    return "";
  }).replace(/[?&]$/, "");
  const sep = cleaned.includes("?") ? "&" : "?";
  return `${cleaned}${sep}retry=${Date.now()}`;
}

export function mountSmartImage(
  container,
  {
    src,
    alt = "",
    width = 400,
    height = 300,
    eager = false,
    highPriority = false,
    imgClass = "",
    fallbackSvg = "",
    retryable = true
  } = {}
) {
  if (!container) return { img: null, setSrc: () => {} };

  container.classList.add("media-frame", "is-loading");
  container.classList.remove("is-error");

  const img = document.createElement("img");
  img.className = imgClass ? `media-img ${imgClass}` : "media-img";
  img.width = width;
  img.height = height;
  img.alt = alt;
  img.decoding = "async";
  img.loading = eager ? "eager" : "lazy";
  if (highPriority) {
    img.setAttribute("fetchpriority", "high");
  }

  let currentSrc = String(src || "");
  let errorBox = null;
  let autoRetried = false;

  function clearErrorBox() {
    container.classList.remove("is-error");
    if (errorBox && errorBox.parentNode) {
      errorBox.remove();
    }
    errorBox = null;
  }

  function markLoaded() {
    clearErrorBox();
    container.classList.remove("is-loading");
    img.classList.add("is-loaded");
  }

  function showErrorBox() {
    container.classList.remove("is-loading");
    container.classList.add("is-error");
    img.classList.remove("is-loaded");

    if (!retryable) {
      if (fallbackSvg) {
        img.src = fallbackSvg;
        img.classList.add("is-loaded");
      }
      return;
    }

    if (errorBox) return;
    errorBox = document.createElement("div");
    errorBox.className = "media-error-box";

    if (fallbackSvg) {
      const ph = document.createElement("img");
      ph.className = "media-error-sil";
      ph.src = fallbackSvg;
      ph.alt = "";
      ph.setAttribute("aria-hidden", "true");
      errorBox.appendChild(ph);
    }

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "media-retry-btn";
    retryBtn.textContent = "Tap to retry";
    retryBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!currentSrc) return;
      clearErrorBox();
      autoRetried = true;
      container.classList.add("is-loading");
      img.classList.remove("is-loaded");
      img.src = appendRetryBust(currentSrc);
    });

    errorBox.appendChild(retryBtn);
    container.appendChild(errorBox);
  }

  img.addEventListener("load", () => {
    markLoaded();
  });

  img.addEventListener("error", () => {
    const canAutoRetry =
      !autoRetried &&
      currentSrc &&
      !/^data:/i.test(currentSrc) &&
      !/^blob:/i.test(currentSrc) &&
      currentSrc !== fallbackSvg;
    if (canAutoRetry) {
      autoRetried = true;
      img.src = appendRetryBust(currentSrc);
      return;
    }
    showErrorBox();
  });

  function setSrc(nextSrc) {
    const clean = String(nextSrc || "");
    currentSrc = clean;
    autoRetried = false;
    clearErrorBox();
    img.classList.remove("is-loaded");
    container.classList.add("is-loading");
    img.src = clean;
    if (img.complete && img.naturalWidth > 0) {
      markLoaded();
    }
  }

  container.appendChild(img);
  if (currentSrc) {
    img.src = currentSrc;
    if (img.complete && img.naturalWidth > 0) {
      markLoaded();
    }
  } else {
    showErrorBox();
  }

  return { img, setSrc };
}

function makeSkelBlock(cls = "skel-block", extraStyle = "") {
  const el = document.createElement("div");
  el.className = cls;
  if (extraStyle) el.setAttribute("style", extraStyle);
  el.setAttribute("aria-hidden", "true");
  return el;
}

export function createShopSkeletons(count = 8) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const card = document.createElement("div");
    card.className = "skel-card";
    card.setAttribute("aria-hidden", "true");
    card.appendChild(makeSkelBlock("skel-block skel-card-media"));
    const body = document.createElement("div");
    body.className = "skel-card-body";
    body.append(
      makeSkelBlock("skel-block skel-line-sm"),
      makeSkelBlock("skel-block skel-line-md")
    );
    card.appendChild(body);
    frag.appendChild(card);
  }
  return frag;
}

export function createProductSkeleton() {
  const wrap = document.createElement("div");
  wrap.className = "skel-product";
  wrap.setAttribute("aria-hidden", "true");

  const media = makeSkelBlock("skel-block skel-pd-stage");
  const info = document.createElement("div");
  info.className = "skel-pd-info";
  info.append(
    makeSkelBlock("skel-block skel-line-sm"),
    makeSkelBlock("skel-block skel-line-xl"),
    makeSkelBlock("skel-block skel-line-lg"),
    makeSkelBlock("skel-block skel-line-lg"),
    makeSkelBlock("skel-block skel-line-md"),
    makeSkelBlock("skel-block skel-btn-row")
  );
  wrap.append(media, info);
  return wrap;
}

export function createEditorialSkeleton() {
  const wrap = document.createElement("div");
  wrap.className = "skel-editorial";
  wrap.setAttribute("aria-hidden", "true");
  wrap.append(
    makeSkelBlock("skel-block skel-line-sm"),
    makeSkelBlock("skel-block skel-line-xl"),
    makeSkelBlock("skel-block skel-cover"),
    makeSkelBlock("skel-block skel-line-lg"),
    makeSkelBlock("skel-block skel-line-lg"),
    makeSkelBlock("skel-block skel-line-md")
  );
  return wrap;
}

export function createJournalSkeletons(count = 3) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const card = document.createElement("div");
    card.className = "skel-card";
    card.setAttribute("aria-hidden", "true");
    card.appendChild(makeSkelBlock("skel-block skel-journal-media"));
    const body = document.createElement("div");
    body.className = "skel-card-body";
    body.append(
      makeSkelBlock("skel-block skel-line-sm"),
      makeSkelBlock("skel-block skel-line-md"),
      makeSkelBlock("skel-block skel-line-lg")
    );
    card.appendChild(body);
    frag.appendChild(card);
  }
  return frag;
}

export function createSearchSkeletons(count = 4) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const row = document.createElement("div");
    row.className = "skel-search-row";
    row.setAttribute("aria-hidden", "true");
    row.append(
      makeSkelBlock("skel-block skel-search-thumb"),
      (() => {
        const col = document.createElement("div");
        col.className = "skel-search-col";
        col.append(
          makeSkelBlock("skel-block skel-line-md"),
          makeSkelBlock("skel-block skel-line-sm")
        );
        return col;
      })()
    );
    frag.appendChild(row);
  }
  return frag;
}
