// Verification script for Task 2 acceptance criteria:
// - exactly 61 Region records
// - no duplicate IDs
// - IDs and names match the Game Rules & Data list exactly
// - every region starts unseen / carSeen=false / truckSeen=false
//
// Compile and run with:
//   npx tsc --outDir /tmp/verify-build --module commonjs --target es2020 \
//     --strict --esModuleInterop data/regions.ts scripts/verify-regions.ts
//   node /tmp/verify-build/scripts/verify-regions.js

// Minimal ambient declaration so this script compiles standalone without
// @types/node (the app tsconfig already provides node types via expo base).
declare const process: { exit(code: number): void };

import { REGIONS } from "../data/regions";

// Expected [id, name] pairs, copied exactly from the Game Rules & Data page.
const EXPECTED: Array<[string, string]> = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
  ["AB", "Alberta"],
  ["BC", "British Columbia"],
  ["MB", "Manitoba"],
  ["NB", "New Brunswick"],
  ["NL", "Newfoundland and Labrador"],
  ["NS", "Nova Scotia"],
  ["ON", "Ontario"],
  ["PE", "Prince Edward Island"],
  ["QC", "Quebec"],
  ["SK", "Saskatchewan"],
];

const failures: string[] = [];

// 1. Exact count of 61.
if (REGIONS.length !== 61) {
  failures.push(`count is ${REGIONS.length}, expected 61`);
}
if (EXPECTED.length !== 61) {
  failures.push(`expected list has ${EXPECTED.length} entries (script bug)`);
}

// 2. No duplicate IDs.
const seen = new Set<string>();
for (const r of REGIONS) {
  if (seen.has(r.id)) {
    failures.push(`duplicate id: ${r.id}`);
  }
  seen.add(r.id);
}

// 3. IDs and names match the source-of-truth list exactly.
const byId = new Map(REGIONS.map((r) => [r.id, r]));
for (const [id, name] of EXPECTED) {
  const r = byId.get(id);
  if (!r) {
    failures.push(`missing region id: ${id}`);
  } else if (r.name !== name) {
    failures.push(`name mismatch for ${id}: got "${r.name}", expected "${name}"`);
  }
}
for (const r of REGIONS) {
  if (!EXPECTED.some(([id]) => id === r.id)) {
    failures.push(`unexpected extra region id: ${r.id}`);
  }
}

// 4. Initial state of every region.
for (const r of REGIONS) {
  if (r.state !== "unseen" || r.carSeen !== false || r.truckSeen !== false) {
    failures.push(
      `bad initial state for ${r.id}: state=${r.state} carSeen=${r.carSeen} truckSeen=${r.truckSeen}`
    );
  }
}

if (failures.length > 0) {
  console.error("REGION VERIFICATION FAILED:");
  for (const f of failures) {
    console.error(`  - ${f}`);
  }
  process.exit(1);
}

console.log("REGION VERIFICATION PASSED: 61 regions, no duplicates, IDs/names match, all unseen.");
