#!/usr/bin/env python3
"""Extract real SVG path data for the Plate Spotter map (Task 6 rework).

Reads BlankMap-USA-states-Canada-provinces.svg (Wikimedia Commons, public
domain) from the project root and regenerates data/mapPaths.ts with
REGION_PATHS: Record<string, string[]> — one SVG path `d` string per <path>,
grouped by region ID.

ID mapping: a <path>'s own id (e.g. "US-AL", "CA-ON") or, for paths without
an id, its parent <g> id (e.g. group "US-AK" for Alaska's 6 paths). The
"US-"/"CA-" prefix is stripped to get our region IDs. Territorial groups
CA-YT, CA-NT, CA-NU are skipped (not in our 61 regions).

Region order in the emitted file follows data/regions.ts.

Usage:
    python3 scripts/extract-map-paths.py
"""

import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SVG_PATH = PROJECT_ROOT / "BlankMap-USA-states-Canada-provinces.svg"
REGIONS_TS = PROJECT_ROOT / "data" / "regions.ts"
OUT_TS = PROJECT_ROOT / "data" / "mapPaths.ts"

SKIP_CODES = {"YT", "NT", "NU"}  # Canadian territories, not in our 61


def local(tag: str) -> str:
    return tag.split("}")[1] if "}" in tag else tag


def strip_prefix(pid: str) -> str:
    if pid.startswith("US-"):
        return pid[3:]
    if pid.startswith("CA-"):
        return pid[3:]
    return pid


def main() -> None:
    if not SVG_PATH.exists():
        sys.exit(f"SVG not found: {SVG_PATH}")

    # Canonical region order from data/regions.ts
    regions_src = REGIONS_TS.read_text()
    order = re.findall(r'makeRegion\("([A-Z]{2})",', regions_src)
    if len(order) != 61:
        sys.exit(f"expected 61 regions in regions.ts, found {len(order)}")

    tree = ET.parse(str(SVG_PATH))
    root = tree.getroot()

    grouped: dict[str, list[str]] = {}

    def walk(el, group_id=None):
        tag = local(el.tag)
        if tag == "g" and el.get("id"):
            group_id = el.get("id")
        if tag == "path":
            pid = el.get("id") or group_id
            if not pid:
                sys.exit("found a <path> with no id and no parent group id")
            code = strip_prefix(pid)
            if code in SKIP_CODES:
                return
            d = (el.get("d") or "").strip()
            if not d:
                sys.exit(f"empty path data for {pid}")
            grouped.setdefault(code, []).append(d)
        for child in el:
            walk(child, group_id)

    walk(root)

    missing = [c for c in order if c not in grouped]
    extra = [c for c in grouped if c not in order]
    if missing or extra:
        sys.exit(f"ID mismatch — missing: {missing}, extra: {extra}")

    header = """// SVG path data for the Plate Spotter map (Task 6).
//
// SOURCE: real geography extracted from "BlankMap-USA-states-Canada-provinces.svg"
// (Wikimedia Commons, public domain) via scripts/extract-map-paths.py.
// The SVG canvas is 2289x1744 with no viewBox attribute, so path coordinates
// map 1:1 onto viewBox "0 0 2289 1744".
//
// LAYOUT:
// - Canada occupies the top band; US mainland the middle/lower area.
// - Alaska and Hawaii are rendered as bottom-left insets (see RegionMap.tsx);
//   their path data below is in TRUE geographic position.
// - Small Northeast states (RI, DE, DC, CT, NJ, VT, NH, MA) are TRUE SIZE and
//   therefore tiny — this is acceptable per the acceptance criteria ("or are
//   explicitly handled via the compact list instead", Task 7), which remains
//   the guaranteed-tappable fallback for the tiniest regions. DC is drawn
//   last (on top of Maryland) as before.
//
// Each region ID maps to one or more SVG path "d" strings (multi-part
// regions like AK, HI, MI, CA, MA, VA, BC, NL, NS, QC use arrays).
"""

    lines = [header]
    lines.append('export const MAP_VIEWBOX = "0 0 2289 1744";')
    lines.append("")
    lines.append("export const REGION_PATHS: Record<string, string[]> = {")
    for code in order:
        ds = grouped[code]
        encoded = ",\n    ".join(json.dumps(d) for d in ds)
        lines.append(f'  "{code}": [\n    {encoded},\n  ],')
    lines.append("};")
    lines.append("")
    lines.append("export const MAP_REGION_IDS: string[] = Object.keys(REGION_PATHS);")
    lines.append("")

    OUT_TS.write_text("\n".join(lines))
    total_paths = sum(len(v) for v in grouped.values())
    print(
        f"Wrote {OUT_TS} — {len(grouped)} regions, {total_paths} paths, "
        f"{OUT_TS.stat().st_size} bytes"
    )


if __name__ == "__main__":
    main()
