import { access } from "node:fs/promises";

const required = [
  "public/index.html",
  "public/paste.html",
  "netlify/functions/articles.mjs",
  "netlify/functions/article-core.mjs",
  "netlify/functions/article-render.mjs",
  "netlify/functions/cleanup.mjs"
];

for (const file of required) await access(new URL(`../${file}`, import.meta.url));
console.log("Text2Listen files checked. Netlify can now bundle the functions.");
