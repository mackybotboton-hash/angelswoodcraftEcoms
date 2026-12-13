const MAX_INLINE_DEPTH = 4;

export function sanitizeHref(raw) {
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!url || url.length >= 2048) {
    return { ok: false, href: "", external: false };
  }
  if (/[\u0000-\u0020\u007f"'<>]/.test(url)) {
    return { ok: false, href: "", external: false };
  }
  if (/^(javascript|data|vbscript):/i.test(url)) {
    return { ok: false, href: "", external: false };
  }

  if (url.startsWith("/")) {
    if (url.startsWith("//") || url.length >= 512) {
      return { ok: false, href: "", external: false };
    }
    return { ok: true, href: url, external: false };
  }

  if (/^mailto:/i.test(url)) {
    if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(url)) {
      return { ok: true, href: url, external: false };
    }
    return { ok: false, href: "", external: false };
  }

  if (/^tel:/i.test(url)) {
    if (/^tel:[+0-9().-]{3,32}$/i.test(url)) {
      return { ok: true, href: url, external: false };
    }
    return { ok: false, href: "", external: false };
  }

  if (!/^https:\/\//i.test(url)) {
    return { ok: false, href: "", external: false };
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") {
      return { ok: false, href: "", external: false };
    }
    return {
      ok: true,
      href: url.replace(/^https:\/\//i, "https://"),
      external: true
    };
  } catch {
    return { ok: false, href: "", external: false };
  }
}

