#!/usr/bin/env node
/**
 * Verify that all promoted runtime Kenney PNGs were delivered to this checkout.
 * Presence does not replace the strict SHA-256, size and budget checks in later gates.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(root, "blender_artist/manifests/runtime-character-promotions.json");
const promotion = JSON.parse(readFileSync(manifestPath, "utf8"));
const filenames = promotion.files;
const expected = promotion.frameCount;

function validFilename(filename) {
  return typeof filename === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.png$/.test(filename);
}

if (
  !Array.isArray(filenames) ||
  !Number.isInteger(expected) ||
  filenames.length !== expected ||
  new Set(filenames).size !== expected ||
  filenames.some((filename) => !validFilename(filename))
) {
  console.error("ERROR: invalid, missing or duplicated Kenney PNG manifest entries.");
  process.exit(1);
}

const directory = join(root, promotion.outputDirectory);
const missing = filenames.filter((filename) => !existsSync(join(directory, filename)));

if (missing.length > 0) {
  console.error(`ERROR: missing ${missing.length}/${expected} approved Kenney runtime PNG files.`);
  for (const filename of missing.slice(0, 12)) {
    console.error(`  - ${filename}`);
  }
  if (missing.length > 12) {
    console.error(`  ... and ${missing.length - 12} more`);
  }
  console.error("Restore only approved PNGs; do not skip hashes or invent replacement files.");
  process.exitCode = 1;
} else {
  console.log(`OK: ${expected} Kenney PNGs exist; SHA-256 and budget checks must still run.`);
}
