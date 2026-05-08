# Handoff Notes — LR Mobile Welding & Contracting

## Source material used

The current GoDaddy site at `lrmobileweldingcontracting.com` was reviewed for facts and assets:

- Services list, service area, owner facts, and tagline pulled from the live home/services pages and the public BBB business profile.
- Two real project photos were pulled directly from the existing GoDaddy CDN and re-used:
  - **Hero / Buildings section** — three structural-steel building frames erected on a Hill Country site (`assets/structural-steel.jpg`).
  - **Mobile Welding section** — on-site photo of the welder MIG-welding a metal panel with sparks (`assets/welding-action.jpg`).
- The **original circular "LR Mobile Welding & Contracting" logo** is included in `assets/lr-logo-original.jpg` for reference, but is **not** used on the new site. Replaced with a custom-built inline SVG hex/steel-plate "LR" mark that scales cleanly and sits well next to typography. If the user prefers the original circular logo, it can be substituted (see "Swap the logo" below).

## Design direction

- **Concept:** rugged industrial, forged-steel, family-owned. Avoids generic "tech startup" or "construction stock-photo" aesthetics.
- **Palette:** charcoal/steel neutrals (`#0F1113` → `#F4F2EE`) with **one** restrained welding-ember accent (`#E8732C`). Ember is used for CTAs, eyebrow rules, the hex-pin on the service-area map, and a single emphatic period in the hero. Nothing else.
- **Typography:** Khand (condensed display) for headings + Inter for body. Headings are uppercase. Sub-1px letter-spacing tightening on the hero.
- **Imagery:** Real project photos only (no stock, no AI generation). Tightly cropped and slightly desaturated for cohesion.
- **Motion:** Minimal. A subtle scroll-reveal fade on key blocks; respects `prefers-reduced-motion`.
- **Sharp corners (radius 2px):** Reinforces the industrial direction; no rounded SaaS-y pill buttons.

## Content strategy

- Rewrites every section in plain, honest, tradesman-confident voice — never "industry-leading solutions" filler.
- Two equally weighted core verticals are surfaced: **Metal Buildings & Contracting** (a deep-dive with a `Design → Fabrication → Erection → Finish` definition list) and **Mobile Welding** (dark on-site section with a "need it welded today?" callout).
- Service area is presented both as a list and a stylized SVG map (no real map dependency, no API key, no third-party tracking).
- Quote form is a `mailto:` form: it composes a structured email (Name / Phone / Email / Project type / Location / Details) and opens the user's email client. Nothing leaves the device until they hit Send.

## SEO / metadata

- Unique `<title>` and meta description; keyword list scoped to Central Texas markets.
- Open Graph + Twitter Card with `structural-steel.jpg` as the share image.
- JSON-LD `LocalBusiness` + `GeneralContractor` block with phone, email, founder, foundingDate, areaServed and serviceType.
- Semantic HTML (`<header>`, `<main>`, `<section>`, `<footer>`), one `<h1>`, ordered heading hierarchy.
- `aria-label`s on logo, nav, phone link, and SVG map. Skip-link for keyboard users.

## Known gaps / things the user should send

To finish polishing, ask the user for:

1. **More project photos** — 6-12 high-resolution shots covering: completed metal building, barndominium, custom gate/entryway, stair/handrail, carport/RV cover, on-site repair. With these, drop in a real Project / Gallery section between Mobile Welding and Why LR (commented placeholder in the HTML structure can be added easily — see "Add a gallery" below).
2. **Brand colors** if any exist beyond the original black-and-white logo. The current ember accent (`#E8732C`) is editorial, not from the user.
3. **Hours of operation** — placeholder is "Mon–Fri 7am–6pm, Sat by appointment, Emergency mobile service available." Confirm or correct.
4. **Testimonials / reviews** — ideally 3-5 short quotes with first name + city. Would slot into a new Testimonials block above the Service Area.
5. **Insurance / licensing language** — if the user wants to call out specific certifications (e.g. AWS-certified welder, GC license number, insurance carrier), confirm and add to the Why LR section.
6. **Logo asset** — the original circular logo was scraped from the GoDaddy CDN at modest resolution. If the user has a high-res original (SVG ideally), replace `assets/lr-logo-original.jpg` and swap into the markup (see below).
7. **Photo of Luke** — would strengthen the About / family-owned story. Currently we lean on the mobile-welding action shot as the "human" image.

## Conventions for future edits

### Where to make changes

- **Copy / sections:** `index.html` only. The site is one page; sections are clearly commented (`<!-- HERO -->`, `<!-- SERVICES -->`, etc.).
- **Visual changes:** `css/styles.css`. Tokens at the top of the file under `:root`. Never hard-code colors; always use the CSS variables. Spacing uses the `--space-*` scale.
- **Behavior:** `js/main.js`. The file is small and uncompiled — keep it that way. No frameworks, no bundlers.

### Adding a service

Add a new `<article class="service-card">` block inside `.service-grid`. Use the next `--service-num` (e.g. `08`) and follow the existing markup pattern. If the new service is the most important one, give the card the `service-card-feature` modifier instead.

### Adding a gallery

Insert a new `<section class="section section-gallery">` between `#mobile` and `.section-why`. Use a CSS Grid with `grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));` and the existing `.media-tag` pattern for captions. Photos should be 1600px on the long edge, JPEG quality ~75, served from `/assets`.

### Updating the email or phone

Search-and-replace these literal strings across `index.html`, `css/styles.css`, and `js/main.js`:
- `luke@lrmobileweldingcontracting.com`
- `(512) 965-6429`
- `+15129656429` (used in `tel:` and JSON-LD)

### Swap the logo

Two places use the inline SVG hex mark — header (`<a class="brand">`) and footer (`<div class="footer-brand">`). To restore the original circular logo, replace each `<svg class="brand-mark">…</svg>` with `<img class="brand-mark" src="assets/lr-logo-original.jpg" alt="LR Mobile Welding & Contracting LLC" />` and adjust `.brand-mark` width/height in CSS. Note the circular logo has white space around it — for dark headers it'll need a transparent-background version.

### Updating the service-area map

The map is a hand-built inline SVG inside `#area`. Cities are positioned by hand with `<circle>` + `<text>` pairs. To add or move a city, edit those elements directly. The "HQ" marker uses three nested circles in ember.

### Adding analytics

Drop a single script tag before `</body>` in `index.html`. Don't load tag managers or marketing pixels by default — keep the site fast and tracker-free.

## Browser & device support

Tested at 1440×900 desktop and 390×844 mobile. Layout collapses cleanly at 1080, 960, 900, 720, and 480px breakpoints. Sticky header + backdrop-filter requires modern Safari/Chrome/Firefox; older browsers fall back to a solid charcoal header.

## Performance notes

- Total page weight: ~340 KB on first load (HTML + CSS + JS + 2 photos + fonts).
- Hero image is `fetchpriority="high"`; remaining images are `loading="lazy"`.
- No third-party scripts, no trackers, no cookies, no analytics by default.
- Fonts: 2 families, 7 weights total — could be trimmed to 4 weights if Lighthouse asks for it.