export function sanitizeImageSrc(raw) {
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!url || url.length >= 2048) {
    return { ok: false, src: "" };
  }
  if (/[\u0000-\u0020\u007f"'<>]/.test(url)) {
    return { ok: false, src: "" };
  }
  if (!/^https:\/\//i.test(url)) {
    return { ok: false, src: "" };
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") {
      return { ok: false, src: "" };
    }
    return { ok: true, src: url.replace(/^https:\/\//i, "https://") };
  } catch {
    return { ok: false, src: "" };
  }
}

function appendText(parent, text, doc) {
  if (!text) return;
  parent.appendChild(doc.createTextNode(text));
}

function findClosingDelimiter(str, start, delim) {
  let idx = start;
  while (idx < str.length) {
    if (str[idx] === "\\") {
      idx += 2;
      continue;
    }
    if (str.startsWith(delim, idx)) {
      if (delim === "*" && str.startsWith("**", idx)) {
        const after = str.indexOf("**", idx + 2);
        if (after !== -1) {
          idx = after + 2;
          continue;
        }
      }
      return idx;
    }
    idx += 1;
  }
  return -1;
}

function renderInlineInto(parent, text, doc, options = { allowLinks: true, depth: 0 }) {
  const depth = options.depth || 0;
  if (!text) return;
  if (depth >= MAX_INLINE_DEPTH) {
    appendText(parent, text, doc);
    return;
  }

  let buf = "";
  let i = 0;

  const flush = () => {
    if (buf) {
      appendText(parent, buf, doc);
      buf = "";
    }
  };

  while (i < text.length) {
    if (text[i] === "\\" && i + 1 < text.length) {
      buf += text[i + 1];
      i += 2;
      continue;
    }

    // Image: ![alt](https://...)
    if (text[i] === "!" && text[i + 1] === "[") {
      const closeBracket = text.indexOf("]", i + 2);
      if (closeBracket !== -1 && text[closeBracket + 1] === "(") {
        const closeParen = text.indexOf(")", closeBracket + 2);
        if (closeParen !== -1) {
          const alt = text.slice(i + 2, closeBracket).trim();
          const rawSrc = text.slice(closeBracket + 2, closeParen);
          const safeImg = sanitizeImageSrc(rawSrc);
          if (alt && safeImg.ok) {
            flush();
            const img = doc.createElement("img");
            img.setAttribute("src", safeImg.src);
            img.setAttribute("alt", alt);
            img.setAttribute("loading", "lazy");
            img.style.maxWidth = "100%";
            img.style.height = "auto";
            parent.appendChild(img);
            i = closeParen + 1;
            continue;
          }
          // Hostile or invalid image: render as plain text
          buf += text.slice(i, closeParen + 1);
          i = closeParen + 1;
          continue;
        }
      }
    }

    // Link: [label](url)
    if (options.allowLinks && text[i] === "[") {
      const closeBracket = text.indexOf("]", i + 1);
      if (closeBracket !== -1 && text[closeBracket + 1] === "(") {
        const closeParen = text.indexOf(")", closeBracket + 2);
        if (closeParen !== -1) {
          const label = text.slice(i + 1, closeBracket);
          const rawUrl = text.slice(closeBracket + 2, closeParen);
          const safeLink = sanitizeHref(rawUrl);
          if (label && safeLink.ok) {
            flush();
            const a = doc.createElement("a");
            a.setAttribute("href", safeLink.href);
            if (safeLink.external) {
              a.setAttribute("target", "_blank");
              a.setAttribute("rel", "noopener noreferrer");
            }
            renderInlineInto(a, label, doc, { allowLinks: false, depth: depth + 1 });
            parent.appendChild(a);
            i = closeParen + 1;
            continue;
          }
          // Disallowed URL scheme (e.g., javascript:, data:, http://): literal plain text
          buf += text.slice(i, closeParen + 1);
          i = closeParen + 1;
          continue;
        }
      }
    }

    // Bold: **text**
    if (text.startsWith("**", i)) {
      const end = findClosingDelimiter(text, i + 2, "**");
      if (end > i + 2) {
        flush();
        const strong = doc.createElement("strong");
        renderInlineInto(strong, text.slice(i + 2, end), doc, { ...options, depth: depth + 1 });
        parent.appendChild(strong);
        i = end + 2;
        continue;
      }
    }

    // Italic: *text*
    if (text[i] === "*" && !text.startsWith("**", i)) {
      const end = findClosingDelimiter(text, i + 1, "*");
      if (end > i + 1) {
        flush();
        const em = doc.createElement("em");
        renderInlineInto(em, text.slice(i + 1, end), doc, { ...options, depth: depth + 1 });
        parent.appendChild(em);
        i = end + 1;
        continue;
      }
    }

    buf += text[i];
    i += 1;
  }

  flush();
}

export function renderRichText(markdown, doc = globalThis.document) {
  const frag = doc.createDocumentFragment();
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*-{3,}\s*$/.test(line)) {
      frag.appendChild(doc.createElement("hr"));
      i += 1;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = /^\s*(#{1,3})\s+(.+?)\s*$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const h = doc.createElement(`h${level}`);
      renderInlineInto(h, headingMatch[2], doc, { allowLinks: true, depth: 0 });
      frag.appendChild(h);
      i += 1;
      continue;
    }

    // Blockquote (> ...)
    if (/^\s*>/.test(line)) {
      const bq = doc.createElement("blockquote");
      const qLines = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        qLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      const p = doc.createElement("p");
      qLines.forEach((ql, idx) => {
        if (idx > 0) p.appendChild(doc.createElement("br"));
        renderInlineInto(p, ql, doc, { allowLinks: true, depth: 0 });
      });
      bq.appendChild(p);
      frag.appendChild(bq);
      continue;
    }

    // Bullet list (- or *)
    if (/^\s*[-*]\s+/.test(line)) {
      const ul = doc.createElement("ul");
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*[-*]\s+/, "");
        const li = doc.createElement("li");
        renderInlineInto(li, itemText, doc, { allowLinks: true, depth: 0 });
        ul.appendChild(li);
        i += 1;
      }
      frag.appendChild(ul);
      continue;
    }

    // Numbered list (1. ...)
    if (/^\s*\d+\.\s+/.test(line)) {
      const ol = doc.createElement("ol");
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*\d+\.\s+/, "");
        const li = doc.createElement("li");
        renderInlineInto(li, itemText, doc, { allowLinks: true, depth: 0 });
        ol.appendChild(li);
        i += 1;
      }
      frag.appendChild(ol);
      continue;
    }

    // Paragraph (coalesce consecutive non-special lines)
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*-{3,}\s*$/.test(lines[i]) &&
      !/^\s*#{1,3}\s+/.test(lines[i]) &&
      !/^\s*>/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      pLines.push(lines[i]);
      i += 1;
    }

    const p = doc.createElement("p");
    pLines.forEach((pl, idx) => {
      if (idx > 0) p.appendChild(doc.createElement("br"));
      renderInlineInto(p, pl, doc, { allowLinks: true, depth: 0 });
    });
    frag.appendChild(p);
  }

  return frag;
}
