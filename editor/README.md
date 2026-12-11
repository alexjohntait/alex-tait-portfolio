# Alex Tait — Studio (visual editor)

A local, Framer-style visual editor for this site. Your real page renders in a
frame; you click projects to edit them, drag tiles to reorder, and drop images
to swap them. No build step to learn, no site rebuild — it writes straight into
`index.html` (the same `PROJECTS` / `ASSETS` / `GALLERY` constants the Airtable
refresh writes) and regenerates the `/work/` pages for you.

## Run it

Double-click **`edit.bat`** in the project root, or:

```
node editor/server.mjs
```

Then open **http://localhost:4000**.

## What you can do

- **Click any project** on the page → edit its title, client, year, category,
  caption, description, tags, and background / text colour. Changes show on the
  real page as you type.
- **Drag a tile** onto another to set the running order (this drives prev/next
  and the order of same-year projects; the home grid still shows newest year
  first, by design).
- **Swap the hero**: drop an image onto the Hero box in the panel.
- **Gallery**: drop images to add, drag thumbnails to reorder, × to remove.
- **Save** (or ⌘/Ctrl-S) writes to `index.html` and rebuilds the project pages.
- **Publish** commits everything and `git push`es — live on alexjohntait.com in
  a minute or two.

## Add and remove projects

- **+ Add project** (top bar): name it, then drop a hero image and fill the
  panel. Save makes it live. A project with no hero can't be saved (it would
  render broken), so you'll be nudged to add one.
- **Delete** (top of the panel): removes the project on the next Save.

## Studio is now the source of truth

As of 2026-12-11 the automatic "Rebuild from Airtable" GitHub Action is
**paused** (see `.github/workflows/rebuild.yml`). Nothing overwrites your edits:
what you Save and Publish here is the site.

Airtable is kept as an optional backup. If you ever want to re-pull from it,
open the repo on GitHub → Actions → "Rebuild site from Airtable" → **Run
workflow**. That (and only that) will overwrite the site's content with
Airtable's. To return to fully automatic Airtable rebuilds, uncomment the
triggers at the top of `rebuild.yml`.

Want edits here mirrored back into Airtable automatically too? That's a small
add-on — it just needs your Airtable token. Ask Claude.

## Notes

- Reads/writes the same `PROJECTS` / `ASSETS` / `GALLERY` constants the old
  pipeline used, so everything downstream (the `/work/` pages, sitemap) stays
  identical.
- Video projects show their poster in the grid; replacing a video hero isn't in
  this version — drop a still to use as the hero, or ask Claude to add video
  upload + poster generation.
- Nothing leaves your machine until you press **Publish**.
