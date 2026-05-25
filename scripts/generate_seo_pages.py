#!/usr/bin/env python3
"""Generate city/service SEO landing pages for LR Mobile Welding & Contracting.

Each page targets one local-intent search and includes:
  - Unique <title>, meta description, meta keywords
  - Canonical URL
  - LocalBusiness + Service JSON-LD
  - FAQPage JSON-LD with 4 city-tailored Q&As
  - H1 with city name + service in it
  - Body copy that mentions the city by name multiple times
  - Internal links to other city pages and home anchors
  - Phone CTA + email CTA
"""

import os
from textwrap import dedent

OUT = os.path.join(os.path.dirname(__file__), "..")

# (slug, h1_top, h1_em, page_kind, city, region, neighbors, focus_kw_csv, hero_image)
PAGES = [
    # --- City landing pages: metal buildings + welding combined ---
    {
        "slug": "metal-buildings-canyon-lake",
        "title_kw": "Metal Buildings Canyon Lake TX",
        "h1_top": "Metal buildings",
        "h1_em": "Canyon Lake",
        "intent": "metal-buildings",
        "city": "Canyon Lake",
        "region": "Comal County",
        "neighbors": ["Sattler", "Startzville", "Fischer", "Spring Branch", "Bulverde", "New Braunfels", "Wimberley"],
        "focus_kw": "metal buildings Canyon Lake, custom steel buildings Canyon Lake, barndominiums Canyon Lake, carports Canyon Lake, RV covers Canyon Lake, structural steel Canyon Lake, mobile welding Canyon Lake, welder Canyon Lake, steel erection Canyon Lake, metal building contractor Canyon Lake TX",
        "hero_image": "structural-steel.jpg",
        "lede": "We're based right here in Canyon Lake. Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, and on-site welding for Canyon Lake, Sattler, Startzville, Fischer, and the rest of Comal County.",
        "summary_for_schema": "Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, and mobile welding in Canyon Lake, TX and surrounding Comal County communities including Sattler, Startzville, Fischer, Spring Branch, and Bulverde.",
    },
    {
        "slug": "metal-buildings-wimberley",
        "title_kw": "Metal Buildings Wimberley TX",
        "h1_top": "Metal buildings",
        "h1_em": "Wimberley",
        "intent": "metal-buildings",
        "city": "Wimberley",
        "region": "Hays County",
        "neighbors": ["Woodcreek", "Driftwood", "Dripping Springs", "San Marcos", "Blanco", "Canyon Lake"],
        "focus_kw": "metal buildings Wimberley, custom steel buildings Wimberley, barndominiums Wimberley, carports Wimberley, RV covers Wimberley, structural steel Wimberley, mobile welding Wimberley, welder Wimberley, ranch welding Wimberley, metal building contractor Wimberley TX",
        "hero_image": "structural-steel.jpg",
        "lede": "Wimberley and the western Hays County hills are home turf. Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, ranch gates, fencing, and on-site mobile welding for Wimberley, Woodcreek, Driftwood, and Dripping Springs.",
        "summary_for_schema": "Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, fencing, and mobile welding in Wimberley, TX and the surrounding Hays County Hill Country including Woodcreek, Driftwood, and Dripping Springs.",
    },
    {
        "slug": "metal-buildings-boerne",
        "title_kw": "Metal Buildings Boerne TX",
        "h1_top": "Metal buildings",
        "h1_em": "Boerne",
        "intent": "metal-buildings",
        "city": "Boerne",
        "region": "Kendall County",
        "neighbors": ["Fair Oaks Ranch", "Comfort", "Bulverde", "Spring Branch", "Helotes", "Bandera"],
        "focus_kw": "metal buildings Boerne, custom steel buildings Boerne, barndominiums Boerne, carports Boerne, RV covers Boerne, structural steel Boerne, mobile welding Boerne, welder Boerne, ranch welding Kendall County, metal building contractor Boerne TX",
        "hero_image": "structural-steel.jpg",
        "lede": "Boerne, Fair Oaks Ranch, and Comfort sit right inside our service circle. Custom metal buildings, steel shops, barndominiums, carports, RV covers, ranch gates, fencing, structural steel, and on-site mobile welding across Kendall County.",
        "summary_for_schema": "Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, fencing, and mobile welding in Boerne, TX and the surrounding Kendall County area including Fair Oaks Ranch, Comfort, and Bulverde.",
    },
    {
        "slug": "metal-buildings-spring-branch",
        "title_kw": "Metal Buildings Spring Branch TX",
        "h1_top": "Metal buildings",
        "h1_em": "Spring Branch",
        "intent": "metal-buildings",
        "city": "Spring Branch",
        "region": "Comal County",
        "neighbors": ["Bulverde", "Canyon Lake", "Smithson Valley", "Boerne", "Blanco"],
        "focus_kw": "metal buildings Spring Branch, custom steel buildings Spring Branch, barndominiums Spring Branch, carports Spring Branch, RV covers Spring Branch, structural steel Spring Branch, mobile welding Spring Branch, welder Spring Branch, ranch welding Spring Branch, metal building contractor Spring Branch TX",
        "hero_image": "structural-steel.jpg",
        "lede": "Spring Branch ranches, hilltop homesteads, and shops are some of the closest work to our shop. Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, and on-site mobile welding from Spring Branch to Smithson Valley.",
        "summary_for_schema": "Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, fencing, and mobile welding in Spring Branch, TX and surrounding Comal County including Bulverde, Smithson Valley, and Canyon Lake.",
    },
    {
        "slug": "metal-buildings-bulverde",
        "title_kw": "Metal Buildings Bulverde TX",
        "h1_top": "Metal buildings",
        "h1_em": "Bulverde",
        "intent": "metal-buildings",
        "city": "Bulverde",
        "region": "Comal County",
        "neighbors": ["Spring Branch", "Timberwood Park", "Garden Ridge", "Stone Oak", "Boerne", "Canyon Lake"],
        "focus_kw": "metal buildings Bulverde, custom steel buildings Bulverde, barndominiums Bulverde, carports Bulverde, RV covers Bulverde, structural steel Bulverde, mobile welding Bulverde, welder Bulverde, steel shop Bulverde, metal building contractor Bulverde TX",
        "hero_image": "structural-steel.jpg",
        "lede": "Bulverde sits at the front door of our service area. Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, fencing, and on-site mobile welding for Bulverde, Timberwood Park, Garden Ridge, and the 281 corridor.",
        "summary_for_schema": "Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, fencing, and mobile welding in Bulverde, TX and surrounding Comal County including Timberwood Park, Garden Ridge, Spring Branch, and Stone Oak.",
    },
    {
        "slug": "metal-buildings-san-marcos",
        "title_kw": "Metal Buildings San Marcos TX",
        "h1_top": "Metal buildings",
        "h1_em": "San Marcos",
        "intent": "metal-buildings",
        "city": "San Marcos",
        "region": "Hays County",
        "neighbors": ["Kyle", "Buda", "Wimberley", "Martindale", "Lockhart", "New Braunfels"],
        "focus_kw": "metal buildings San Marcos, custom steel buildings San Marcos, barndominiums San Marcos, carports San Marcos, RV covers San Marcos, structural steel San Marcos, mobile welding San Marcos, welder San Marcos, steel shop San Marcos, metal building contractor San Marcos TX",
        "hero_image": "structural-steel.jpg",
        "lede": "From the I-35 corridor to the Blanco River, we build for San Marcos and the rest of Hays County. Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, and on-site mobile welding in San Marcos, Kyle, Buda, and Martindale.",
        "summary_for_schema": "Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, fencing, and mobile welding in San Marcos, TX and surrounding Hays County including Kyle, Buda, Martindale, and Wimberley.",
    },
    {
        "slug": "metal-buildings-seguin",
        "title_kw": "Metal Buildings Seguin TX",
        "h1_top": "Metal buildings",
        "h1_em": "Seguin",
        "intent": "metal-buildings",
        "city": "Seguin",
        "region": "Guadalupe County",
        "neighbors": ["Marion", "McQueeney", "Geronimo", "New Braunfels", "Schertz", "Cibolo", "La Vernia"],
        "focus_kw": "metal buildings Seguin, custom steel buildings Seguin, barndominiums Seguin, carports Seguin, RV covers Seguin, structural steel Seguin, mobile welding Seguin, welder Seguin, steel shop Seguin, metal building contractor Seguin TX",
        "hero_image": "structural-steel.jpg",
        "lede": "Seguin and Guadalupe County are well inside our service circle. Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, ranch gates, fencing, and on-site mobile welding for Seguin, Marion, McQueeney, and Geronimo.",
        "summary_for_schema": "Custom metal buildings, steel shops, barndominiums, carports, RV covers, structural steel, gates, fencing, and mobile welding in Seguin, TX and surrounding Guadalupe County including Marion, McQueeney, Geronimo, and New Braunfels.",
    },
    # --- Service-focused page: Steel Erecting (BBB category sweet spot) ---
    {
        "slug": "steel-erecting-central-texas",
        "title_kw": "Steel Erecting Central Texas | Structural Steel Erection",
        "h1_top": "Steel erecting",
        "h1_em": "Central Texas",
        "intent": "service",
        "city": "Central Texas",
        "region": "75-mile Canyon Lake service radius",
        "neighbors": ["San Antonio", "New Braunfels", "Canyon Lake", "Austin", "San Marcos", "Boerne", "Seguin", "Bulverde"],
        "focus_kw": "steel erecting Central Texas, structural steel erection San Antonio, steel erector New Braunfels, red iron erection Canyon Lake, metal building erection Texas Hill Country, structural steel contractor Bulverde, steel erection San Marcos, steel erecting company Austin, beam and column erection Texas, structural steel installer Boerne",
        "hero_image": "structural-steel.jpg",
        "lede": "Anchor bolts to ridge cap. We erect red-iron buildings, structural steel frames, beams, columns, purlins, and metal building shells anywhere in our 75-mile Canyon Lake service radius — including San Antonio, New Braunfels, Austin, San Marcos, Boerne, Seguin, and the entire Texas Hill Country.",
        "summary_for_schema": "Steel erecting and structural steel erection services across Central Texas: red-iron buildings, beams, columns, purlins, and metal building shells in San Antonio, New Braunfels, Canyon Lake, Austin, San Marcos, Boerne, and the Texas Hill Country.",
    },
]

