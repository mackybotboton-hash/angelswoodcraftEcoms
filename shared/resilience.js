// Shared in-app browser & first-visit resilience helpers (plain-text DOM only).

const RELOAD_FLAG_KEY = "aw_auto_reloaded";
let installed = false;

export function showRecoveryBanner(message = "Something went wrong. Tap to reload") {
  if (typeof document === "undefined" || !document.body) return;
  let banner = typeof document.getElementById === "function"
    ? document.getElementById("recovery-banner")
    : null;

  if (banner) {
    const txt = banner.querySelector(".recovery-banner-text");
    if (txt) txt.textContent = String(message || "Something went wrong. Tap to reload");
    banner.hidden = false;
    return;
  }

  banner = document.createElement("div");
  banner.id = "recovery-banner";
  banner.className = "recovery-banner";
  banner.setAttribute("role", "alert");
  banner.setAttribute("aria-live", "assertive");

  const text = document.createElement("span");
  text.className = "recovery-banner-text";
  text.textContent = String(message || "Something went wrong. Tap to reload");

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "recovery-banner-btn";
  btn.textContent = "Tap to reload";
  btn.addEventListener("click", () => {
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(RELOAD_FLAG_KEY);
      }
    } catch {
      // Ignore storage errors in restricted WebViews.
    }
    try {
      window.location.reload();
    } catch {
      window.location.href = window.location.href;
    }
  });

  banner.append(text, btn);
  document.body.appendChild(banner);
}

export function handleFatalError() {
  let alreadyReloaded = false;
  let canPersist = false;
  try {
    if (typeof sessionStorage !== "undefined") {
      alreadyReloaded = sessionStorage.getItem(RELOAD_FLAG_KEY) === "1";
      canPersist = true;
    }
  } catch {
    canPersist = false;
  }

  if (canPersist && !alreadyReloaded) {
    try {
      sessionStorage.setItem(RELOAD_FLAG_KEY, "1");
      if (typeof window !== "undefined" && window.location && typeof window.location.reload === "function") {
        window.location.reload();
        return;
      }
    } catch {
      // Fall through to recovery banner if reload or storage write fails.
    }
  }

  showRecoveryBanner("Something went wrong. Tap to reload");
}

function isBenignErrorEvent(event) {
  if (!event) return true;
  const msg = String(event.message || "");
  if (/ResizeObserver loop/i.test(msg)) return true;
  // Non-runtime resource load errors (e.g. failed <img>, <link>, <script>) are handled locally.
  const target = event.target;
  if (
    target &&
    target !== window &&
    !event.error &&
    typeof target.tagName === "string" &&
    ["IMG", "LINK", "SCRIPT", "SOURCE", "AUDIO", "VIDEO"].includes(target.tagName.toUpperCase())
  ) {
    return true;
  }
  return false;
}

export function initResilience() {
  if (installed || typeof window === "undefined" || typeof window.addEventListener !== "function") {
    return;
  }
  installed = true;

  window.addEventListener("error", (event) => {
    if (isBenignErrorEvent(event)) return;
    handleFatalError(event.error || event.message);
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event && event.reason;
    const msg = reason && reason.message ? String(reason.message) : String(reason || "");
    if (/AbortError|aborted/i.test(msg)) return;
    handleFatalError(reason);
  });
}

export function renderInlineFallback(target, message = "Something went wrong. Tap to reload") {
  if (!target || typeof document === "undefined") return;
  target.textContent = "";
  const box = document.createElement("div");
  box.className = "empty-state";
  const p = document.createElement("p");
  p.className = "page-lead";
  p.style.margin = "0 auto";
  p.textContent = String(message || "Something went wrong. Tap to reload");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-pill fill";
  btn.style.marginTop = "16px";
  btn.textContent = "Tap to reload";
  btn.addEventListener("click", () => {
    try {
      if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(RELOAD_FLAG_KEY);
    } catch {}
    window.location.reload();
  });
  box.append(p, btn);
  target.appendChild(box);
}

export function runSafeInit(fn, { fallbackTarget = null, fallbackMessage = "Something went wrong. Tap to reload" } = {}) {
  initResilience();
  try {
    const result = fn();
    if (result && typeof result.then === "function") {
      result.catch(() => {
        if (fallbackTarget) renderInlineFallback(fallbackTarget, fallbackMessage);
        showRecoveryBanner(fallbackMessage);
      });
    }
  } catch {
    if (fallbackTarget) renderInlineFallback(fallbackTarget, fallbackMessage);
    showRecoveryBanner(fallbackMessage);
  }
}
