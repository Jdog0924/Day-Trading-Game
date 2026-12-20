import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map((match) => match[1])
  .filter((source) => source.trim().length > 0);

if (inlineScripts.length === 0) {
  throw new Error("No inline JavaScript was found in index.html.");
}

const tempDirectory = mkdtempSync(join(tmpdir(), "inline-script-check-"));
try {
  inlineScripts.forEach((source, index) => {
    const file = join(tempDirectory, "inline-" + (index + 1) + ".js");
    writeFileSync(file, source, "utf8");
    const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
    if (result.status !== 0) {
      throw new Error(
        "Inline script " + (index + 1) + " failed Node syntax validation.\n" + (result.stderr || result.stdout),
      );
    }
  });
  console.log("Validated JavaScript syntax in " + inlineScripts.length + " inline script(s).");
} finally {
  rmSync(tempDirectory, { recursive: true, force: true });
}

const fail = (message) => { throw new Error(message); };
const vercel = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const preview = readFileSync(new URL("../social-preview.svg", import.meta.url), "utf8");
const favicon = readFileSync(new URL("../favicon.svg", import.meta.url), "utf8");
if (!html.includes('property="og:image"') || !html.includes('summary_large_image')) fail("Missing large social preview metadata.");
if (!html.includes('rel="icon"')) fail("Missing favicon link.");
if (!html.includes(":focus-visible") || !html.includes("prefers-reduced-motion")) fail("Missing keyboard focus or reduced-motion support.");
if (/fonts\.googleapis\\.com|fonts\.gstatic\\.com/i.test(html)) fail("Do not load remote Google Fonts.");
if (!/<svg[^>]+width="1200"[^>]+height="630"/.test(preview)) fail("Social preview must be 1200 by 630.");
if (!favicon.includes("<svg")) fail("Favicon SVG is missing.");
if (!Array.isArray(vercel.headers) || !vercel.headers.length) fail("Vercel security headers are missing.");
const orderId = html.match(/function createOrderId\(\)\s*\{[\s\S]*?\n  \}/);
if (!orderId || !orderId[0].includes("crypto.getRandomValues")) fail("Pending orders must use cryptographically secure IDs.");
if (!/Number\.isInteger\(qty\)\s*\|\|\s*qty\s*<=\s*0/.test(html)) fail("Order quantity must reject zero, negative, and fractional values.");
console.log("Validated page metadata, accessibility, Vercel headers, and trading input safeguards.");

for (const [path, marker] of [
  ["../privacy.html", "Prototype notice."],
  ["../terms.html", "Prototype terms only."],
  ["../cookies.html", "Prototype notice."]
]) {
  const page = readFileSync(new URL(path, import.meta.url), "utf8");
  if (!page.includes(marker)) throw new Error("Missing prototype legal notice: " + path);
}
if (!html.includes('href="/privacy.html"') || !html.includes('href="/terms.html"') || !html.includes('href="/cookies.html"')) {
  throw new Error("Simulator footer must link privacy, terms, and cookie notices.");
}
