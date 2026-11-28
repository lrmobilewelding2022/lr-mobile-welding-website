# LR Mobile Welding & Contracting — Website

Static, single-page informational website for **LR Mobile Welding & Contracting LLC** (Canyon Lake, TX). Built as a rugged-industrial small-business site with a free-quote primary CTA.

## Stack

- Plain **HTML / CSS / JS** — no build step, no dependencies.
- Fonts: **Khand** (display, condensed industrial) + **Inter** (body), both loaded from Google Fonts via CDN.
- Inline SVG logo and mark; PNG/JPG project photos in `/assets`.
- All forms are **mailto-based** — no backend required.

## File layout

```
lr-mobile-welding-site/
├── index.html          # Whole site, single page
├── css/styles.css      # Design system + sections
├── js/main.js          # Mobile menu, scroll reveal, mailto form
├── assets/
│   ├── structural-steel.jpg     # hero + buildings section (real LR project, Hill Country)
│   ├── welding-action.jpg       # mobile-welding section (real on-site photo)
│   └── lr-logo-original.jpg     # original circular logo from current GoDaddy site (reference only — not used in the new design)
├── README.md
└── HANDOFF.md          # Notes for future edits, asset gaps, decisions
```

## Local preview

```bash
cd lr-mobile-welding-site
python3 -m http.server 5050
# open the served site in your browser
```

Any static file server works (Python, `npx serve`, Caddy, nginx).

## Deploy

This is a static site. Drop the contents of `lr-mobile-welding-site/` on any static host:

- Netlify / Vercel / Cloudflare Pages: point at the project root, no build command.
- S3 / GoDaddy / shared hosting: upload all files preserving structure.

`index.html` references assets and fonts with relative URLs and HTTPS, so it works anywhere.

## What's pre-filled

- **Phone:** (512) 965-6429 — `tel:` links in header, hero, contact, footer.
- **Email:** luke@lrmobileweldingcontracting.com — `mailto:` and the quote-form target.
- **Service area:** Based in Canyon Lake, TX and serving Central Texas. Street address intentionally omitted.
- **JSON-LD:** schema.org `LocalBusiness` + `GeneralContractor` with services, area served, founder.

See `HANDOFF.md` for decisions, asset gaps, and the conventions to follow when editing.

## GitHub-backed Netlify source

This repository is intended to be the source for https://lrmobileweldingcontracting.com on Netlify. Keep street address references out of public HTML and structured data.

### One-time Netlify setup

Connect Netlify to this GitHub repo once:

1. In Netlify: **Add new site → Import an existing project → GitHub** and pick `lrmobilewelding2022/lr-mobile-welding-website`.
2. Branch to deploy: `main`. Build command: *(leave blank)*. Publish directory: `/` (project root). `netlify.toml` already pins these.
3. Point the production domain (`lrmobileweldingcontracting.com`) at the Netlify site under **Domain management**.

After that, every push to `main` auto-publishes — no Netlify clicks required.

### Publishing edits

Use the helper script to commit and push site edits:

```bash
scripts/publish.sh                          # commits with a default timestamp message
scripts/publish.sh "Update services copy"   # commits with your message
scripts/publish.sh --check                  # runs the address guard only, no commit
```

What it does:

- Refuses to publish if a US-style street address appears in tracked HTML / JSON / sitemap files (the business address is intentionally kept off the public site).
- Shows the changed files vs. `origin/main`.
- Stages everything, commits with the provided message (or a UTC timestamp default), and pushes to `origin main`.

The script holds no secrets and uses your existing `git`/GitHub credentials. Once it pushes to `main`, Netlify rebuilds and the live site updates within a minute or two.
