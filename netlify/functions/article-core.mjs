import { htmlResponse, renderArticlePage, renderMessagePage } from "./article-render.mjs";

const STORE_NAME = "text2listen-articles";
const MAX_TEXT_BYTES = 300_000;
const ARTICLE_TTL_MS = 24 * 60 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export function createArticleHandler(getStore) {
  return async function articleHandler(request, context = {}) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    try {
      const store = getStore({ name: STORE_NAME, consistency: "strong" });

      if (method === "GET" && url.pathname === "/api/health") {
        await store.get("__text2listen_health_check__", { type: "text", consistency: "strong" });
        return Response.json(
          { ok: true, service: "Text2Listen", storage: "available" },
          { headers: { "Cache-Control": "no-store" } }
        );
      }

      if (method === "POST" && url.pathname === "/api/articles") {
        let form;
        try {
          form = await request.formData();
        } catch {
          return htmlResponse(renderMessagePage("The submitted form could not be read. Please try again.", 400), 400);
        }

        const text = String(form.get("text") ?? "").trim();
        const title = String(form.get("title") ?? "").trim().slice(0, 120) || "My Reading";

        if (!text) {
          return htmlResponse(renderMessagePage("Paste some text before continuing.", 400), 400);
        }

        const byteLength = new TextEncoder().encode(text).byteLength;
        if (byteLength > MAX_TEXT_BYTES) {
          return htmlResponse(renderMessagePage("This text is too large. Please shorten it and try again.", 413), 413);
        }

        const id = crypto.randomUUID();
        const now = Date.now();
        await store.setJSON(id, {
          title,
          text,
          createdAt: now,
          expiresAt: now + ARTICLE_TTL_MS
        }, { onlyIfNew: true });

        return new Response(null, {
          status: 303,
          headers: {
            "Location": `/read/${id}`,
            "Cache-Control": "no-store"
          }
        });
      }

      if ((method === "GET" || method === "HEAD") && url.pathname.startsWith("/read/")) {
        const id = String(context.params?.id ?? "");
        if (!UUID_PATTERN.test(id)) {
          return htmlResponse(renderMessagePage("This reading link is not valid."), 404, method);
        }

        const record = await store.get(id, { type: "json" });
        if (!record) {
          return htmlResponse(renderMessagePage("The text may have been removed or the link may be incorrect."), 404, method);
        }

        if (!Number.isFinite(record.expiresAt) || Date.now() >= record.expiresAt) {
          await store.delete(id);
          return htmlResponse(renderMessagePage("This temporary reading link is no longer available. Paste your text again to create a new one.", 410), 410, method);
        }

        return htmlResponse(renderArticlePage(record), 200, method);
      }

      return new Response("Method not allowed", {
        status: 405,
        headers: { "Allow": "GET, HEAD, POST", "Content-Type": "text/plain; charset=utf-8" }
      });
    } catch (error) {
      console.error("Text2Listen article function failed:", error);
      return htmlResponse(renderMessagePage("The reading page could not be created right now. Please try again later.", 500), 500, method);
    }
  };
}
