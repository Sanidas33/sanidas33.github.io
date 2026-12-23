# Homepage photo slots (phase 1 redesign)

Every slot is a `<picture>` with AVIF + WebP sources, fixed width/height and `loading="lazy"`.
To swap in a real photo, overwrite the files below with the same names and the same 4:5 ratio,
then delete the `frame--placeholder` class on that `<figure>` in /index.html.

| Slot | Files | Size | What to shoot |
|---|---|---|---|
| Practice — Beverage | practice-beverage.avif/.webp, practice-beverage-600.avif/.webp | 1200×1500 and 600×750 | A finished bar Drinks By Neat built, room view |
| Practice — Neat AI | practice-ai.avif/.webp, practice-ai-600.avif/.webp | 1200×1500 and 600×750 | Staff using the knowledge copilot (phone/tablet) behind the bar |
| Behind the bar — prep lab | studio-prep-lab.avif/.webp (+ -600) | 1200×1500 and 600×750 | Prep lab: batching, clarification, R&D |
| Behind the bar — service | studio-service.avif/.webp (+ -600) | 1200×1500 and 600×750 | The team during a live service |
| Behind the bar — drink | studio-drink.avif/.webp (+ -600) | 1200×1500 and 600×750 | A signature drink, close-up |

Hero: still uses /assets/images/hero-stir*.webp/.jpg (preloaded, fetchpriority=high). To replace it,
overwrite those files (keep 1600×995 or update width/height and srcset in /index.html).

Targets: WebP q≈75 and AVIF q≈50; keep each 1200px file under ~180 KB. No text in photos.
