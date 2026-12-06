#!/usr/bin/env python3
"""ChargeShield gallery composer — 8 slides, 1920x1080, PIL only ($0).

Sources: Playwright captures in raw/ (local vite preview of dist/, SHA-256
identical to the live Worker build; live routes curl-verified 200).
Framing per stageshow: every screenshot sits inside a browser-chrome frame;
never a raw unframed screenshot. Brand: obsidian #09090B, emerald #10B981,
amber #F59E0B, rose #F43F5E. No purple/cyan gradients. No em dashes in
slide copy (antislop R-02). Numbers are real (fees, pricing) or demo
fixtures labelled SAMPLE DATA.
"""
from PIL import Image, ImageDraw, ImageFont
import os

BASE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(BASE, "raw")
DSF = 2  # captures are deviceScaleFactor 2 (2880x1800 for a 1440x900 viewport)

BG = (9, 9, 11)
SURFACE = (17, 17, 20)
SURFACE2 = (22, 22, 26)
HAIRLINE = (255, 255, 255, 22)
INK = (250, 250, 250)
MUTED = (161, 161, 170)
EMERALD = (16, 185, 129)
AMBER = (245, 158, 11)
ROSE = (244, 63, 94)
DARK_ON_ACCENT = (9, 9, 11)

F_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
F_REG = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"


def font(size, bold=False):
    return ImageFont.truetype(F_BOLD if bold else F_REG, size)


