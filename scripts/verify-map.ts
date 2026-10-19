// Verification script for Task 6 acceptance criteria:
// - every one of the 61 region IDs from data/regions.ts has map path data
// - no duplicate, missing, or extra IDs in the map registry
// - every entry has at least one non-empty SVG path
//
// Compile and run with:
//   npx tsc --outDir /tmp/verify-map-build --module commonjs --target es2020 \
//     --strict --esModuleInterop data/regions.ts data/mapPaths.ts \
//     scripts/verify-map.ts
//   node /tmp/verify-map-build/scripts/verify-map.js

// Minimal ambient declaration so this script compiles standalone without
// @types/node (the app tsconfig already provides node types via expo base).
declare const process: { exit(code: number): void };

import { REGIONS } from "../data/regions";
import { REGION_PATHS } from "../data/mapPaths";

const failures: string[] = [];
const regionIds = REGIONS.map((r) => r.id);
const mapIds = Object.keys(REGION_PATHS);

// 1. Every region ID has map path data (no missing).
for (const id of regionIds) {
  if (!(id in REGION_PATHS)) {
    failures.push(`missing map paths for region id: ${id}`);
  }
}

// 2. No extra IDs in the map registry.
for (const id of mapIds) {
  if (!regionIds.includes(id)) {
    failures.push(`extra map id not in regions list: ${id}`);
  }
}

// 3. Exact count of 61 (object keys are unique by construction).
if (mapIds.length !== 61) {
  failures.push(`map registry has ${mapIds.length} ids, expected 61`);
}
if (regionIds.length !== 61) {
  failures.push(`regions list has ${regionIds.length} entries (script bug)`);
}

// 4. Every entry has at least one non-empty path string.
for (const id of mapIds) {
  const paths = REGION_PATHS[id];
  if (!paths || paths.length === 0) {
    failures.push(`no paths for id: ${id}`);
  } else {
    for (const d of paths) {
      if (!d || d.trim().length === 0) {
        failures.push(`empty path string for id: ${id}`);
      } else if (!/^M[\d\s.,LHMVCSQTAZ-]+Z$/i.test(d.replace(/\s+/g, " ").trim())) {
        failures.push(`malformed path data for id: ${id}`);
      }
    }
  }
}

// 5. Every coordinate lies inside the 2289x1744 viewBox (path data is in the
// source SVG's native coordinate space; AK/HI insets are positioned via
// <G> transforms in RegionMap.tsx, so their raw coords are checked here).
const coordRe = /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g;
for (const id of mapIds) {
  for (const d of REGION_PATHS[id]) {
    let m: RegExpExecArray | null;
    let points = 0;
    coordRe.lastIndex = 0;
    while ((m = coordRe.exec(d)) !== null) {
      points++;
      const x = parseFloat(m[1]);
      const y = parseFloat(m[2]);
      if (x < 0 || x > 2289 || y < 0 || y > 1744) {
        failures.push(`coordinate out of viewBox for ${id}: (${x},${y})`);
      }
    }
    if (points < 3) {
      failures.push(`fewer than 3 points for id: ${id}`);
    }
  }
}

if (failures.length > 0) {
  console.error("MAP VERIFICATION FAILED:");
  for (const f of failures) {
    console.error(`  - ${f}`);
  }
  process.exit(1);
}

console.log(
  `MAP VERIFICATION PASSED: all 61 region IDs have path data, no missing/extras/duplicates.`
);
