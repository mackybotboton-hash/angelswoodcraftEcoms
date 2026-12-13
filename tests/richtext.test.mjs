import assert from "node:assert";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { renderRichText, sanitizeHref, sanitizeImageSrc } = await import(
  pathToFileURL(path.join(process.cwd(), "richtext.js")).href
);

function createMockDoc() {
  function makeNode(nodeType, tagName = "") {
    return {
      nodeType,
      tagName,
      attrs: {},
      style: {},
      children: [],
      textContentValue: "",
      appendChild(ch) {
        if (ch.nodeType === 11) {
          ch.children.forEach((c) => this.appendChild(c));
          ch.children = [];
          return ch;
        }
        this.children.push(ch);
        return ch;
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
      },
      getAttribute(k) {
        return this.attrs[k];
      }
    };
  }
  return {
    createDocumentFragment: () => makeNode(11, "#fragment"),
    createElement: (tag) => makeNode(1, tag.toLowerCase()),
    createTextNode: (txt) => {
      const n = makeNode(3, "#text");
      n.textContentValue = String(txt);
      return n;
    }
  };
}

function collectElements(node, out = []) {
  for (const ch of node.children) {
    if (ch.nodeType === 1) out.push(ch);
    collectElements(ch, out);
  }
  return out;
}

function collectText(node) {
  if (node.nodeType === 3) return node.textContentValue;
  return node.children.map(collectText).join("");
}

const doc = createMockDoc();

// 1. Hostile inputs must NEVER create <script>, event handlers, or unsafe URLs
const hostileSamples = [
  `<script>alert(1)</script>`,
  `<img src=x onerror=alert(1)>`,
  `<svg onload=alert(1)>`,
  `[click me](javascript:alert(1))`,
  `[click me](JaVaScRiPt:alert(1))`,
  `[click me](java\tscript:alert(1))`,
  `[click me](data:text/html,<script>alert(1)</script>)`,
  `[click me](http://insecure.example.com)`,
  `[click me](//protocol-relative.example.com)`,
  `![alt](javascript:alert(1))`,
  `![alt](http://insecure.example.com/a.png)`,
  `![ ](https://cdn.example.com/no-alt.png)`,
  `![alt](https://cdn.example.com/a.png" onerror="alert(1))`,
  `**bold *nested [link](javascript:alert(1))* **`,
  `********deep********`
];

for (const sample of hostileSamples) {
  const frag = renderRichText(sample, doc);
  const els = collectElements(frag);
  for (const el of els) {
    assert.notStrictEqual(el.tagName, "script", `Script element leaked for: ${sample}`);
    assert.notStrictEqual(el.tagName, "svg", `SVG element leaked for: ${sample}`);
    assert.notStrictEqual(el.tagName, "a", `Unsafe link leaked for: ${sample}`);
    assert.notStrictEqual(el.tagName, "img", `Unsafe image leaked for: ${sample}`);
    for (const attr of Object.keys(el.attrs)) {
      assert(!/^on/i.test(attr), `Event handler attr ${attr} leaked for: ${sample}`);
    }
  }
}

// 2. Valid subset rendering
const md = [
  "# Angels Woodcraft",
  "",
  "## Crafted in Bretania",
  "",
  "### Magkuno Heritage",
  "",
  "Hand-carved **ironwood** with *natural* grain and **bold *nested* text**.",
  "Second line of same paragraph.",
  "",
  "> Carved to last generations.",
  "",
  "- Serving Trays",
  "- Cutting Boards",
  "",
  "1. Choose a piece",
  "2. Visit Shopee",
  "",
  "---",
  "",
  "[Visit Store](/p/visit-us) and [Shopee](https://shopee.ph/shop) or [Email](mailto:hi@angelswoodcraft.ph) or [Call](tel:+639171234567).",
  "",
  "![Feast Tray](https://cdn.example.com/tray.png)"
].join("\n");

const frag = renderRichText(md, doc);
const els = collectElements(frag);
const tags = els.map((e) => e.tagName);

assert(tags.includes("h1"), "h1 rendered");
assert(tags.includes("h2"), "h2 rendered");
assert(tags.includes("h3"), "h3 rendered");
assert(tags.includes("strong"), "bold rendered");
assert(tags.includes("em"), "italic rendered");
assert(tags.includes("br"), "soft line break rendered");
assert(tags.includes("blockquote"), "blockquote rendered");
assert(tags.includes("ul"), "ul rendered");
assert(tags.includes("ol"), "ol rendered");
assert(tags.includes("hr"), "hr rendered");

const links = els.filter((e) => e.tagName === "a");
assert.strictEqual(links.length, 4);
assert.strictEqual(links[0].getAttribute("href"), "/p/visit-us");
assert.strictEqual(links[0].getAttribute("target"), undefined);
assert.strictEqual(links[1].getAttribute("href"), "https://shopee.ph/shop");
assert.strictEqual(links[1].getAttribute("target"), "_blank");
assert.strictEqual(links[1].getAttribute("rel"), "noopener noreferrer");
assert.strictEqual(links[2].getAttribute("href"), "mailto:hi@angelswoodcraft.ph");
assert.strictEqual(links[3].getAttribute("href"), "tel:+639171234567");

const imgs = els.filter((e) => e.tagName === "img");
assert.strictEqual(imgs.length, 1);
assert.strictEqual(imgs[0].getAttribute("src"), "https://cdn.example.com/tray.png");
assert.strictEqual(imgs[0].getAttribute("alt"), "Feast Tray");
assert.strictEqual(imgs[0].getAttribute("loading"), "lazy");
assert.strictEqual(imgs[0].style.maxWidth, "100%");

// 3. Plain-text Our Story works cleanly
const plainStory = "Line one.\n\nLine two.";
const storyFrag = renderRichText(plainStory, doc);
assert.strictEqual(storyFrag.children.length, 2);
assert.strictEqual(collectText(storyFrag.children[0]), "Line one.");
assert.strictEqual(collectText(storyFrag.children[1]), "Line two.");

assert.strictEqual(sanitizeHref("javascript:alert(1)").ok, false);
assert.strictEqual(sanitizeImageSrc("http://a.com/x.png").ok, false);

console.log("ALL RICHTEXT SECURITY & RENDERING TESTS PASSED");
