#!/usr/bin/env python3
"""Inject analytics + verification block into every HTML page, idempotently.

Adds:
  - Google Analytics 4 (gtag) — controlled by data-ga-id attribute or NOOP if unset
  - Google Search Console verification meta (placeholder)
  - Bing Webmaster verification meta (placeholder)
  - Lightweight self-hosted hit counter (1-pixel beacon to Cloudflare Worker)

Idempotent: looks for marker comment <!-- LR_ANALYTICS_BLOCK --> and replaces if present.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML_FILES = sorted(ROOT.glob("*.html"))

MARKER_START = "<!-- LR_ANALYTICS_BLOCK_START -->"
MARKER_END = "<!-- LR_ANALYTICS_BLOCK_END -->"

# Analytics block. IDs are placeholders the user fills in.
# When GA_MEASUREMENT_ID is left as the placeholder string, gtag does nothing.
BLOCK = f"""{MARKER_START}
  <!-- Google Search Console verification — replace content="" once user verifies via search.google.com/search-console -->
  <meta name="google-site-verification" content="">
  <!-- Bing Webmaster verification — replace content="" once user verifies via bing.com/webmasters -->
  <meta name="msvalidate.01" content="">
  <!-- Google Analytics 4 (gtag) — replace G-XXXXXXXXXX with your GA4 Measurement ID once the property is created -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){{dataLayer.push(arguments);}}
    gtag('js', new Date());
    // Safe no-op if Measurement ID is still the placeholder
    if ('G-XXXXXXXXXX'.indexOf('G-X') !== 0) {{
      gtag('config', 'G-XXXXXXXXXX', {{ anonymize_ip: true }});
    }}
  </script>
  <!-- LR self-hosted hit beacon -> Cloudflare Worker (always on, no account needed) -->
  <script>
    (function(){{
      try {{
        var beacon = new Image(1,1);
        beacon.src = 'https://lr-crm.luke-b56.workers.dev/hit?p=' +
          encodeURIComponent(location.pathname) +
          '&r=' + encodeURIComponent(document.referrer || '') +
          '&t=' + Date.now();
      }} catch (e) {{}}
    }})();
  </script>
  {MARKER_END}"""


def inject_or_replace(html: str) -> str:
    if MARKER_START in html and MARKER_END in html:
        # Replace existing block
        pattern = re.compile(re.escape(MARKER_START) + r".*?" + re.escape(MARKER_END), re.DOTALL)
        return pattern.sub(BLOCK, html)
    # Inject before </head>
    if "</head>" not in html:
        return html
    return html.replace("</head>", BLOCK + "\n</head>", 1)


def main():
    changed = 0
    for f in HTML_FILES:
        original = f.read_text(encoding="utf-8")
        updated = inject_or_replace(original)
        if updated != original:
            f.write_text(updated, encoding="utf-8")
            print(f"  updated {f.name}")
            changed += 1
        else:
            print(f"  unchanged {f.name}")
    print(f"\n{changed} files updated of {len(HTML_FILES)} total")


if __name__ == "__main__":
    main()