def wrap(draw, text, fnt, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= max_w:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def rrect(d, box, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)


def visible_box(box_css, tw, th, ax=0.5, ay=0.5):
    """Sub-box of box_css (CSS px) that crop_fill keeps after aspect trim."""
    x0, y0, x1, y1 = box_css
    cw, ch = x1 - x0, y1 - y0
    ta = tw / th
    ca = cw / ch
    if ca > ta:  # too wide -> trim sides
        nw = ch * ta
        nx0 = x0 + (cw - nw) * ax
        return (nx0, y0, nx0 + nw, y1)
    nh = cw / ta
    ny0 = y0 + (ch - nh) * ay
    return (x0, ny0, x1, ny0 + nh)


def crop_fill(img, box_css, tw, th, ax=0.5, ay=0.5):
    """Crop CSS-px box from a DSF2 capture, anchor-crop to target aspect, resize.
    ax/ay anchor the crop (0=top/left, 0.5=center, 1=bottom/right)."""
    vx0, vy0, vx1, vy1 = visible_box(box_css, tw, th, ax, ay)
    crop = img.crop((int(vx0 * DSF), int(vy0 * DSF), int(vx1 * DSF), int(vy1 * DSF)))
    return crop.resize((tw, th), Image.LANCZOS)


def load(name):
    return Image.open(os.path.join(RAW, name)).convert("RGB")


def sample_badge(d, x_right, y):
    label = "SAMPLE DATA"
    f = font(20, bold=True)
    w = int(d.textlength(label, font=f)) + 28
    x0 = x_right - w
    rrect(d, [x0, y, x_right, y + 34], 17, fill=None, outline=AMBER, width=2)
    d.text((x0 + 14, y + 7), label, font=f, fill=AMBER)
    return x0


def header(d, slide, num, sample=False):
    icon = Image.open(os.path.join(BASE, "..", "icon-512.png")).convert("RGBA")
    icon = icon.resize((56, 56), Image.LANCZOS)
    # paste icon onto the slide image (passed via global)
    SLIDE.paste(icon, (80, 44), icon)
    d.text((148, 56), "ChargeShield", font=font(30, bold=True), fill=INK)
    d.text((148, 92), "Whop dispute defense", font=font(20), fill=MUTED)
    label = f"{num:02d} / 08"
    f = font(24, bold=True)
    w = int(d.textlength(label, font=f))
    x = 1840 - w
    if sample:
        x = sample_badge(d, 1840, 52) - 24 - w
    d.text((x, 58), label, font=f, fill=MUTED)


def headline(d, text, sub):
    d.text((80, 138), text, font=font(72, bold=True), fill=INK)
    lines = wrap(d, sub, font(27), 1760)
    y = 232
    for ln in lines:
        d.text((80, y), ln, font=font(27), fill=MUTED)
        y += 36
    return y


def footer(d, note=""):
    d.text((80, 1032), "ChargeShield  ·  hi@omnilert.tech", font=font(20), fill=MUTED)
    if note:
        f = font(20)
        w = int(d.textlength(note, font=f))
        d.text((1840 - w, 1032), note, font=f, fill=MUTED)


def browser_frame(img_src, box_css, frame, url, cursor_css=None, ay=0.5):
    """frame = (x, y, w, h). Returns nothing; draws on SLIDE. Chrome bar 54px."""
    x, y, w, h = frame
    d = ImageDraw.Draw(SLIDE)
    rrect(d, [x, y, x + w, y + h], 20, fill=SURFACE, outline=(255, 255, 255, 28), width=1)
    # chrome dots
    for i, c in enumerate([(244, 63, 94), (245, 158, 11), (16, 185, 129)]):
        cx = x + 28 + i * 26
        d.ellipse([cx - 6, y + 21, cx + 6, y + 33], fill=c)
    # url pill
    pill_w = 560
    px0 = x + (w - pill_w) // 2
    rrect(d, [px0, y + 13, px0 + pill_w, y + 41], 14, fill=SURFACE2)
    f = font(20)
    label = "chargeshield.yazduniaca.workers.dev" + url
    tw = int(d.textlength(label, font=f))
    d.text((px0 + (pill_w - tw) // 2, y + 17), label, font=f, fill=MUTED)
    # screenshot
    inner_x, inner_y = x + 2, y + 54
    inner_w, inner_h = w - 4, h - 56
    shot = crop_fill(img_src, box_css, inner_w, inner_h, ay=ay)
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, w, h], radius=20, fill=255)
    layer = Image.new("RGB", (w, h), SURFACE)
    layer.paste(shot, (2, 54))
    SLIDE.paste(layer, (x, y), mask)
    # redraw chrome over the mask seam
    d = ImageDraw.Draw(SLIDE)
    rrect(d, [x, y, x + w, y + h], 20, fill=None, outline=(255, 255, 255, 28), width=1)
    for i, c in enumerate([(244, 63, 94), (245, 158, 11), (16, 185, 129)]):
        cx = x + 28 + i * 26
        d.ellipse([cx - 6, y + 21, cx + 6, y + 33], fill=c)
    rrect(d, [px0, y + 13, px0 + pill_w, y + 41], 14, fill=SURFACE2)
    d.text((px0 + (pill_w - tw) // 2, y + 17), label, font=f, fill=MUTED)
    if cursor_css:
        cx0, cy0 = cursor_css
        # map source CSS point into frame coords via the VISIBLE sub-box
        vx0, vy0, vx1, vy1 = visible_box(box_css, inner_w, inner_h, ay=ay)
        fx = x + 2 + (cx0 - vx0) / (vx1 - vx0) * inner_w
        fy = y + 54 + (cy0 - vy0) / (vy1 - vy0) * inner_h
        draw_cursor(d, fx, fy)


def draw_cursor(d, x, y, s=1.0):
    pts = [(x, y), (x, y + 34 * s), (x + 9 * s, y + 25 * s), (x + 14 * s, y + 36 * s),
           (x + 18 * s, y + 34 * s), (x + 14 * s, y + 24 * s), (x + 24 * s, y + 24 * s)]
    d.polygon(pts, fill=(255, 255, 255), outline=(0, 0, 0))
    d.line(pts + [pts[0]], fill=(0, 0, 0), width=2)


def bento(d, x, y, w, h, title, body, accent=None, title_size=26, body_size=22, fill=SURFACE):
    rrect(d, [x, y, x + w, y + h], 16, fill=fill, outline=(255, 255, 255, 22), width=1)
    if accent:
        d.rounded_rectangle([x, y, x + 6, y + h], radius=3, fill=accent)
    tx = x + (22 if accent else 20)
    d.text((tx, y + 16), title, font=font(title_size, bold=True), fill=INK)
    lines = wrap(d, body, font(body_size), w - 44)
    ly = y + 16 + title_size + 12
    for ln in lines[:3]:
        d.text((tx, ly), ln, font=font(body_size), fill=MUTED)
        ly += body_size + 7


def new_slide():
    global SLIDE
    SLIDE = Image.new("RGB", (1920, 1080), BG)
    return ImageDraw.Draw(SLIDE)


def save(n):
    SLIDE.save(os.path.join(BASE, f"slide-{n:02d}.png"))
    print("saved", f"slide-{n:02d}.png")


# ---------------------------------------------------------------- slide 1
d = new_slide()
header(d, SLIDE, 1)
headline(d, "Every dispute arrives pre-answered",
         "ChargeShield gates your hub behind a signed refund-policy waiver, logs every "
         "member's access as proof, and warns you the moment a dispute or early fraud "
         "warning appears.")
browser_frame(load("g-landing-hero.png"), (60, 130, 1380, 540), (80, 316, 1760, 560), "/", ay=0)
steps = [
    ("1 · The gate", "Members sign your refund and access policy before they enter.", EMERALD),
    ("2 · The proof", "Every page view and content open is logged, with dates.", EMERALD),
    ("3 · The warning", "Early fraud warnings hit Discord and Telegram instantly.", AMBER),
    ("4 · The packet", "Waiver, access log, and receipt assemble into one packet.", EMERALD),
]
cw = (1760 - 3 * 20) // 4
for i, (t, b, a) in enumerate(steps):
    bento(d, 80 + i * (cw + 20), 900, cw, 110, t, b, accent=a, title_size=24, body_size=20)
footer(d, "$15/dispute fee  ·  $29/early-alert fee  ·  1% dispute-rate threshold")
save(1)

# ---------------------------------------------------------------- slide 2
d = new_slide()
header(d, SLIDE, 2, sample=True)
headline(d, "Members sign before they enter",
         "Policy v1.2, hash stored, timestamped. That signed row is the first page of "
         "every future evidence packet.")
browser_frame(load("g-demo-waiver-signed2.png"), (150, 240, 1300, 780), (80, 316, 1240, 636),
              "/demo", cursor_css=(198, 649), ay=0)
rx, rw = 1360, 480
rrect(d, [rx, 316, rx + rw, 952], 16, fill=SURFACE, outline=(255, 255, 255, 22), width=1)
d.text((rx + 22, 336), "Signed, sealed, stored", font=font(26, bold=True), fill=INK)
chips = [("Policy v1.2", "The exact policy every member accepts.", EMERALD),
         ("Hash stored", "sha256:9f2c… recorded with the signature.", EMERALD),
         ("Timestamped", "Signed Dec 6, 2026, 10:11 PM.", None)]
cy = 384
for t, b, a in chips:
    bento(d, rx + 14, cy, rw - 28, 118, t, b, accent=a, title_size=24, body_size=19, fill=SURFACE2)
    cy += 134
d.text((rx + 22, 796), "That signed row is the first page of", font=font(20), fill=MUTED)
d.text((rx + 22, 822), "every future evidence packet.", font=font(20), fill=MUTED)
d.text((rx + 22, 868), "Demo only: stored in memory for", font=font(20), fill=MUTED)
d.text((rx + 22, 894), "this page load and nowhere else.", font=font(20), fill=MUTED)
footer(d, "Demo view: sample data, nothing here touches real data")
save(2)

# ---------------------------------------------------------------- slide 3
d = new_slide()
header(d, SLIDE, 3, sample=True)
headline(d, "Every open logged as proof",
         "Every page view and content open is logged. When a member claims they never got "
         "what they paid for, the log says otherwise, with dates.")
browser_frame(load("g-dashboard-waivers2.png"), (100, 125, 1350, 695), (80, 316, 1180, 600),
              "/dashboard/biz_demo", ay=0)
rx, rw = 1300, 540
rrect(d, [rx, 316, rx + rw, 916], 16, fill=SURFACE, outline=(255, 255, 255, 22), width=1)
d.text((rx + 22, 336), "Access proof", font=font(26, bold=True), fill=INK)
d.text((rx + 22, 372), "From the packet for Jordan L. · $49", font=font(20), fill=MUTED)
events = [("Gate accepted", "Nov 18, 2026", EMERALD),
          ("Content opened", "Nov 18, 2026", EMERALD),
          ("Page viewed", "Nov 24, 2026", None),
          ("Content opened", "Dec 3, 2026", EMERALD),
          ("Page viewed", "Dec 4, 2026", None)]
ey = 420
d.line([rx + 30, 426, rx + 30, 426 + 4 * 46 + 12], fill=(70, 70, 78), width=2)
for label, when, dot in events:
    d.ellipse([rx + 24, ey + 6, rx + 36, ey + 18], fill=dot or MUTED)
    d.text((rx + 48, ey), label, font=font(23, bold=True), fill=INK)
    fw = int(d.textlength(when, font=font(20)))
    d.text((rx + rw - 22 - fw, ey + 2), when, font=font(20), fill=MUTED)
    ey += 46
lines = wrap(d, "Five logged opens before the dispute landed. The waiver and the log travel together into the packet.",
             font(21), rw - 44)
ly = 700
for ln in lines:
    d.text((rx + 22, ly), ln, font=font(21), fill=MUTED)
    ly += 29
footer(d, "Demo hub Northside Trading: sample data")
save(3)

# ---------------------------------------------------------------- slide 4
d = new_slide()
header(d, SLIDE, 4, sample=True)
headline(d, "Warned early. Deadline counting down.",
         "An early fraud warning is the warning shot before a full dispute and its $15 fee. "
         "ChargeShield pushes it to Discord and Telegram the moment Whop reports it.")
browser_frame(load("g-demo-warning.png"), (150, 150, 1300, 560), (80, 316, 1760, 560), "/demo")
cards = [("Early fraud warning · $49", "Visa · Ethoca. A $29 early-alert fee lands if it is not resolved in time.", AMBER),
         ("Evidence due in 1d 6h", "Jordan L. · $49 · fraudulent. Under 24 hours the countdown turns rose.", AMBER),
         ("Auto-refunded: prevented", "The RDR alert was refunded in time. No dispute, no packet needed.", EMERALD)]
for i, (t, b, a) in enumerate(cards):
    bento(d, 80 + i * (cw + 20), 900, cw, 110, t, b, accent=a, title_size=24, body_size=20)
footer(d, "Demo view: sample data, nothing here touches real data")
save(4)

# ---------------------------------------------------------------- slide 5
d = new_slide()
header(d, SLIDE, 5, sample=True)
headline(d, "Every open dispute, one screen",
         "Open disputes land here with their deadline counting down, the reason code, the "
         "card, the amount, and the fee at stake.")
browser_frame(load("g-dashboard-top.png"), (140, 430, 1300, 700), (80, 316, 1760, 400),
              "/dashboard/biz_demo")
cards = [("2 open disputes", "Need a response before their deadlines. Rose means open, emerald means won or prevented.", ROSE),
         ("Sam O. · $99 · 6h 59m left", "Unrecognized · Mastercard ·· 5555 · +$15 fee if lost. Under 24 hours, the countdown is rose.", ROSE),
         ("Jordan L. · $49 · 1d 6h left", "Fraudulent · Visa ·· 4242 · +$15 fee if lost. Between 24 and 48 hours, the countdown is amber.", AMBER)]
for i, (t, b, a) in enumerate(cards):
    bento(d, 80 + i * (cw + 20), 740, cw, 200, t, b, accent=a, title_size=26, body_size=21)
footer(d, "Demo hub Northside Trading: sample data")
save(5)

# ---------------------------------------------------------------- slide 6
d = new_slide()
header(d, SLIDE, 6, sample=True)
headline(d, "One click. Bank-ready packet.",
         "Waiver, access log, and billing receipt assemble into one printable evidence packet. "
         "You review it. You decide what to submit.")
browser_frame(load("g-demo-packet-full.png"), (140, 235, 1285, 1000), (80, 316, 900, 660),
              "/demo", cursor_css=(172, 706))
rx, rw = 1020, 820
rrect(d, [rx, 316, rx + rw, 976], 16, fill=SURFACE, outline=(255, 255, 255, 22), width=1)
d.text((rx + 22, 336), "Inside the packet", font=font(28, bold=True), fill=INK)
items = [("1 · Dispute summary", "$49 · fraudulent · Visa ·· 4242 · code 10.4"),
         ("2 · Signed waiver", "Alex M. · Policy v1.2 · sha256:9f2c… · signed Nov 18, 2026"),
         ("3 · Access-activity log", "Five logged opens, Nov 18 to Dec 4"),
         ("4 · Billing receipt", "Paid Nov 18 · pay_demo_014 · Stripe"),
         ("5 · Terms + policy", "Membership terms, refund disclosure")]
iy = 400
for t, s in items:
    d.text((rx + 22, iy), t, font=font(25, bold=True), fill=INK)
    d.text((rx + 22, iy + 32), s, font=font(22), fill=MUTED)
    iy += 84
d.line([rx + 22, 850, rx + rw - 22, 850], fill=(255, 255, 255, 22), width=1)
d.text((rx + 22, 874), "You review it. You decide what to submit.", font=font(24, bold=True), fill=EMERALD)
d.text((rx + 22, 908), "Printable. Stage extra evidence, then submit to Whop.", font=font(20), fill=MUTED)
footer(d, "Demo view: sample data, nothing here touches real data")
save(6)

# ---------------------------------------------------------------- slide 7
d = new_slide()
header(d, SLIDE, 7, sample=True)
headline(d, "Protected revenue, counted honestly",
         "Protected revenue is the membership revenue covered by a signed waiver. It is "
         "counted from real signed waivers and real payments, never estimated.")
browser_frame(load("g-landing-counters.png"), (150, 85, 860, 410), (80, 316, 1100, 520), "/", ay=0)
# rail: DSF3 donut clip (67%, legend excluded: the demo gauge legend counts
# disagree with the 67% win rate, see QC.md) + caption
rx, rw = 1220, 620
rrect(d, [rx, 316, rx + rw, 836], 16, fill=SURFACE, outline=(255, 255, 255, 22), width=1)
donut = Image.open(os.path.join(RAW, "g-gauge-donut.png")).convert("RGB").resize((440, 440), Image.LANCZOS)
cmask = Image.new("L", (440, 440), 0)
ImageDraw.Draw(cmask).ellipse([0, 0, 440, 440], fill=255)
SLIDE.paste(donut, (rx + 90, 340), cmask)
d.text((rx + 22, 796), "Dispute win rate, live from the dashboard.", font=font(20), fill=MUTED)
cards = [("Counted, not estimated", "The gauge stays empty until your first dispute is decided. ChargeShield never invents a win rate.", EMERALD),
         ("What the dashboard shows", "Sample data below. Connect your hub and the same screens show your real numbers.", None)]
cw2 = (1760 - 20) // 2
for i, (t, b, a) in enumerate(cards):
    bento(d, 80 + i * (cw2 + 20), 860, cw2, 150, t, b, accent=a, title_size=26, body_size=21)
footer(d, "Sample data: $1,847 protected · 67% win rate · 4 waivers signed")
save(7)

# ---------------------------------------------------------------- slide 8
d = new_slide()
header(d, SLIDE, 8)
headline(d, "Free to install. Pro when it pays.",
         "One $15 dispute fee pays for a month of Pro. Annual billing saves two months on "
         "Pro and Scale.")
browser_frame(load("g-landing-pricing.png"), (140, 270, 1300, 680), (80, 316, 1760, 600), "/#pricing")
# CTA bar
rrect(d, [80, 940, 1840, 1010], 16, fill=EMERALD)
d.text((112, 958), "Install free", font=font(30, bold=True), fill=DARK_ON_ACCENT)
d.text((330, 966), "Free $0  ·  Pro $39/mo ($390/yr)  ·  Scale $99/mo ($990/yr). Billed through Whop; cancel anytime.",
       font=font(23), fill=DARK_ON_ACCENT)
f = font(20, bold=True)
note = "hi@omnilert.tech"
w = int(d.textlength(note, font=f))
d.text((1840 - 32 - w, 963), note, font=f, fill=DARK_ON_ACCENT)
footer(d, "Suite: PulseKeep  ·  pulsekeep.yazduniaca.workers.dev")
save(8)
print("ALL DONE")
