import { getStore } from "@netlify/blobs";
import { createArticleHandler } from "./article-core.mjs";

export default createArticleHandler(getStore);

// POST /api/articles saves text; GET /read/:id returns the complete article HTML.
export const config = {
  path: ["/api/health", "/api/articles", "/read/:id"]
};