# Cross-link list (excluding self) is built per page.
ALL_SLUGS = [
    ("metal-buildings-canyon-lake", "Metal Buildings Canyon Lake"),
    ("metal-buildings-new-braunfels", "Metal Buildings New Braunfels"),
    ("metal-buildings-san-antonio", "Metal Buildings San Antonio"),
    ("metal-buildings-wimberley", "Metal Buildings Wimberley"),
    ("metal-buildings-boerne", "Metal Buildings Boerne"),
    ("metal-buildings-spring-branch", "Metal Buildings Spring Branch"),
    ("metal-buildings-bulverde", "Metal Buildings Bulverde"),
    ("metal-buildings-san-marcos", "Metal Buildings San Marcos"),
    ("metal-buildings-seguin", "Metal Buildings Seguin"),
    ("mobile-welding-san-antonio", "Mobile Welding San Antonio"),
    ("steel-erecting-central-texas", "Steel Erecting Central Texas"),
]


def faq_html(p):
    """Build 4 FAQ cards specific to the city/service intent."""
    city = p["city"]
    region = p["region"]
    if p["intent"] == "metal-buildings":
        qa = [
            (f"Do you build metal buildings in {city}?",
             f"Yes. {city} is well inside our 75-mile Canyon Lake service radius. We build custom metal buildings, steel shops, barndominium shells, carports, RV covers, equipment barns, and structural steel additions throughout {city} and {region}."),
            (f"What types of metal buildings do you put up around {city}?",
             f"Workshops, equipment barns, hay barns, riding arenas, garages, hangars, carports, RV covers, barndominium shells, and red-iron commercial buildings — engineered, fabricated, and erected by our own crew."),
            (f"Can you also handle on-site welding while you're in {city}?",
             f"Yes. The same crew handles structural steel and on-site mobile welding — gates, fencing, trailers, ranch equipment, heavy equipment, handrails, stairs, and emergency repairs anywhere in {region}."),
            (f"How do I get a quote for a metal building in {city}?",
             f"Send the job address, rough building size, intended use, slab status, drawings or sketches if you have them, framed openings, and your timeline. Photos help. Call (512) 965-6429 or email lrmobilewelding@yahoo.com — usually same-day response."),
        ]
    else:  # service: steel erecting
        qa = [
            (f"Where do you erect steel?",
             f"Anywhere inside our 75-mile Canyon Lake service radius — San Antonio, New Braunfels, Austin, San Marcos, Boerne, Seguin, Bulverde, Canyon Lake, Wimberley, Spring Branch, Bandera, Kerrville, Fredericksburg, and the rest of Central Texas."),
            ("What kind of steel work can you erect?",
             "Red-iron pre-engineered metal buildings, structural steel beams and columns, purlins, moment frames, bracing, weld plates, framed openings, mezzanines, stair stringers, and full barndominium shells."),
            ("Do you provide your own crew and equipment?",
             "Yes. Our own crew, our own welding rigs, and our own lifting equipment. We coordinate the slab and anchor bolts up front so the building goes together right the first time."),
            ("How do I get a quote for steel erection?",
             "Send the building drawings (or vendor package), site address, slab status, anchor bolt template, and your target date. Call (512) 965-6429 or email lrmobilewelding@yahoo.com."),
        ]

    return "\n        ".join(
        f'<article class="faq-card"><h3>{q}</h3><p>{a}</p></article>'
        for q, a in qa
    )


