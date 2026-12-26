"""Turns the two cut-out drawings in assets/ into the logo, the icons, the portrait and the lines of light woven through it. Run after changing either drawing:

    python3 tools/make-art.py && python3 src/build.py

Needs Pillow and numpy. Both drawings need a transparent background.
"""
import base64
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "icons"
DARK = (10, 22, 48)

# ---------- Logo and icons: the line drawing ----------
# It's black ink on nothing, so her face is filled white and a thin white edge added. That way she shows on dark and light alike.
ink = Image.open(ROOT / "assets/G.A.B.Y. Favicon.png").convert("RGBA").getchannel("A")
ink = ink.crop(ink.getbbox()); side = max(ink.size) + 28
A = Image.new("L", (side, side), 0); A.paste(ink, ((side - ink.width) // 2, (side - ink.height) // 2))
inside = A.point(lambda v: 255 if v > 90 else 0); ImageDraw.floodfill(inside, (0, 0), 128); inside = inside.point(lambda v: 0 if v == 128 else 255)
edge = A.filter(ImageFilter.MaxFilter(15))
white = ImageChops.lighter(inside, edge).filter(ImageFilter.GaussianBlur(1.5))
def flat(color, alpha): im = Image.new("RGBA", alpha.size, color + (0,)); im.putalpha(alpha); return im
HEAD = Image.alpha_composite(flat((255, 255, 255), white), flat((0, 0, 0), A))
def icon(size, name, pad=0, ground=None):
    n = round(size * (1 - 2 * pad)); im = Image.new("RGBA", (size, size), (ground or DARK) + (255 if ground else 0,))
    im.alpha_composite(HEAD.resize((n, n), Image.LANCZOS), ((size - n) // 2,) * 2)
    (im.convert("RGB") if ground else im).save(ICONS / name, optimize=True)
for n in (16, 32, 48, 192, 512): icon(n, f"favicon-{n}.png" if n < 100 else f"icon-{n}.png")
icon(176, "logo.png")
# Phones put their own color behind a see-through icon, so these two get G.A.B.Y.'s
icon(180, "apple-touch-icon.png", .08, DARK); icon(512, "icon-maskable.png", .18, DARK)

# ---------- The color portrait ----------
v = Image.open(ROOT / "assets/G.A.B.Y. visual.png").convert("RGBA"); whole = v; frame = v.getbbox(); v = v.crop(frame); a = np.asarray(v).copy()
fade = np.clip((a.shape[0] - np.arange(a.shape[0])) / 120, 0, 1); a[..., 3] = (a[..., 3] * fade[:, None]).round()   # the neck fades out instead of ending in a hard edge
Image.fromarray(a).resize((900, round(900 * a.shape[0] / a.shape[1])), Image.LANCZOS).save(ICONS / "gaby-visual.webp", quality=88, method=6)

# ---------- Lines of light that follow the portrait's own hair, glasses and features ----------
W = 604; H = round(W * whole.height / whole.width); small = np.asarray(whole.resize((W, H), Image.LANCZOS)).astype(float); alpha = small[..., 3] / 255
flat_rgb = small[..., :3] * alpha[..., None] + 120 * (1 - alpha[..., None]); g = flat_rgb[..., 0] * .3 + flat_rgb[..., 1] * .59 + flat_rgb[..., 2] * .11
def blur(m, r):
    k = np.exp(-np.arange(-3 * r, 3 * r + 1) ** 2 / (2 * r * r)); k /= k.sum(); m = np.pad(m, 3 * r, mode="edge")
    m = np.apply_along_axis(np.convolve, 0, m, k, "valid"); return np.apply_along_axis(np.convolve, 1, m, k, "valid")
gy, gx = np.gradient(blur(g, 1)); mag = np.hypot(gx, gy); J11, J22, J12 = blur(gx * gx, 2), blur(gy * gy, 2), blur(gx * gy, 2)
ang = .5 * np.arctan2(2 * J12, J11 - J22) + np.pi / 2                 # along the line, not across it
yy, xx = np.mgrid[:H, :W]; ell = lambda x, y, rx, ry: ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2 < 1
features = ell(228, 281, 86, 68) | ell(397, 292, 82, 70) | ell(312, 236, 60, 30) | ell(300, 427, 62, 30) | ell(308, 355, 42, 26)
eyes = ell(243, 271, 48, 34) | ell(377, 282, 48, 34); skin = ell(300, 320, 150, 205)
gap = np.where(features, 4.2, np.where(skin, 6.5, 4.8)); floor = np.where(skin | features, 7, 2.5); score = mag * (alpha > .5) * ~eyes   # her eyes stay clear
rng = np.random.default_rng(7); taken = np.zeros((H, W), bool); strands = []
for k in np.argsort(-(score * rng.uniform(.6, 1, score.shape)).ravel()):
    y, x = divmod(int(k), W)
    if score[y, x] < 2: break
    if taken[y, x] or score[y, x] < floor[y, x]: continue
    step = 5 if skin[y, x] else 9; pts = [(x, y)]
    for way in (1, -1):
        px, py = x, y; d = ang[y, x] + (0 if way > 0 else np.pi)
        for _ in range(5):
            px += np.cos(d) * step; py += np.sin(d) * step; ix, iy = int(px), int(py)
            if not (0 <= ix < W and 0 <= iy < H) or alpha[iy, ix] < .3 or eyes[iy, ix] or mag[iy, ix] < floor[y, x] * .5: break
            pts.append((px, py)) if way > 0 else pts.insert(0, (px, py))
            n = ang[iy, ix]; d = n if np.cos(n - d) > 0 else n + np.pi
    if len(pts) < 3: continue
    r = gap[y, x]; q = int(np.ceil(r))
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        for f in (0, .33, .67, 1):
            qx, qy = ax * (1 - f) + bx * f, ay * (1 - f) + by * f; y0, x0 = max(0, int(qy) - q), max(0, int(qx) - q)
            sub = taken[y0:int(qy) + q + 1, x0:int(qx) + q + 1]; sy, sx = np.mgrid[y0:y0 + sub.shape[0], x0:x0 + sub.shape[1]]; sub |= (sy - qy) ** 2 + (sx - qx) ** 2 < r * r
    strands.append((pts, 1 if skin[y, x] or features[y, x] else 0))
buf = bytearray(); fx, fy, fw, fh = frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]; s = whole.width / W
for pts, kind in strands:   # positions are 0 to 65535 across the cropped portrait
    buf += bytes([kind << 6 | len(pts)])
    for x, y in pts:
        for t in ((x * s - fx) / fw, (y * s - fy) / fh): buf += round(min(1, max(0, t)) * 65535).to_bytes(2, "big")
(ROOT / "src/art").mkdir(exist_ok=True); (ROOT / "src/art/lines.txt").write_text(base64.b64encode(bytes(buf)).decode())
print(len(strands), "lines of light,", len(buf), "bytes")

# ---------- The picture that shows when someone shares the link ----------
og = Image.open(ICONS / "og-image.png").convert("RGBA"); ImageDraw.floodfill(og, (0, 0), DARK + (255,), thresh=6); ImageDraw.Draw(og).rectangle((60, 120, 410, 510), fill=DARK + (255,))
og.alpha_composite(HEAD.resize((320, 320), Image.LANCZOS), (80, 155)); og.convert("RGB").save(ICONS / "og-image.png", optimize=True)
