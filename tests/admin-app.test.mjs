import assert from "node:assert";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = process.cwd();
const PORT_HOST = "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8"
};

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(path.relative(ROOT, full).replace(/\\/g, "/"));
  }
  return out;
}

// ==================== 1. STATIC SECURITY & ARCHITECTURE CHECKS ====================
function runStaticChecks() {
  const adminHtml = read("admin/index.html");
  assert(adminHtml.includes('<meta name="robots" content="noindex">'), "admin/index.html must include noindex");
  assert(adminHtml.includes("viewport-fit=cover"), "admin/index.html must support safe areas (viewport-fit=cover)");
  assert(adminHtml.includes('href="/shared/site.css"'), "admin/index.html must load shared brand tokens");
  assert(adminHtml.includes('href="/admin/admin.css"'), "admin/index.html must load admin.css");

  // Old top-tab markup MUST NOT remain
  assert(!/class="tabs"/.test(adminHtml), "Old top tab bar markup (class=\"tabs\") must be removed");
  assert(!/data-tab=/.test(adminHtml), "Old data-tab attributes must be removed");
  assert(!/id="panel-products"/.test(adminHtml), "Old panel-products markup must be removed");

  // All 5 bottom/sidebar nav items must exist
  for (const tab of ["home", "products", "content", "brand", "me"]) {
    assert(adminHtml.includes(`data-nav="${tab}"`), `Missing nav tab: ${tab}`);
    assert(adminHtml.includes(`href="#/${tab}"`), `Missing hash route link: #/${tab}`);
  }
  assert(adminHtml.includes('id="nav-drafts-badge"'), "Missing drafts badge on Products tab");

  // CSS quality checks
  const adminCss = read("admin/admin.css");
  assert(/\.input[\s\S]*?font-size:\s*16px/.test(adminCss), "Inputs must be 16px to prevent iOS zoom");
  assert(adminCss.includes("@media (min-width: 1024px)"), "Desktop sidebar breakpoint >= 1024px missing");
  assert(adminCss.includes("env(safe-area-inset-bottom"), "Bottom nav safe-area padding missing");
  assert(adminCss.includes("prefers-reduced-motion: reduce"), "Reduced-motion rule missing");

  // Scan ALL JS files inside admin/ for unsafe HTML injection, signUp, password logging, service_role
  const adminJsFiles = walkFiles(path.join(ROOT, "admin")).filter((f) => f.endsWith(".js"));
  assert(adminJsFiles.length >= 6, `Expected modular admin JS files, found ${adminJsFiles.length}`);
  for (const rel of adminJsFiles) {
    const src = read(rel);
    assert(!src.includes("innerHTML"), `${rel} must NEVER use innerHTML`);
    assert(!src.includes("outerHTML"), `${rel} must NEVER use outerHTML`);
    assert(!src.includes("insertAdjacentHTML"), `${rel} must NEVER use insertAdjacentHTML`);
    assert(!/\bsignUp\b/.test(src), `${rel} must NEVER include signUp`);
    assert(!src.includes("service_role"), `${rel} must NEVER mention service_role`);
    assert(!/console\.(log|info|debug|warn|error)\([^)]*password/i.test(src), `${rel} must NEVER log password`);
  }

  // Required feature markers across views
  assert(read("admin/views/home.js").includes("Top products by clicks"), "Home missing Top products");
  assert(read("admin/views/home.js").includes("Needs attention"), "Home missing Needs attention");
  assert(read("admin/views/products.js").includes("Generate thumbnails for existing products"), "Products missing thumbnail backfill");
  assert(read("admin/views/product-editor.js").includes("Listing quality"), "Product editor missing Listing quality card");
  assert(read("admin/views/product-editor.js").includes("Restore unsaved changes?"), "Product editor missing local draft restore");
  assert(read("admin/views/product-editor.js").includes("Transparent PNG works best for the hero"), "Product editor missing PNG hint");
  assert(read("admin/views/brand.js").includes("Dark brown header") && read("admin/views/brand.js").includes("Cream background"), "Brand view missing 3-swatch logo preview");
  assert(read("admin/views/content.js").includes("renderRichText") === false && read("admin/ui.js").includes("renderRichText"), "Rich-text preview must use shared renderRichText");

  console.log(`STATIC ADMIN APP CHECKS PASSED (${adminJsFiles.length} admin JS modules verified)`);
}

// ==================== 2. HEADLESS BROWSER CHECKS ====================
function findBrowserBinary() {
  const candidates = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
  ];
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const clean = (req.url || "/").split("?")[0];
      let target = path.join(ROOT, clean);
      if (clean === "/admin" || clean === "/admin/") target = path.join(ROOT, "admin", "index.html");
      else if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, "index.html");
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(target).pipe(res);
    });
    server.listen(0, PORT_HOST, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://${PORT_HOST}:${port}` });
    });
  });
}

function connectCdp(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const consoleErrors = [];

    ws.addEventListener("open", () => {
      resolve({
        consoleErrors,
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          try { ws.close(); } catch {}
        }
      });
    });

    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.method === "Runtime.exceptionThrown") {
        consoleErrors.push(msg.params.exceptionDetails?.text || "Runtime exception");
      }
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || "CDP error"));
        else res(msg.result);
      }
    });

    ws.addEventListener("error", (err) => reject(err));
  });
}

