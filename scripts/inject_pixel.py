"""Inject Meta Pixel script tag into all HTML files in the site.
- Pages with main.js: inject meta-pixel.js right BEFORE main.js (so helpers exist when main.js runs).
- Pages without main.js: inject before </head>.
- Idempotent: skip if meta-pixel.js already referenced.
"""
import os, re, glob

SITE = '/home/user/workspace/site'
PIXEL_TAG = '<script src="js/meta-pixel.js" defer></script>'

def process(path):
    with open(path) as f:
        html = f.read()

    if 'js/meta-pixel.js' in html:
        return f"SKIP (already has pixel): {os.path.basename(path)}"

    # Strategy 1: Pages that load main.js — insert pixel right before main.js
    main_js_re = re.compile(r'(\s*)(<script\s+src="js/main\.js"\s+defer></script>)')
    m = main_js_re.search(html)
    if m:
        indent = m.group(1) if m.group(1).startswith('\n') else '\n'
        replacement = f'{indent}{PIXEL_TAG}{indent.rstrip(" ")}{m.group(2)}'
        # Use raw match start/end to avoid backref weirdness
        new_html = html[:m.start()] + indent + PIXEL_TAG + indent + m.group(2) + html[m.end():]
        with open(path, 'w') as f:
            f.write(new_html)
        return f"INJECTED (before main.js): {os.path.basename(path)}"

    # Strategy 2: Pages without main.js — insert before </head>
    if '</head>' in html:
        new_html = html.replace('</head>', f'  {PIXEL_TAG}\n</head>', 1)
        with open(path, 'w') as f:
            f.write(new_html)
        return f"INJECTED (before </head>): {os.path.basename(path)}"

    return f"NO_HEAD_FOUND: {os.path.basename(path)}"

results = []
for path in sorted(glob.glob(os.path.join(SITE, '*.html'))):
    results.append(process(path))

for r in results:
    print(r)
