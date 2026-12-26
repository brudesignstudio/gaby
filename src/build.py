"""Build ../index.html from the pieces in this folder. Run after every change:

    python3 src/build.py
"""
import json
from pathlib import Path

SRC = Path(__file__).resolve().parent
# The live address once there is one, ending in a slash. Link previews need it to find the share image.
SITE_URL = ""

ABOUT = "Find the right jobs, see which are worth applying to, and get a resume tailored to each one."
read = lambda p: p.read_text(encoding="utf-8").strip()
css = "\n".join(read(p) for p in sorted((SRC / "styles").glob("*.css")))
js = "\n".join(read(p) for p in sorted((SRC / "scripts").glob("*.js")))
prompts = json.dumps({p.stem: read(p) for p in sorted((SRC / "prompts").glob("*.txt"))}, ensure_ascii=False).replace("<", "\\u003c")
assert "</script" not in js.lower(), "A script contains </script, which would end the page's script early"

lines = read(SRC / "art" / "lines.txt")   # the light woven through her portrait, made by tools/make-art.py

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>G.A.B.Y.</title>
<meta name="description" content="{ABOUT}">
<link rel="icon" href="icons/favicon-16.png?v=4" sizes="16x16" type="image/png">
<link rel="icon" href="icons/favicon-32.png?v=4" sizes="32x32" type="image/png">
<link rel="icon" href="icons/favicon-48.png?v=4" sizes="48x48" type="image/png">
<link rel="icon" href="icons/icon-192.png?v=4" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v=4">
<meta name="apple-mobile-web-app-title" content="G.A.B.Y.">
<link rel="manifest" href="site.webmanifest">
<meta name="theme-color" content="#0A1630">
<meta property="og:title" content="G.A.B.Y.">
<meta property="og:description" content="{ABOUT}">
<meta property="og:image" content="{SITE_URL}icons/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Hanken+Grotesk:wght@400..700&display=swap">
<style>
{css}
</style>
</head>
<body>
{read(SRC / "page.html")}
<script>
(() => {{
"use strict";
const PROMPTS = {prompts}, LINES = "{lines}";
{js}
}})();
</script>
</body>
</html>
"""
out = SRC.parent / "index.html"
out.write_text(page, encoding="utf-8")
print(f"Wrote {out.name} ({len(page.encode('utf-8')):,} bytes)")