def faq_schema(p):
    """JSON-LD FAQPage block — must mirror visible FAQ text."""
    city = p["city"]
    region = p["region"]
    if p["intent"] == "metal-buildings":
        items = [
            (f"Do you build metal buildings in {city}?",
             f"Yes. {city} is well inside our 75-mile Canyon Lake service radius. We build custom metal buildings, steel shops, barndominium shells, carports, RV covers, equipment barns, and structural steel additions throughout {city} and {region}."),
            (f"What types of metal buildings do you put up around {city}?",
             f"Workshops, equipment barns, hay barns, riding arenas, garages, hangars, carports, RV covers, barndominium shells, and red-iron commercial buildings — engineered, fabricated, and erected by our own crew."),
            (f"Can you also handle on-site welding while you're in {city}?",
             f"Yes. The same crew handles structural steel and on-site mobile welding — gates, fencing, trailers, ranch equipment, heavy equipment, handrails, stairs, and emergency repairs anywhere in {region}."),
            (f"How do I get a quote for a metal building in {city}?",
             f"Send the job address, rough building size, intended use, slab status, drawings or sketches if you have them, framed openings, and your timeline. Photos help. Call (512) 965-6429 or email lrmobilewelding@yahoo.com — usually same-day response."),
        ]
    else:
        items = [
            ("Where do you erect steel?",
             "Anywhere inside our 75-mile Canyon Lake service radius — San Antonio, New Braunfels, Austin, San Marcos, Boerne, Seguin, Bulverde, Canyon Lake, Wimberley, Spring Branch, Bandera, Kerrville, Fredericksburg, and the rest of Central Texas."),
            ("What kind of steel work can you erect?",
             "Red-iron pre-engineered metal buildings, structural steel beams and columns, purlins, moment frames, bracing, weld plates, framed openings, mezzanines, stair stringers, and full barndominium shells."),
            ("Do you provide your own crew and equipment?",
             "Yes. Our own crew, our own welding rigs, and our own lifting equipment. We coordinate the slab and anchor bolts up front so the building goes together right the first time."),
            ("How do I get a quote for steel erection?",
             "Send the building drawings (or vendor package), site address, slab status, anchor bolt template, and your target date. Call (512) 965-6429 or email lrmobilewelding@yahoo.com."),
        ]

    import json
    return json.dumps({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            }
            for q, a in items
        ],
    }, indent=2)