async function launchBrowser() {
  const bin = findBrowserBinary();
  if (!bin) throw new Error("No Chrome/Edge binary found.");
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-admin-cdp-"));
  const proc = spawn(
    bin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank"
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const wsEndpoint = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Timed out waiting for DevTools WebSocket")), 10000);
    let log = "";
    const onData = (chunk) => {
      log += chunk.toString();
      const m = /DevTools listening on (ws:\/\/[^\r\n]+)/.exec(log);
      if (m) {
        clearTimeout(timeout);
        resolve(m[1]);
      }
    };
    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
    proc.on("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Browser exited (${code}): ${log.slice(0, 300)}`));
    });
  });

  const browserCdp = await connectCdp(wsEndpoint);
  const { targetInfos } = await browserCdp.send("Target.getTargets");
  let pageTarget = targetInfos.find((t) => t.type === "page");
  if (!pageTarget) {
    const created = await browserCdp.send("Target.createTarget", { url: "about:blank" });
    pageTarget = { targetId: created.targetId };
  }
  const pageCdp = await connectCdp(wsEndpoint.replace(/\/devtools\/browser\/.*$/, `/devtools/page/${pageTarget.targetId}`));
  await pageCdp.send("Page.enable");
  await pageCdp.send("Runtime.enable");
  return {
    pageCdp,
    async cleanup() {
      pageCdp.close();
      browserCdp.close();
      try { proc.kill("SIGKILL"); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
  };
}

async function runBrowserChecks() {
  const { server, baseUrl } = await startStaticServer();
  let browser = null;
  try {
    browser = await launchBrowser();
    const { pageCdp } = browser;

    for (const vp of [
      { label: "mobile", width: 390, height: 844, mobile: true },
      { label: "desktop", width: 1280, height: 800, mobile: false }
    ]) {
      await pageCdp.send("Emulation.setDeviceMetricsOverride", {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile
      });
      await pageCdp.send("Page.navigate", { url: `${baseUrl}/admin/` });
      await pageCdp.send("Runtime.evaluate", {
        expression: `new Promise((r) => { const s = Date.now(); (function c() { if (!document.getElementById("login-view").hidden || Date.now()-s > 6000) return setTimeout(() => r(true), 120); setTimeout(c, 80); })(); })`,
        awaitPromise: true
      });

      const res = (await pageCdp.send("Runtime.evaluate", {
        expression: `(() => {
          const email = document.getElementById("login-email");
          const btn = document.getElementById("login-submit");
          const nav = document.getElementById("app-nav");
          const shell = document.getElementById("app-shell");
          const login = document.getElementById("login-view");
          // Temporarily reveal app-shell to verify responsive nav layout (bottom bar vs sidebar) without bypassing auth
          const prevShellHidden = shell.hidden;
          const prevLoginHidden = login.hidden;
          login.hidden = true;
          shell.hidden = false;
          void shell.offsetWidth;
          const navSt = getComputedStyle(nav);
          const navRect = nav.getBoundingClientRect();
          const shellSt = getComputedStyle(shell);
          const shellDisplay = shellSt.display;
          const navPosition = navSt.position;
          const dbg = { innerW: window.innerWidth, shellHiddenNow: shell.hidden, sheets: document.styleSheets.length };
          const navItems = [...nav.querySelectorAll(".nav-item")].map((a) => ({
            text: a.textContent.trim(),
            h: a.getBoundingClientRect().height
          }));
          const emailFs = parseFloat(getComputedStyle(email).fontSize);
          const btnH = btn.getBoundingClientRect().height;
          const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
          shell.hidden = prevShellHidden;
          login.hidden = prevLoginHidden;
          return {
            navPosition,
            navWidth: navRect.width,
            navHeight: navRect.height,
            navBottom: navRect.bottom,
            innerHeight: window.innerHeight,
            shellDisplay,
            dbg,
            navItemCount: navItems.length,
            minNavH: Math.min(...navItems.map((n) => n.h)),
            emailFs,
            btnH,
            overflow,
            hasExceptions: false
          };
        })()`,
        returnByValue: true
      })).result.value;

      assert(!res.overflow, `${vp.label}: horizontal overflow detected`);
      assert(res.emailFs >= 16, `${vp.label}: email input font-size ${res.emailFs} < 16px`);
      assert.strictEqual(res.navItemCount, 5, `${vp.label}: expected 5 nav tabs`);
      assert(res.minNavH >= 44, `${vp.label}: nav item tap target ${res.minNavH} < 44px`);
      if (vp.width < 1024) {
        assert.strictEqual(res.navPosition, "fixed", `${vp.label}: bottom tab bar must be position:fixed`);
        assert(Math.abs(res.navBottom - res.innerHeight) <= 2, `${vp.label}: bottom tab bar must dock at bottom`);
      } else {
        assert.strictEqual(res.shellDisplay, "grid", `${vp.label}: desktop shell must use sidebar grid (dbg=${JSON.stringify(res.dbg)}, navPos=${res.navPosition}, navW=${res.navWidth})`);
        assert(res.navWidth >= 220 && res.navWidth <= 280, `${vp.label}: expected left sidebar width ~248px, got ${res.navWidth}`);
      }
    }

    assert.strictEqual(pageCdp.consoleErrors.length, 0, `Admin runtime errors: ${pageCdp.consoleErrors.join("; ")}`);
    console.log("ALL LIVE ADMIN APP CHECKS PASSED (mobile 390x844 + desktop 1280x800)");
  } finally {
    if (browser) await browser.cleanup();
    server.close();
  }
}

async function run() {
  runStaticChecks();
  await runBrowserChecks();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
