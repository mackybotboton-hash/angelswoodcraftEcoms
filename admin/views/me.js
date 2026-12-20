// Me tab: account email, live site, refresh, logout, and app version.
import { APP_VERSION, state, setDirty, loadAllData, navigate } from "../store.js";
import { el, svgIcon, confirmSheet, showToast } from "../ui.js";

export function renderMeView(container, { onLogout } = {}) {
  container.appendChild(el("div", { class: "screen-head" }, el("h1", { class: "screen-title" }, "Account")));

  const email = (state.user && state.user.email) || "Owner account";
  container.appendChild(el("div", { class: "card" },
    el("div", { class: "menu-row", style: "padding:0;border:none;min-height:auto;cursor:default;" },
      el("span", { class: "menu-row-icon" }, svgIcon("me", 20)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, email),
        el("div", { class: "menu-row-sub" }, "Store owner · Full access")
      )
    )
  ));

  container.appendChild(el("div", { class: "menu-list" },
    el("a", { href: "/", target: "_blank", rel: "noopener noreferrer", class: "menu-row" },
      el("span", { class: "menu-row-icon" }, svgIcon("external", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, "View live site"),
        el("div", { class: "menu-row-sub" }, "Opens storefront in a new tab")
      ),
      svgIcon("chevron", 18)
    ),
    el("button", {
      type: "button",
      class: "menu-row",
      onClick: async () => {
        await loadAllData({ forceRefresh: true });
        showToast("Store data refreshed.", { type: "ok" });
        navigate("#/home");
      }
    },
    el("span", { class: "menu-row-icon" }, svgIcon("refresh", 19)),
    el("div", { class: "menu-row-text" },
      el("div", { class: "menu-row-title" }, "Refresh data"),
      el("div", { class: "menu-row-sub" }, "Pull latest products, links, and clicks")
    ),
    svgIcon("chevron", 18)
    )
  ));

  container.appendChild(el("button", {
    type: "button",
    class: "btn danger full",
    onClick: async () => {
      if (state.dirty) {
        const ok = await confirmSheet({
          title: "Discard unsaved changes?",
          message: "Logging out will clear any unsaved edits in this tab.",
          confirmLabel: "Log out",
          danger: true
        });
        if (!ok) return;
        setDirty(false);
      }
      if (onLogout) onLogout();
    }
  }, svgIcon("logout", 18), "Log out"));

  container.appendChild(el("p", { class: "hint", style: "text-align:center;margin-top:20px;" }, `Owner Center · Version ${APP_VERSION}`));
}