def service_schema(p):
    import json
    area_served = [f"{c}, TX" for c in [p["city"]] + p["neighbors"] if c != "Central Texas"]
    if p["city"] == "Central Texas":
        area_served = [f"{c}, TX" for c in p["neighbors"]] + ["Texas Hill Country", "Greater San Antonio"]
    return json.dumps({
        "@context": "https://schema.org",
        "@type": "Service",
        "name": p["title_kw"],
        "serviceType": "Custom metal buildings, steel buildings, barndominiums, carports, RV covers, structural steel, steel erection, mobile welding, fabrication, gates, fencing, and repairs",
        "provider": {
            "@type": ["LocalBusiness", "GeneralContractor"],
            "name": "LR Mobile Welding & Contracting LLC",
            "telephone": "+1-512-965-6429",
            "email": "lrmobilewelding@yahoo.com",
            "url": "https://www.lrmobileweldingcontracting.com/",
        },
        "areaServed": area_served,
        "description": p["summary_for_schema"],
    }, indent=2)


def cross_links_html(current_slug):
    """Render footer cross-links to all SEO pages except the current one."""
    links = []
    for slug, label in ALL_SLUGS:
        if slug == current_slug:
            continue
        links.append(f'<p><a href="/{slug}">{label}</a></p>')
    return "\n        ".join(links)


