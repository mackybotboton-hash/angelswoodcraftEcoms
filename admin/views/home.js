// Home Dashboard view: stats, marketplace clicks, top products, needs attention, quick actions.
import { renderBrandLockup } from "../../shared/chrome.js";
import { state, getProductClicks, loadAllData, navigate } from "../store.js";
import { el, svgIcon, fallbackThumbSvg, renderHomeSkeleton, summarizeProductLinks } from "../ui.js";

export function renderHomeView(container) {
  if (state.loading && !state.products.length) {
    container.appendChild(renderHomeSkeleton());
    return;
  }

  if (state.loadError && !state.products.length) {
    const errCard = el("div", { class: "empty-card" },
      el("h2", {}, "Could not load store data"),
      el("p", { class: "msg muted" }, state.loadError),
      el("button", {
        type: "button",
        class: "btn fill",
        style: "margin-top:14px;",
        onClick: async () => {
          container.textContent = "";
          container.appendChild(renderHomeSkeleton());
          await loadAllData({ forceRefresh: true });
          container.textContent = "";
          renderHomeView(container);
        }
      }, svgIcon("refresh", 18), "Retry")
    );
    container.appendChild(errCard);
    return;
  }

  const greet = el("div", { class: "home-greet" });
  const brandSlot = el("div", { class: "brand-lockup home-greet-brand" });
  renderBrandLockup(brandSlot, state.settings, { sizePx: 40 });
  const refreshBtn = el("button", {
    type: "button",
    class: "icon-btn",
    "aria-label": "Refresh data",
    onClick: async () => {
      await loadAllData({ forceRefresh: true });
      container.textContent = "";
      renderHomeView(container);
    }
  }, svgIcon("refresh", 20));
  greet.append(brandSlot, refreshBtn);
  container.appendChild(greet);

  container.appendChild(el("h1", { class: "screen-title", style: "margin-bottom:14px;" }, "Dashboard"));

  const totalProducts = state.products.length;
  const publishedCount = state.products.filter((p) => p.published !== false).length;
  const draftCount = totalProducts - publishedCount;
  let totalShopee = 0;
  let totalTiktok = 0;
  let totalLazada = 0;
  for (const p of state.products) {
    const c = getProductClicks(p.id);
    totalShopee += c.shopee;
    totalTiktok += c.tiktok;
    totalLazada += c.lazada;
  }
  const totalClicks = totalShopee + totalTiktok + totalLazada;

  const statGrid = el("div", { class: "stat-grid" });
  const addStat = (val, label) => {
    statGrid.appendChild(el("div", { class: "stat-card" },
      el("div", { class: "stat-val" }, String(val)),
      el("div", { class: "stat-label" }, label)
    ));
  };
  addStat(totalProducts, "Total products");
  addStat(publishedCount, "Published");
  addStat(draftCount, "Drafts");
  addStat(totalClicks, "Total clicks");
  container.appendChild(statGrid);

  /* Marketplace clicks */
  const mpCard = el("div", { class: "card" },
    el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Clicks by marketplace"))
  );
  const mpGrid = el("div", { class: "mp-stats-grid" });
  for (const [icon, label, num] of [
    ["shopee", "Shopee", totalShopee],
    ["tiktok", "TikTok", totalTiktok],
    ["lazada", "Lazada", totalLazada]
  ]) {
    mpGrid.appendChild(el("div", { class: "mp-stat-box" },
      el("div", { class: "mp-stat-top" }, svgIcon(icon, 16), el("span", {}, label)),
      el("div", { class: "mp-stat-num" }, String(num))
    ));
  }
  mpCard.appendChild(mpGrid);
  container.appendChild(mpCard);

  /* Quick actions */
  const qaCard = el("div", { class: "card" },
    el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Quick actions")),
    el("div", { class: "quick-actions" },
      el("a", { href: "#/products/new", class: "btn fill" }, svgIcon("plus", 18), "Add product"),
      el("a", { href: "/", target: "_blank", rel: "noopener noreferrer", class: "btn line" }, svgIcon("external", 17), "View live site"),
      el("a", { href: "#/content/pages/story", class: "btn line" }, svgIcon("file", 17), "Edit Our Story")
    )
  );
  container.appendChild(qaCard);

  /* Top 5 products by clicks */
  const ranked = [...state.products]
    .map((p) => ({ product: p, clicks: getProductClicks(p.id) }))
    .sort((a, b) => b.clicks.total - a.clicks.total || a.product.name.localeCompare(b.product.name))
    .slice(0, 5);

  const topCard = el("div", { class: "card" },
    el("div", { class: "card-head" }, el("h2", { class: "card-title" }, "Top products by clicks"))
  );
  if (!ranked.length) {
    topCard.appendChild(el("p", { class: "msg muted" }, "No products yet."));
  } else {
    const list = el("div", { class: "menu-list", style: "margin-bottom:0;" });
    ranked.forEach(({ product, clicks }, idx) => {
      const thumb = el("img", {
        class: "menu-row-thumb",
        alt: product.name,
        src: product.cutout_thumb_url || product.cutout_url || fallbackThumbSvg(product.slide || idx + 1)
      });
      thumb.addEventListener("error", () => { thumb.src = fallbackThumbSvg(product.slide || idx + 1); }, { once: true });
      const row = el("a", { href: `#/products/${encodeURIComponent(product.id)}`, class: "menu-row" },
        thumb,
        el("div", { class: "menu-row-text" },
          el("div", { class: "menu-row-title" }, product.name || "Untitled"),
          el("div", { class: "menu-row-sub" }, `S ${clicks.shopee} · T ${clicks.tiktok} · L ${clicks.lazada}`)
        ),
        el("span", { class: "status-chip hero" }, `${clicks.total} clicks`),
        svgIcon("chevron", 18)
      );
      list.appendChild(row);
    });
    topCard.appendChild(list);
  }
  container.appendChild(topCard);

  /* Needs attention */
  const attention = state.products
    .map((p) => {
      const missing = [];
      if (!p.cutout_url || !p.cutout_url.trim()) missing.push("image");
      if (!p.description || !p.description.trim()) missing.push("description");
      if (!p.category_id) missing.push("category");
      const linkInfo = summarizeProductLinks(p);
      if (linkInfo.count === 0) missing.push("no links");
      else if (linkInfo.count < 3) missing.push(`only ${linkInfo.count}/3 links`);
      return { product: p, missing };
    })
    .filter((entry) => entry.missing.length > 0);

  const attCard = el("div", { class: "card" },
    el("div", { class: "card-head" },
      el("h2", { class: "card-title" }, "Needs attention"),
      el("span", { class: `status-chip ${attention.length ? "warn" : "published"}` },
        attention.length ? `${attention.length} to polish` : "All good")
    )
  );
  if (!attention.length) {
    attCard.appendChild(el("p", { class: "msg ok", style: "margin:0;" }, "Every product has an image, description, category, and all 3 marketplace links."));
  } else {
    const list = el("div", { class: "menu-list", style: "margin-bottom:0;" });
    attention.slice(0, 8).forEach(({ product, missing }) => {
      list.appendChild(el("button", {
        type: "button",
        class: "menu-row",
        onClick: () => navigate(`#/products/${encodeURIComponent(product.id)}`)
      },
      el("span", { class: "menu-row-icon" }, svgIcon("alert", 19)),
      el("div", { class: "menu-row-text" },
        el("div", { class: "menu-row-title" }, product.name || "Untitled"),
        el("div", { class: "menu-row-sub" }, `Missing: ${missing.join(", ")}`)
      ),
      svgIcon("chevron", 18)
      ));
    });
    attCard.appendChild(list);
  }
  container.appendChild(attCard);
}
