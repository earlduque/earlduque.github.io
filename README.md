# earlduque.github.io

Personal link hub for [earlduque.com](https://earlduque.com).

## Tech Stack

- **Vue.js 2** - Dynamic link rendering from JSON data
- **CSS Houdini** (`@property`) - Animated gradient borders and avatar ring
- **Canvas API** - Particle constellation background with mouse interaction
- **Inter + JetBrains Mono** - Typography
- **Font Awesome 6** - Icons
- **GitHub Pages** - Hosting with custom domain

## Dynamic Links System

Links are managed as individual JSON files in the `links/` folder. Each file represents a link:

```json
{
  "order": 1,
  "active": true,
  "kind": "profile",
  "href": "https://example.com/",
  "image": "images/example.png",
  "icon": "fab fa-example",
  "title": "Example",
  "description": "Description of the link."
}
```

| Field | Purpose |
|-------|---------|
| `order` | Display order (lower = first). First link spans full width as "featured" |
| `active` | Set `false` to hide without deleting |
| `kind` | What the link *is*, for structured data (see below) |
| `href` | Destination URL |
| `image` | Products only: artwork on the "Games and apps I made" shelf, e.g. `images/apps/hex7.jpg`. Falls back to `icon` if empty. Unused on other links |
| `wide` | Products only, optional: `true` gives banner-shaped art a double-width tile |
| `icon` | Font Awesome class (e.g. `fab fa-github`) |
| `title` | Display title |
| `description` | Short description |
| `schema` | Products only — extra schema.org fields (see below) |

### `kind`

Decides where a link renders and what goes in the JSON-LD in `<head>`. `product` links go on the "Games and apps I made" shelf; everything else is a card in the grid.

| `kind` | Structured data |
|--------|-----------------|
| `profile` | Added to `Person.sameAs` — tells search engines this profile is *you* |
| `product` | Gets its own `SoftwareApplication` node, credited to you via `author` |
| `contact` | Left out, except a `mailto:` link becomes `Person.email` |
| `other` | Left out entirely |

Use `other` for links that are neither your profile nor your product — the YouTube tile points at the ServiceNow Dev Program channel, which is an organization's, so claiming it as a personal profile would be inaccurate.

For `kind: "product"`, the optional `schema` object is merged into that node. Keep it factual:

```json
"schema": {
  "applicationCategory": "GameApplication",
  "operatingSystem": "iOS"
}
```

A link with no `kind` still renders, but the generator warns and omits it from the structured data.

## How It Works

The link cards are **pre-rendered into `index.html`** between the `<!-- links:start -->` and `<!-- links:end -->` markers. Crawlers and social unfurlers don't run JavaScript, so this is the only version of the links they ever see — and it means the grid paints before any network request.

At runtime `scripts.js` still fetches the links (GitHub API first, `links/index.json` as fallback) and compares them against what's already in the DOM. If they match — the normal case — nothing happens. If they've drifted, Vue mounts over `#app` using the `#links-template` and re-renders. So editing a JSON file directly on github.com still updates the live site, without the fetch being on the critical path.

**Add a link:** Create a new JSON file (e.g. `14-newlink.json`), run `node generate_links_manifest.js`, then commit and push *both* `links/index.json` and `index.html`.

**Disable a link:** Set `"active": false` and regenerate.

**Reorder links:** Change the `"order"` values and regenerate.

> Skipping the regeneration still works for visitors (the runtime fetch catches the drift), but crawlers will keep seeing the stale list. Always regenerate.

## Generating

```sh
node generate_links_manifest.js
```

Writes two files:

- `links/index.json` — the manifest, used as a fallback when the GitHub API is unavailable
- `index.html` — the pre-rendered cards (between `<!-- links:start/end -->`) and the JSON-LD structured data (between `<!-- jsonld:start/end -->`)

The generated markup mirrors the `#links-template` in `index.html`; if you change one, change the other, or the runtime comparison will see a mismatch and re-render on every load.

## Stats

The four headline numbers, and the per-platform breakdown each one opens, are generated from the table in `overall-stats.md`:

```sh
node generate_stats.js
```

This rewrites `index.html` between `<!-- stats:start/end -->`. It stops without writing if a row's platforms don't add up to its total.

## Kits Page

`/kits` lists the gear that used to live on kit.co (imported once from its data export). Edit `kits/kits.json`, where each kit has `groups` and each group has an `icon` and `items` (`name`, `href`), then run:

```sh
node generate_kits.js
```

This pre-renders the page into `kits/index.html` between `<!-- kits:start/end -->`. The page is fully static, with no fetch and no Vue. The homepage tile for it is `links/08-kits.json`.

## Local Development

Open `index.html` directly in a browser — the pre-rendered links show up with no server or network needed.