def render_page(p):
    canonical = f"https://www.lrmobileweldingcontracting.com/{p['slug']}"
    desc = p["summary_for_schema"]
    title = f"{p['title_kw']} | LR Mobile Welding & Contracting"
    neighbors_text = ", ".join(p["neighbors"])

    if p["intent"] == "metal-buildings":
        eyebrow_text = f"{p['city']} metal building contractor"
        local_section_title = f"Serving {p['city']}, {p['region']}, and nearby communities."
        local_section_lede = f"Service includes {p['city']}, {neighbors_text}, and other communities inside our 75-mile Canyon Lake service radius."
    else:
        eyebrow_text = "Steel erecting · Central Texas"
        local_section_title = "Erecting steel across the 75-mile Canyon Lake radius."
        local_section_lede = f"Major service areas include {neighbors_text}, plus Bulverde, Spring Branch, Wimberley, Kerrville, Bandera, Fredericksburg, and the rest of the Texas Hill Country."

    html = dedent(f"""\
    <!doctype html>
    <html lang="en">
    <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
    <meta name="theme-color" content="#0F1113" />
    <title>{title}</title>
    <meta name="description" content="{desc}" />
    <meta name="keywords" content="{p['focus_kw']}" />
    <link rel="canonical" href="{canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="{title}" />
    <meta property="og:description" content="{desc}" />
    <meta property="og:image" content="assets/{p['hero_image']}" />
    <meta property="og:url" content="{canonical}" />
    <meta property="og:site_name" content="LR Mobile Welding & Contracting" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{title}" />
    <meta name="twitter:description" content="{desc}" />
    <meta name="twitter:image" content="assets/{p['hero_image']}" />
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%230F1113'/%3E%3Cpath d='M9 8v16h4V8zM18 8v16h4l-4-8 4-8z' fill='%23E8732C'/%3E%3C/svg%3E" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Khand:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="css/styles.css" />
    <script type="application/ld+json">
    {service_schema(p)}
    </script>
    <script type="application/ld+json">
    {faq_schema(p)}
    </script>
    <script src="js/meta-pixel.js" defer></script>
    </head>
    <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header" id="top">
      <div class="container header-inner">
        <a aria-label='LR Mobile Welding &amp; Contracting — home' class='brand' href='/'>
          <svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2 L43.6 13 V35 L24 46 L4.4 35 V13 Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 14 V34 H22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"/><path d="M27 34 V14 H33 a4 4 0 0 1 0 8 H27 M31 22 L36 34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"/><circle cx="24" cy="40.5" r="1.2" fill="var(--ember)"/></svg>
          <span class="brand-text"><span class="brand-line-1">LR Mobile Welding</span><span class="brand-line-2">&amp; Contracting <span class="brand-llc">LLC</span></span></span>
        </a>
        <nav class="primary-nav" aria-label="Primary">
          <a href='/#services'>Services</a>
          <a href='/#buildings'>Metal Buildings</a>
          <a href='/#area'>Service Area</a>
          <a href='/#contact'>Contact</a>
        </nav>
        <a class="header-phone" href="tel:+15129656429">(512) 965-6429</a>
        <a class='btn btn-ember header-cta' href='/#contact'>Request a Quote</a>
      </div>
    </header>
    <main id="main">
      <section class="hero">
        <div class="hero-media" aria-hidden="true"><img src="assets/{p['hero_image']}" alt="" loading="eager" fetchpriority="high" /><div class="hero-grain"></div><div class="hero-veil"></div></div>
        <div class="container hero-content">
          <p class="eyebrow"><span class="eyebrow-bar"></span> {eyebrow_text}</p>
          <h1 class="hero-title"><span class="hero-line">{p['h1_top']}</span><span class="hero-line hero-line-em">{p['h1_em']}<span class="ember-period">.</span></span></h1>
          <p class="hero-sub">{p['lede']}</p>
          <div class="hero-actions"><a class='btn btn-ember btn-lg' href='/#contact'>Request a Free Estimate</a><a class="btn btn-ghost btn-lg" href="tel:+15129656429">Call (512) 965-6429</a></div>
          <ul class="hero-trust"><li><strong>Since 2022</strong><span>Family-owned business</span></li><li><strong>75 miles</strong><span>Service radius from Canyon Lake</span></li><li><strong>Central TX</strong><span>Buildings · Welding · Fabrication</span></li></ul>
        </div>
      </section>

      <section class="section section-services">
        <div class="container two-col">
          <div class="two-col-text">
            <p class="eyebrow"><span class="eyebrow-bar"></span> What we build</p>
            <h2 class="section-title">Steel work built around your property, use, and schedule.</h2>
            <p>LR Mobile Welding &amp; Contracting handles custom metal buildings, steel shops, garages, barns, equipment shelters, barndominium shells, structural steel, carports, RV covers, gates, fencing, handrails, stairs, and on-site mobile welding repairs in {p['city']} and across {p['region']}.</p>
            <dl class="def-list">
              <div><dt>Metal Buildings</dt><dd>Shops, garages, barns, hangars, equipment covers, carports, RV covers, and custom steel structures designed for {p['region']} wind and span.</dd></div>
              <div><dt>Barndominiums</dt><dd>Steel-framed shells, structural steel, framed openings, stairs, handrails, and finish steel.</dd></div>
              <div><dt>Structural Steel &amp; Erection</dt><dd>Columns, beams, purlins, red-iron framing, bracing, weld plates, connections, and full erection by our own crew.</dd></div>
              <div><dt>Mobile Welding</dt><dd>On-site welding for gates, fencing, trailers, ranch equipment, heavy equipment, and emergency repairs.</dd></div>
            </dl>
          </div>
          <div class="two-col-media"><img src="assets/{p['hero_image']}" alt="Custom metal building frame in {p['city']} Texas" loading="lazy" /></div>
        </div>
      </section>

      <section class="section section-faq">
        <div class="container">
          <header class="section-head"><p class="eyebrow"><span class="eyebrow-bar"></span> Local Service</p><h2 class="section-title">{local_section_title}</h2><p class="section-lede">{local_section_lede}</p></header>
          <div class="faq-grid">
        {faq_html(p)}
          </div>
        </div>
      </section>

      <section class="section section-contact"><div class="container contact-grid">
        <div class="contact-pitch">
          <p class="eyebrow"><span class="eyebrow-bar"></span> Request a Quote</p>
          <h2 class="section-title">Tell us about the job in {p['city']}.</h2>
          <p class="section-lede">Send the address, rough dimensions, building use, drawings if you have them, and your target timeline. We'll tell you what we need to quote it right.</p>
        </div>
        <div class="quote-form">
          <h3 class="quote-form-title">Start here</h3>
          <p class="quote-form-note">Call for fast answers or email plans, photos, and details.</p>
          <a class="btn btn-ember btn-lg btn-block" href="tel:+15129656429">Call (512) 965-6429</a>
          <p class="form-fallback"><a href="mailto:lrmobilewelding@yahoo.com?subject={p['title_kw'].replace(' ', '%20')}%20Quote">Email for a quote →</a></p>
        </div>
      </div></section>
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-brand">
          <svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2 L43.6 13 V35 L24 46 L4.4 35 V13 Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 14 V34 H22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"/><path d="M27 34 V14 H33 a4 4 0 0 1 0 8 H27 M31 22 L36 34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"/></svg>
          <div>
            <p class="footer-name">LR Mobile Welding &amp; Contracting LLC</p>
            <p class="footer-tag">Residential · Commercial · Industrial · Farm &amp; Ranch</p>
          </div>
        </div>
        <div class="footer-cols">
          <div>
            <h4>Contact</h4>
            <p><a href="tel:+15129656429">(512) 965-6429</a></p>
            <p><a href="mailto:lrmobilewelding@yahoo.com">lrmobilewelding@yahoo.com</a></p>
            <p>Canyon Lake, TX<br/>Serving Central Texas</p>
          </div>
          <div>
            <h4>Service Areas</h4>
        {cross_links_html(p['slug'])}
          </div>
          <div>
            <h4>Coverage</h4>
            <p>75-mile radius around Canyon Lake</p>
            <p>San Antonio · New Braunfels · Austin · Hill Country</p>
            <p><a href='/#area'>Full service area →</a></p>
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <div class="container">
          <p>© <span id="year">2026</span> LR Mobile Welding &amp; Contracting LLC.</p>
          <p><a href='/'>Back to home</a></p>
        </div>
      </div>
    </footer>
    </body>
    </html>
    """)
    return html


def main():
    for p in PAGES:
        path = os.path.join(OUT, f"{p['slug']}.html")
        with open(path, "w") as f:
            f.write(render_page(p))
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
