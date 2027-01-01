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

async function assertIndicativeQuote(asset, precision) {
  const quote = await page.evaluate(() => ({
    asset: document.querySelector("#selectedSymbol").textContent,
    values: ["quoteBid", "quoteAsk", "quoteSpread"].map(id => document.getElementById(id).textContent)
  }));
  assert.equal(quote.asset, asset);
  const pattern = new RegExp("^\\$\\d+\\.\\d{" + precision + "}$");
  for (const value of quote.values) assert.match(value, pattern, "Quote should use the asset's display precision.");
  const [bid, ask, spread] = quote.values.map(value => BigInt(value.slice(1).replace(".", "")));
  assert.ok(bid >= 0n && ask > bid, "Indicative ask must exceed the non-negative bid.");
  assert.equal(ask - bid, spread, "Displayed spread must equal displayed ask minus bid.");
}

try {
  await page.goto("http://127.0.0.1:" + address.port, { waitUntil: "networkidle" });
  await assertIndicativeQuote("AAPL", 2);
  await page.locator("#cryptoMode").click();
  await page.locator('#watchlist [data-symbol="SHIB"]').click();
  await assertIndicativeQuote("SHIB", 8);
  await page.locator('#watchlist [data-symbol="BTC"]').click();
  await assertIndicativeQuote("BTC", 2);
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
  await page.locator("#watchlistSearch").fill("microsoft");
  assert.equal(await page.locator("#watchlist [data-symbol]").count(),1,"Watchlist search should filter by company name.");
  assert.equal(await page.locator("#watchlist [data-symbol]").getAttribute("data-symbol"),"MSFT");
  await page.locator("#watchlistSearch").fill("not-a-real-asset");
  assert.match(await page.locator("#watchlist").textContent(),/No assets match/,"An empty search should explain that no assets match.");
  await page.locator("#watchlistSearch").fill("");
  await page.locator('#watchlist [data-symbol="AAPL"]').click();
  await page.locator("#alertPrice").fill("0.01");
  await page.locator("#addPriceAlert").click();
  await page.waitForFunction(()=>document.querySelector("#priceAlerts")?.textContent.includes("AAPL"));
  await page.waitForFunction(()=>document.querySelector("#priceAlerts")?.textContent.includes("Triggered"),null,{timeout:3000});
  assert.equal(await page.locator("#priceAlerts [data-remove-alert]").count(),1,"A triggered alert should remain visible until removed.");
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await page.locator("#priceAlerts [data-remove-alert]").count(),1,"Price alerts should persist after reload.");
  await page.locator("#priceAlerts [data-remove-alert]").click();
  assert.match(await page.locator("#priceAlerts").textContent(),/No price alerts yet/,"Removing an alert should update the saved list.");
  await page.locator("#cryptoMode").click();
  await page.locator("#watchlist [data-symbol=\"BONK\"]").waitFor();

  const btcPrice = await page.locator('#watchlist [data-symbol="BTC"] .stock-price').textContent();
  await page.evaluate(() => Object.defineProperty(document, "hidden", { configurable: true, value: true }));
  await page.waitForTimeout(1100);
  assert.equal(await page.locator('#watchlist [data-symbol="BTC"] .stock-price').textContent(), btcPrice,
    "The simulated market must pause while the page is hidden.");
  await page.evaluate(() => Object.defineProperty(document, "hidden", { configurable: true, value: false }));
  await page.waitForTimeout(1100);
  assert.notEqual(await page.locator('#watchlist [data-symbol="BTC"] .stock-price').textContent(), btcPrice,
    "The simulated market must resume after the page becomes visible.");

  assert.deepEqual(pageErrors, [], "The page must not throw runtime errors during interaction.");

  const recoveryPage=await browser.newPage();
  const recoveryErrors=[];
  recoveryPage.on("pageerror",error=>recoveryErrors.push(error.message));
  await recoveryPage.addInitScript(()=>{
    localStorage.setItem("sutton-markets-v1",JSON.stringify({
      cash:25000,startValue:100000,dayStartValue:100000,
      positions:{BTC:{shares:0.5,avgCost:50000},UNKNOWN:{shares:10,avgCost:1},AAPL:{shares:"not-a-number",avgCost:200}},
      trades:[
        {symbol:"BTC",side:"BUY",shares:0.5,price:50000,time:"2026-12-21T12:00:00.000Z",orderType:"MARKET"},
        {symbol:"SHIB",side:"BUY",shares:0.25,price:0.0000084,time:"2026-12-21T12:00:00.000Z",orderType:"MARKET"},
        {symbol:"<img src=x onerror=alert(1)>",side:"BUY",shares:1,price:1,time:"2026-12-21T12:00:00.000Z"}
      ],
      pendingOrders:[
        {id:"safe-order",symbol:"BTC",side:"buy",shares:0.01,limitPrice:10000,createdAt:"2026-12-21T12:00:00.000Z"},
        {id:"bad-order",symbol:"UNKNOWN",side:"buy",shares:1,limitPrice:1,createdAt:"2026-12-21T12:00:00.000Z"}
      ]
    }));
  });
  await recoveryPage.goto("http://127.0.0.1:"+address.port,{waitUntil:"networkidle"});
  assert.match(await recoveryPage.locator("#accountCash").textContent(),/25,000/,"Valid saved cash should survive recovery.");
  assert.match(await recoveryPage.locator("#buyingPower").textContent(),/24,900/,"A valid $100 pending buy order should reserve buying power without changing cash.");
  assert.match(await recoveryPage.locator("#positions").textContent(),/BTC/,"A valid saved position should survive recovery.");
  assert.doesNotMatch(await recoveryPage.locator("#positions").textContent(),/UNKNOWN|AAPL/,"Unknown symbols and malformed positions must be discarded.");
  assert.doesNotMatch(await recoveryPage.locator("#activity").textContent(),/<img|onerror/i,"Untrusted trade symbols must not reach rendered activity.");
  assert.equal(await recoveryPage.locator("#positions img, #activity img").count(),0,"Saved state must not inject HTML elements.");
  assert.equal(await recoveryPage.locator("#pendingOrders [data-cancel-order]").count(),1,"Only valid, affordable pending orders should be restored.");
  assert.deepEqual(recoveryErrors,[],"Recovering malformed saved state must not throw runtime errors.");
  const downloadPromise = recoveryPage.waitForEvent("download");
  await recoveryPage.locator("#exportTrades").click();
  const download = await downloadPromise;
  const csv = await readFile(await download.path(), "utf8");
  const tinyTrade = csv.split("\r\n").find(row=>row.includes('"SHIB"'));
  assert.ok(tinyTrade, "The exported trade must include SHIB.");
  const parts = tinyTrade.split(",").map(value=>value.replace(/^"|"$/g,""));
  assert.equal(Number(parts[5]), 0.0000084, "CSV must preserve sub-cent unit prices.");
  assert.equal(Number(parts[6]), 0.25 * 0.0000084, "CSV must preserve sub-cent trade totals.");
  await recoveryPage.close();

  console.log("Day Trading checks passed: indicative quotes, market switching, fractional crypto trades, meme coins, watchlist search, persistent price alerts, and safe recovery from malformed saved accounts, and exact sub-cent CSV export.");
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
