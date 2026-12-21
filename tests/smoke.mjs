import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1, "Expected one inline simulator script");
assert.doesNotThrow(() => new Function(scripts[0][1]), "Simulator JavaScript must parse");

for (const id of [
  "watchlist", "positions", "activity", "submitOrder", "buyTab", "sellTab",
  "exportTrades", "pendingOrders", "resetAccount", "priceChart", "shares"
]) {
  assert.match(html, new RegExp('id="' + id + '"'), "Missing simulator control: " + id);
}

assert.match(html, /addEventListener\("click",trade\)/);
assert.match(html, /addEventListener\("click",exportTrades\)/);
assert.match(html, /addEventListener\("visibilitychange"/);
assert.match(html, /state\.dayKey!==today/);
assert.match(html, /data-range="24"/);
assert.match(html, /data-range="48"/);
assert.match(html, /data-range="100"/);
assert.doesNotMatch(html, /data-range="1W"|data-range="1M"/);
assert.doesNotMatch(html, /trade\);\\n/);
assert.doesNotMatch(scripts[0][1], /\\b(fetch|XMLHttpRequest|WebSocket|eval)\\b/);
assert.match(scripts[0][1], /localStorage/);
assert.match(html, /Simulated/);
console.log("Sutton Markets source checks passed.");
