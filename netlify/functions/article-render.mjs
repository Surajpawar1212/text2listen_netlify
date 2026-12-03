function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function pageShell(title, content) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#ffffff">
  <meta name="robots" content="noindex,nofollow,noarchive">
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; background: #f7f8fb; color: #182235; font-family: Georgia, "Times New Roman", serif; }
    .topbar { min-height: 58px; padding: 11px max(4%, calc((100% - 860px)/2)); display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #fff; border-bottom: 1px solid #e9ecf2; font-family: system-ui, Arial, sans-serif; }
    .brand { color: #283348; font-weight: 800; font-size: 17px; text-decoration: none; }
    .brand span { color: #6258e8; }
    .toolbar { display: flex; gap: 8px; align-items: center; }
    .toolbar a, .toolbar button { border: 1px solid #e1e5ee; border-radius: 8px; background: #fff; color: #5146d5; padding: 9px 12px; font: 650 12px system-ui, Arial, sans-serif; cursor: pointer; text-decoration: none; }
    .toolbar a:hover, .toolbar button:hover { background: #f1f0ff; }
    main { width: min(92%, 780px); margin: 30px auto 60px; }
    article { background: #fff; border: 1px solid #eceef3; border-radius: 13px; padding: clamp(23px, 5vw, 48px); }
    article > header { margin: 0 0 25px; padding: 0 0 18px; border-bottom: 1px solid #edf0f4; }
    h1 { margin: 0; font-size: clamp(29px, 5vw, 40px); line-height: 1.25; letter-spacing: -.6px; overflow-wrap: anywhere; }
    .article-body { color: #293448; font-size: 19px; line-height: 1.9; overflow-wrap: anywhere; }
    .article-body p { margin: 0 0 1.35em; white-space: pre-wrap; }
    .article-body p:last-child { margin-bottom: 0; }
    .notice { background: #fff; border: 1px solid #eceef3; border-radius: 13px; padding: 24px; font: 15px/1.6 system-ui, Arial, sans-serif; }
    .notice a { color: #5146d5; }
    @media (max-width: 520px) {
      .topbar { padding: 11px 4%; }
      .toolbar { gap: 6px; }
      .toolbar a, .toolbar button { padding: 9px 10px; }
      main { margin-top: 18px; }
      article { border-radius: 9px; padding: 23px 19px; }
      .article-body { font-size: 18px; line-height: 1.85; }
    }
  </style>
</head>
<body>
  <div class="topbar">
    <a class="brand" href="/paste.html">Text<span>2Listen</span></a>
    ${content.toolbar ?? ""}
  </div>
  <main>${content.main}</main>
  ${content.script ?? ""}
</body>
</html>`;
}

export function renderArticlePage(record) {
  const title = (record.title || "My Reading").slice(0, 120);
  const normalizedText = String(record.text || "").replace(/\r\n?/gu, "\n").trim();
  const blocks = normalizedText.split(/\n\s*\n/u).map((part) => part.trim()).filter(Boolean);
  const paragraphs = (blocks.length ? blocks : [normalizedText])
    .map((part) => `<p>${escapeHtml(part)}</p>`)
    .join("\n");

  return pageShell(`${title} — Text2Listen`, {
    toolbar: `<nav class="toolbar" aria-label="Reading actions">
      <a href="/paste.html">← Edit</a>
      <button type="button" id="copyButton">Copy</button>
    </nav>`,
    main: `<article>
      <header><h1>${escapeHtml(title)}</h1></header>
      <div class="article-body" id="articleText">${paragraphs}</div>
    </article>`,
    script: `<script>
      document.getElementById("copyButton").addEventListener("click", async () => {
        const text = document.getElementById("articleText").innerText;
        const button = document.getElementById("copyButton");
        try {
          await navigator.clipboard.writeText(text);
          button.textContent = "Copied";
          window.setTimeout(() => { button.textContent = "Copy"; }, 1600);
        } catch (error) {
          button.textContent = "Unavailable";
        }
      });
    <\/script>`
  });
}

export function renderMessagePage(message, status = 404) {
  const headings = {
    400: "Could not submit text",
    404: "Text not found",
    410: "This reading link has expired",
    413: "Text is too large",
    500: "Something went wrong"
  };
  const heading = headings[status] || "Unable to open this page";
  return pageShell(`Text2Listen — ${heading}`, {
    main: `<section class="notice"><h1>${heading}</h1><p>${escapeHtml(message)}</p><p><a href="/paste.html">Paste text again</a></p></section>`
  });
}

export function htmlResponse(html, status = 200, method = "GET") {
  return new Response(method === "HEAD" ? null : html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "Pragma": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow, noarchive"
    }
  });
}
