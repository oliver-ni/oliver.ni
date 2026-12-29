# The site while working on it, with drafts, the Debug panel and /frames/.
serve:
    npm run dev

# The site as published, in dist/.
build:
    npm run build

# Checks the types.
check:
    npx astro sync
    npm run check

# Redraws every room and packs the pictures into public/. Needs Python with Pillow.
rooms:
    for room in full wide cosy snug small; do node scripts/build.ts $room; done
    for chart in 1 2 3 4 5; do node scripts/build.ts full $chart; done
    python3 scripts/webp.py
