#!/usr/bin/env node
/**
 * Fail-fast for the promoted Kenney sprites. Manifest validation is not enough:
 * GitHub Actions must receive the actual PNGs that the runtime advertises.
 * The SHA-256, dimensions and byte budgets remain checked by later gates.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(root, "blender_artist/manifests/runtime-character-promotions.json");
const promotion = JSON.parse(readFileSync(manifestPath, "utf8"));
const filenames = promotion.files;
const expected = promotion.frameCount;
if (
  !Array.isArray(filenames) ||
  !Number.isInteger(expected) ||
  filenames.length !== expected ||
  new Set(filenames).size !== expected ||
  filenames.some(
    (file) =>
      typeof file !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.png$/.test(file),
  )
) {
  console.error(
    "ERROR: runtime-character-promotions.json declares an invalid or duplicate PNG list.",
  );
  process.exit(1);
}
const directory = join(root, promotion.outputDirectory);
const missing = filenames.filter((file) => !existsSync(join(directory, file)));
if (missing.length > 0) {
  console.error(
    `ERROR: ${missing.length}/${expected} promoted Kenney PNGs are missing from the checkout.`,
  );
  for (const file of missing.slice(0, 12)) {
    console.error(`  - ${file}`);
  }
  if (missing.length > 12) console.error(`  ... and ${missing.length - 12} more`);
  console.error(
    "The runtime manifest references generated binaries that must be supplied reproducibly.",
  );
  console.error("Restore only approved PNGs; do not skip hashes or invent replacement files.");
  process.exitCode = 1;
} else {
  console.log(`OK: ${expected} promoted Kenney PNGs are present; integrity checks must still run.`);
}
