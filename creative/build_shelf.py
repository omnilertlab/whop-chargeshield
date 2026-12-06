#!/usr/bin/env python3
"""Whop Discover-card shelf mock for ChargeShield.

Concept mock only — not a live listing. Neighbour tiles are blank grey
placeholders (no names, no ratings, no invented metrics). ChargeShield card
shows only verified facts: name, real tagline, Free price, real category.
"""
from PIL import Image, ImageDraw, ImageFont

C = "/home/hatch/workspace/whop-studio/apps/chargeshield/creative"
BG = (9, 9, 11)
SURFACE = (17, 17, 20)
SURFACE2 = (22, 22, 26)
BORDER = (38, 38, 46)
INK = (250, 250, 250)
MUTED = (161, 161, 170)
EMERALD = (16, 185, 129)
EMERALD_DIM = (16, 185, 129, 28)
PLACEHOLDER = (42, 42, 48)

FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


W, H = 1440, 900
img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img, "RGBA")

# page header
d.text((72, 56), "Discover", font=font(FB, 44), fill=INK)
d.text((72, 116), "Finance & Payments", font=font(FR, 22), fill=MUTED)
# fake search bar (grey, no text)
d.rounded_rectangle([980, 62, 1368, 110], radius=24, outline=BORDER, width=2)
d.text((1000, 74), "Search apps", font=font(FR, 20), fill=MUTED)

CARD_W, CARD_H, Y = 416, 420, 200
GAP = 32


def card(x, featured=False):
    d.rounded_rectangle([x, Y, x + CARD_W, Y + CARD_H], radius=24,
                        fill=SURFACE, outline=EMERALD if featured else BORDER,
                        width=3 if featured else 2)


def placeholder_card(x):
    card(x)
    d.rounded_rectangle([x + 32, Y + 32, x + 128, Y + 128], radius=20, fill=PLACEHOLDER)
    d.rounded_rectangle([x + 32, Y + 184, x + 300, Y + 204], radius=10, fill=PLACEHOLDER)
    d.rounded_rectangle([x + 32, Y + 220, x + 360, Y + 236], radius=8, fill=PLACEHOLDER)
    d.rounded_rectangle([x + 32, Y + 220 + 48, x + 200, Y + 236 + 48], radius=8, fill=PLACEHOLDER)
    d.rounded_rectangle([x + 32, Y + CARD_H - 72, x + 140, Y + CARD_H - 40], radius=16, fill=PLACEHOLDER)


# --- ChargeShield card (featured, first) ------------------------------------
x0 = 72
card(x0, featured=True)
icon = Image.open(f"{C}/icon-512.png").resize((96, 96), Image.LANCZOS)
img.paste(icon, (x0 + 32, Y + 32), icon)
d.text((x0 + 148, Y + 44), "ChargeShield", font=font(FB, 30), fill=INK)
d.text((x0 + 148, Y + 86), "by OmniLertLab", font=font(FR, 19), fill=MUTED)
d.text((x0 + 32, Y + 164), "Signed waivers, access proof &", font=font(FR, 21), fill=INK)
d.text((x0 + 32, Y + 194), "early dispute warnings —", font=font(FR, 21), fill=INK)
d.text((x0 + 32, Y + 224), "before the chargeback lands.", font=font(FR, 21), fill=INK)
# Free chip
d.rounded_rectangle([x0 + 32, Y + CARD_H - 72, x0 + 196, Y + CARD_H - 32], radius=20, fill=EMERALD_DIM)
d.text((x0 + 50, Y + CARD_H - 64), "Free to install", font=font(FB, 19), fill=EMERALD)
d.text((x0 + 216, Y + CARD_H - 62), "Finance & Payments", font=font(FR, 18), fill=MUTED)

# --- placeholder neighbours ---------------------------------------------------
placeholder_card(x0 + CARD_W + GAP)
placeholder_card(x0 + 2 * (CARD_W + GAP))

# caption
d.text((72, 700), "Concept mock — ChargeShield card on a Whop Discover shelf. Neighbour tiles are blank placeholders;",
       font=font(FR, 20), fill=MUTED)
d.text((72, 732), "no ratings, installs, or reviews shown (none invented). Icon shown at true Discover-card size (96 px).",
       font=font(FR, 20), fill=MUTED)

img.save(f"{C}/discover-shelf.png")
print("wrote discover-shelf.png", img.size)
