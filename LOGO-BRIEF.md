# Logo brief — Memories of Thurmaston

## What this is

"Memories of Thurmaston" is a community photo archive and local history website for Thurmaston, a village in Leicestershire — old photographs, personal stories, a village chronology going back to the Domesday Book (1086), an interactive map of buildings that used to stand in the village, and a cemetery directory. It's run by residents, for residents, and is explicitly **independent of Thurmaston Parish Council** — it shouldn't read as an official council or government site.

There's no real logo yet — just a placeholder monogram (see below). This brief is for designing one.

## Current placeholder (what it's replacing)

A plain circular badge: dark green background (`#1f4d3a`), the letters **"Th"** in a cream/gold colour (`#f6ead2`), bold. It sits to the left of the site name in the header, and the same idea (green circle, "Th", serif) is used for the favicon. It's deliberately minimal — initials in a circle — and was never meant to be the final mark.

## Brand identity — the feeling to design for

**A village noticeboard, not a startup.** Warm, tactile, trustworthy, a little nostalgic — this is about real old photographs of real streets and real people, kept and shared by the village itself. Avoid anything that reads as corporate, "tech," or generic-SaaS (we deliberately moved the website's own design away from that direction recently — dropped glossy glass-card UI, generic uppercase pre-headline labels, that sort of thing — the logo shouldn't reintroduce it).

**Not official/governmental.** Since this is explicitly independent of the Parish Council, avoid anything that could read as a council crest, a coat of arms, or an official civic seal.

**Not twee/Victorian pastiche.** The archive spans the Domesday Book era right through to the present day (there's a chronology entry from 2026 already) — avoid leaning so hard into "ye olde village" visual clichés (sepia scrollwork, Victorian typography, an antique camera or picture frame) that it implies the site is only about one era. A handful of specific, real anchors to draw on instead, if helpful (none of these need to appear literally):
- The Domesday Book's mill on the River Soar (1086) — the village's oldest recorded history
- The River Soar itself runs through/near the village
- Thurmaston is in Leicestershire, a few miles north of Leicester

## What's already established (keep these, or work closely with them)

**Colour palette** (already in use sitewide, in `css/style.css`):
- Deep green `#1f4d3a` (primary)
- Mid green `#2c6b4f`
- Gold `#b9822f` (accent)
- Pale gold/cream `#f6ead2`
- Warm cream `#faf6ee` (page background)
- Terracotta `#a65d3a` (a newer, smaller accent — used sparingly, not dominant)

**Typography:**
- **Fraunces** (serif) — just introduced for headings, gives a warm/historical feel without going full antique
- **Inter** (sans-serif) — body text, already in use throughout

The logo doesn't have to use these exact colours, but should sit comfortably next to them rather than clashing — and ideally still reads clearly if it ends up a single flat colour (see below).

## Practical requirements

- **Needs to work as a small circular or square monogram/badge**, roughly 28–40px, sitting directly to the left of the words "Memories of Thurmaston" in the site header (that's the single most common place it'll be seen).
- **Needs to work as a favicon and an Apple touch icon** (small, square-ish, legible at very small sizes, no fine detail that disappears).
- **Needs to survive being reduced to one flat colour** — useful for a letterhead, a printed flyer, or as the Facebook group's own profile picture, where a full-colour gradient version won't translate.
- **Needs to work on both light and dark backgrounds** — the site has light cream sections and dark green photo-scrim sections (hero banners, footers), so the mark will sometimes sit on `#faf6ee` and sometimes on a dark, photographic background.
- **SVG preferred** as the master file (the whole site is already built with hand-coded SVG icons, no icon font or raster-only assets).

## Avoid

- Generic "heritage site" clip-art: an antique camera, an ornate picture frame, a magnifying glass over old photos, scroll/parchment textures.
- Anything that looks like an official council crest or coat of arms.
- Gradients, glass/blur effects, drop shadows, or anything else from the generic modern "tech startup" visual playbook — the website itself was recently redesigned specifically to move away from that look.
- Emoji or anything that reads as a stock icon rather than a considered mark.

## Deliverables wanted

- An SVG master file
- A simple monochrome/single-colour variant (for print, or wherever a flat colour is needed)
- PNG exports at a couple of common sizes (favicon-size and a larger one for things like a Facebook profile picture)
