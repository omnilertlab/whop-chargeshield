#!/usr/bin/env python3
"""ChargeShield app icon builder — Shield-derived, PIL composite.

Base: OmniLertLab Shield master (transparent white, exact geometry — never
redesigned). The centre dot is replaced with a bold emerald checkmark
(signed waiver / defense cue). Canvas: obsidian #09090B rounded square,
radius 22.5% per BRAND_STANDARD §3.1. Accent: emerald #10B981 only.
"""
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage

CREATIVE = "/home/hatch/workspace/whop-studio/apps/chargeshield/creative"
MASTER = "/home/hatch/workspace/omnilertlab-brand/logo/shield/omnilertlab-shield-transparent-white-512.png"
OBSIDIAN = (9, 9, 11, 255)
LIGHT_BG = (250, 250, 250, 255)
INK = (11, 13, 18, 255)
EMERALD = (16, 185, 129, 255)

master = Image.open(MASTER).convert("RGBA")
arr = np.array(master)
# Threshold: master carries faint full-canvas low-alpha speckle (alpha 1..127,
# 17k px) + a grey fringe around the dot. Cut alpha<128 to 0 for a clean mark.
arr[:, :, 3] = np.where(arr[:, :, 3] >= 128, 255, 0).astype(np.uint8)
master = Image.fromarray(arr, "RGBA")
arr = np.array(master)
alpha = arr[:, :, 3]
lab, n = ndimage.label(alpha > 128)
assert n == 2, n
# component 2 is the centre dot (x 236-275, y 225-264); component 1 is the arch
sizes = [(i, int((lab == i).sum())) for i in range(1, n + 1)]
dot_id = min(sizes, key=lambda t: t[1])[0]
dot_mask = lab == dot_id
print("dot component:", dot_id, "pixels:", int(dot_mask.sum()))

# --- arch layer: master with dot erased -------------------------------------
arch = np.array(master)
arch[dot_mask] = (255, 255, 255, 0)
arch_img = Image.fromarray(arch, "RGBA")

# --- checkmark layer (512 master coords) ------------------------------------
check = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
d = ImageDraw.Draw(check)
pts = [(218, 240), (247, 269), (290, 212)]
d.line(pts, fill=EMERALD, width=26, joint="curve")
for x, y in pts:
    d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=EMERALD)

mark = Image.alpha_composite(arch_img, check)  # white arch + emerald check

# --- scale 1.9x, centre content (content centre 255.5,242) on 512 canvas ----
SCALE = 1.9
big = mark.resize((int(512 * SCALE), int(512 * SCALE)), Image.LANCZOS)
cx, cy = 255.5 * SCALE, 242 * SCALE
left, top = int(round(cx - 256)), int(round(cy - 256))
content = big.crop((left, top, left + 512, top + 512))


def rounded_canvas(size, bg):
    canvas = Image.new("RGBA", (size, size), bg)
    mask = Image.new("L", (size, size), 0)
    md = ImageDraw.Draw(mask)
    r = int(round(size * 0.225))
    md.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=255)
    canvas.putalpha(mask)
    return canvas


def build_icon(mark_layer, bg, out):
    canvas = rounded_canvas(512, bg)
    canvas.alpha_composite(mark_layer)
    canvas.save(out)
    return canvas


# --- primary: white arch + emerald check on obsidian ------------------------
icon512 = build_icon(content, OBSIDIAN, f"{CREATIVE}/icon-512.png")
for size in (192, 48, 16):
    icon512.resize((size, size), Image.LANCZOS).save(f"{CREATIVE}/icon-{size}.png")
    print("wrote", size)

# --- reversed: ink arch + emerald check on light -----------------------------
# recolour arch white -> ink using its alpha mask
arch_alpha = np.array(arch_img)
ink_arch = np.zeros_like(arch_alpha)
ink_arch[:, :, 0:3] = INK[0:3]
ink_arch[:, :, 3] = arch_alpha[:, :, 3]
ink_arch_img = Image.fromarray(ink_arch, "RGBA")
mark_rev = Image.alpha_composite(ink_arch_img, check)
big_rev = mark_rev.resize((int(512 * SCALE), int(512 * SCALE)), Image.LANCZOS)
content_rev = big_rev.crop((left, top, left + 512, top + 512))
build_icon(content_rev, LIGHT_BG, f"{CREATIVE}/icon-reversed.png")
print("wrote reversed")

# --- audit sheet: true-size 16/48/192 + reversed + enlarged inspections -----
sheet = Image.new("RGBA", (1200, 700), (18, 18, 22, 255))
sd = ImageDraw.Draw(sheet)
sd.text((40, 20), "ChargeShield icon audit — true size", fill=(255, 255, 255, 255))
for i, size in enumerate((16, 48, 192)):
    im = Image.open(f"{CREATIVE}/icon-{size}.png")
    x = 60 + i * 260
    sheet.alpha_composite(im, (x, 120))
    sd.text((x, 120 + size + 12), f"{size}px", fill=(161, 161, 170, 255))
rev = Image.open(f"{CREATIVE}/icon-reversed.png").resize((192, 192), Image.LANCZOS)
sheet.alpha_composite(rev, (860, 120))
sd.text((860, 120 + 192 + 12), "reversed 192px (light)", fill=(161, 161, 170, 255))
# 16px enlarged 8x for inspection (nearest, shows true pixels)
im16 = Image.open(f"{CREATIVE}/icon-16.png").resize((128, 128), Image.NEAREST)
sheet.alpha_composite(im16, (60, 420))
sd.text((210, 470), "16px enlarged 8x (nearest)", fill=(161, 161, 170, 255))
im48 = Image.open(f"{CREATIVE}/icon-48.png").resize((192, 192), Image.NEAREST)
sheet.alpha_composite(im48, (560, 380))
sd.text((560, 590), "48px enlarged 4x (nearest)", fill=(161, 161, 170, 255))
sheet.convert("RGB").save(f"{CREATIVE}/audit-sheet.png")
print("wrote audit-sheet.png")
