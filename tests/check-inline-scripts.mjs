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
