import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8"
};
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    const relative = decodeURIComponent(pathname === "/" ? "/index.html" : pathname);
    const file = resolve(root, "." + relative);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
});

await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const address = server.address();
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));

try {
  await page.goto("http://127.0.0.1:" + address.port, { waitUntil: "networkidle" });
  await page.locator("#cryptoMode").click();
  await page.locator('#watchlist [data-symbol="BTC"]').click();
  await page.locator("#shares").fill("0.01");
  await page.locator("#submitOrder").click();
  await page.waitForFunction(() => document.querySelector("#orderMessage")?.textContent.includes("Market buy filled in simulation."));
  assert.match(await page.locator("#positions").textContent(), /BTC/);

  await page.locator("#sellTab").click();
  await page.locator("#shares").fill("0.005");
  await page.locator("#submitOrder").click();
  await page.waitForFunction(() => document.querySelector("#orderMessage")?.textContent.includes("Market sell filled in simulation."));
  assert.match(await page.locator("#positions").textContent(), /BTC/);

  await page.locator("#watchlist [data-symbol=\"PEPE\"]").waitFor();
  await page.locator("#stocksMode").click();
  await page.locator('#watchlist [data-symbol="AAPL"]').waitFor();
  await page.locator("#cryptoMode").click();
  await page.locator("#watchlist [data-symbol=\"BONK\"]").waitFor();

  assert.deepEqual(pageErrors, [], "The page must not throw runtime errors during interaction.");
  console.log("Day Trading browser interaction checks passed: crypto selection, fractional buy/sell, meme coins, and stock/crypto switching.");
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
