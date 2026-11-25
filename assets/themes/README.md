# Theme pattern tiles

One tileable PNG per plate state for each patterned theme (Task 27/28).
RegionMap renders a theme's tiles as one continuous picture behind the
whole map; each region's shape crops the part behind it.

Fall theme:
- fall-unseen.png — Unseen (pale gray maple/acorn)
- fall-car.png — Car only (orange maple/acorn)
- fall-truck.png — Truck only (yellow birch/acorn)
- fall-both.png — Both (deep-red oak/acorn)

Winter theme (drawn by `scripts/generate-winter-tiles.py`; rerun it to
regenerate):
- winter-unseen.png — Unseen (frosty off-white, faint gray-blue snowflakes)
- winter-car.png — Car only (icy sky blue, white snowflakes)
- winter-truck.png — Truck only (evergreen, snow-capped pines and snowflakes)
- winter-both.png — Both (midnight navy, white snowflakes and stars)

Tiles are 512x763 PNGs. The PNG binaries are uploaded to GitHub through
the web UI (the API push tool cannot carry binary files); they also
live in the Drive "Themes-plate-spotter" folder.
