import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

if (!/<script\\s+src=["']\\/app\\.js["'][^>]*defer[^>]*><\\/script>/i.test(html)) {
  throw new Error("The simulator must load its application code from /app.js with defer.");
}
if (/<script\\b(?![^>]*\\bsrc=)[^>]*>[\\s\\S]*?\\S[\\s\\S]*?<\\/script>/i.test(html)) {
  throw new Error("Unexpected inline JavaScript. Keep application code in app.js.");
}
new vm.Script(app, { filename: "app.js" });
for (const id of ["stocksMode","cryptoMode","watchlist","buyTab","sellTab","submitOrder","exportTrades","resetAccount"]) {
  if (!html.includes('id="' + id + '"')) throw new Error("Missing interactive control: " + id);
}
for (const handler of ['addEventListener("click"', 'addEventListener("input"', 'addEventListener("change"']) {
  if (!app.includes(handler)) throw new Error("Missing expected interaction handler: " + handler);
}
console.log("Validated external app.js syntax, script loading, and core interaction hooks.");
