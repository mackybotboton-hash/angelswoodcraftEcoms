// Owner Center Seller App entry point: Auth, Offline Banner, Bottom/Sidebar Icons & Router.
import { isSupabaseConfigured } from "../supabase-config.js";
import { getSupabase, getSettings } from "../data.js";
import { state, loadAllData, syncBrandChrome, startRouter, setDirty } from "./store.js";
import { svgIcon } from "./ui.js";
import { renderHomeView } from "./views/home.js";
import { renderProductsView } from "./views/products.js";
import { renderProductEditorView } from "./views/product-editor.js";
import {
  renderContentHub,
  renderCategoriesView,
  renderNavView,
  renderPagesListView,
  renderPageEditorView,
  renderJournalListView,
  renderJournalEditorView
} from "./views/content.js";
import {
  renderBrandHub,
  renderBrandLogoView,
  renderBrandContactView,
  renderBrandTaglineView,
  renderBrandAffiliateView
} from "./views/brand.js";
import { renderMeView } from "./views/me.js";

const offlineBanner = document.getElementById("offline-banner");
const configBanner = document.getElementById("config-banner");
const loginView = document.getElementById("login-view");
const appShell = document.getElementById("app-shell");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginError = document.getElementById("login-error");
const loginSubmit = document.getElementById("login-submit");

let supabaseClient = null;
let routerStarted = false;

function hydrateNavIcons() {
  document.querySelectorAll("#app-nav [data-icon]").forEach((slot) => {
    const iconName = slot.getAttribute("data-icon");
    slot.textContent = "";
    slot.appendChild(svgIcon(iconName, 22));
  });
}

function syncOfflineBanner() {
  if (!offlineBanner) return;
  offlineBanner.hidden = navigator.onLine !== false;
}

function friendlyAuthError(err) {
  const msg = (err && err.message) ? String(err.message) : "";
  if (/invalid login credentials/i.test(msg)) return "Incorrect email or password. Please try again.";
  if (/email not confirmed/i.test(msg)) return "Please confirm the owner email address in Supabase Auth.";
  return msg || "Sign-in failed. Please try again.";
}

function renderRoute(route, container) {
  switch (route.name) {
    case "home":
      renderHomeView(container);
      break;
    case "products":
      renderProductsView(container);
      break;
    case "product-editor":
      renderProductEditorView(container, route);
      break;
    case "content":
      renderContentHub(container);
      break;
    case "categories":
      renderCategoriesView(container);
      break;
    case "nav":
      renderNavView(container);
      break;
    case "pages":
      renderPagesListView(container);
      break;
    case "page-editor":
      renderPageEditorView(container, route);
      break;
    case "journal":
      renderJournalListView(container);
      break;
    case "journal-editor":
      renderJournalEditorView(container, route);
      break;
    case "brand":
      renderBrandHub(container);
      break;
    case "brand-logo":
      renderBrandLogoView(container);
      break;
    case "brand-contact":
      renderBrandContactView(container);
      break;
    case "brand-tagline":
      renderBrandTaglineView(container);
      break;
    case "brand-affiliate":
      renderBrandAffiliateView(container);
      break;
    case "me":
      renderMeView(container, {
        onLogout: async () => {
          if (supabaseClient) await supabaseClient.auth.signOut();
        }
      });
      break;
    default:
      renderHomeView(container);
      break;
  }
}

async function applySession(session) {
  if (session && session.user) {
    const alreadyActive = state.user && state.user.id === session.user.id && routerStarted;
    state.user = session.user;
    loginView.hidden = true;
    appShell.hidden = false;
    loginPassword.value = "";
    if (!routerStarted) {
      routerStarted = true;
      startRouter(renderRoute);
    }
    if (!alreadyActive) {
      await loadAllData({ forceRefresh: false });
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  } else {
    state.user = null;
    setDirty(false);
    appShell.hidden = true;
    loginView.hidden = false;
  }
}

async function boot() {
  hydrateNavIcons();
  syncOfflineBanner();
  window.addEventListener("online", syncOfflineBanner);
  window.addEventListener("offline", syncOfflineBanner);

  if (!isSupabaseConfigured()) {
    configBanner.hidden = false;
    loginView.hidden = false;
    loginSubmit.disabled = true;
    return;
  }

  getSettings().then((s) => {
    if (s) {
      state.settings = s;
      syncBrandChrome();
    }
  }).catch(() => {});

  supabaseClient = await getSupabase();
  const { data: sessionData } = await supabaseClient.auth.getSession();
  await applySession(sessionData ? sessionData.session : null);

  supabaseClient.auth.onAuthStateChange((_event, session) => {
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
      const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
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
}

boot();
