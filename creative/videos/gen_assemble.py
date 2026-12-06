#!/usr/bin/env python3
"""Generate FFmpeg filter scripts for the ChargeShield 45s intro + 15s ad hook.
Pattern: proven PulseKeep raw-FFmpeg filter-script assembly (no `#` comments
in filter-script files). Captions via drawtext textfile= (no inline escaping).
SFX: CC0 Freesound, mixed with adelay+amix, apad+atrim to full duration.
"""
import os

VID = "/home/hatch/workspace/whop-studio/apps/chargeshield/creative/videos"
CAP = os.path.join(VID, "capture")
SFX = os.path.join(VID, "sfx")
ASM = os.path.join(VID, "assemble")
TXT = os.path.join(ASM, "text")
SHIELD = "/home/hatch/workspace/omnilertlab-brand/logo/shield/omnilertlab-shield-transparent-white-512.png"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONTB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
os.makedirs(TXT, exist_ok=True)

# --- caption / card text files (no trailing newline) ---
texts = {
    "c1": "A dispute you never saw coming.",
    "c2": "$15 fee. 1% threshold. No warning.",
    "c3": "Every member signs before they access.",
    "c4": "Signed, timestamped \u2014 proof from day one.",
    "c5": "The warning lands before the dispute.",
    "c6": "Countdown live. Hours to respond.",
    "c7": "Waiver + access log + receipt \u2014 one packet.",
    "c8": "One packet. Ready to submit.",
    "h1": "$15 fee + a dispute you never saw coming",
    "h2": "One signed waiver. Proof already built.",
    "h3": "Warned early. Packet ready to submit.",
    "brand": "ChargeShield",
    "price": "Free $0 \u00b7 Pro $39/mo",
    "url": "Try the live demo \u2014 chargeshield.yazduniaca.workers.dev",
    "demo": "Try the live demo",
    "url2": "chargeshield.yazduniaca.workers.dev",
}
for k, v in texts.items():
    open(os.path.join(TXT, k + ".txt"), "w", encoding="utf-8").write(v)

INTRO_CAPS = [("c1", 0.5, 3.9), ("c2", 4.0, 7.9), ("c3", 8.1, 14.9),
              ("c4", 15.0, 21.9), ("c5", 22.1, 27.9), ("c6", 28.0, 33.9),
              ("c7", 34.1, 37.9), ("c8", 38.0, 41.9)]
HOOK_CAPS = [("h1", 0.2, 2.4), ("h2", 2.6, 7.9), ("h3", 8.1, 11.9)]

def cap_chain(caps, fontsize, boxborderw, y):
    out = []
    for name, a, b in caps:
        out.append(
            f"drawtext=fontfile={FONT}:textfile={TXT}/{name}.txt:fontsize={fontsize}"
            f":fontcolor=white:box=1:boxcolor=black@0.45:boxborderw={boxborderw}:expansion=none"
            f":x=(w-text_w)/2:y={y}:enable='between(t,{a},{b})'")
    return ",".join(out)


def sfx_chain(tick_ms, chime_ms, paper_ms, dur):
    return [
        f"[2:a]volume=0.9,adelay={tick_ms}|{tick_ms}[tick]",
        f"[3:a]volume=0.8,adelay={chime_ms}|{chime_ms}[chime]",
        f"[4:a]volume=0.5,adelay={paper_ms}|{paper_ms}[paper]",
        f"[tick][chime][paper]amix=inputs=3:duration=longest:normalize=0,apad,atrim=0:{dur}[aout]",
    ]

def card_block(prefix, W, H, shield_px, brand_fs, brand_y, extra):
    """Title/end card chains. extra = list of (textfile, fontsize, fontcolor, y)."""
    s = []
    s.append(f"[1:v]scale={shield_px}:{shield_px}[{prefix}sh]")
    s.append(f"color=c=0x09090B:s={W}x{H}:d=3:r=30[{prefix}bg]")
    return s

def build_middle(name, takes, W, H, target, leak_crop=None, pad=1):
    """takes: list of (file, start, end). leak_crop: (x,y,w,h) applied to first take only.
    25->30fps conversion loses ~0.1s per middle, so pad with cloned last frames
    and trim to the exact target duration. pad: seconds of cloned-frame padding
    (1 default; 2 when a take ran short, e.g. vertical take2v 14.2s < 15.3s trim)."""
    lines = []
    for i, (f, a, b) in enumerate(takes):
        chain = f"[{i}:v]trim=start={a}:end={b},setpts=PTS-STARTPTS"
        if leak_crop and i == 0:
            x, y, w, h = leak_crop
            chain += f",crop={w}:{h}:{x}:{y},scale={W}:{H}"
        chain += f",fps=30,format=yuv420p[v{i}]"
        lines.append(chain)
    ins = "".join(f"[v{i}]" for i in range(len(takes)))
    lines.append(f"{ins}concat=n={len(takes)}:v=1:a=0[catv]")
    lines.append(f"[catv]tpad=stop_mode=clone:stop_duration={pad},trim=end={target}[out]")
    open(os.path.join(ASM, name), "w").write(";\n".join(lines) + "\n")

def build_intro(name, W, H, cap_fs, cap_bw, cap_y,
                title_sh, title_sh_y, title_fs, title_by,
                end_sh, end_sh_y, end_fs, end_by, price_fs, price_y, url_lines, dur, sfx):
    """url_lines: list of (textfile, fontsize, y) for the end card bottom lines."""
    L = []
    L.append(f"[1:v]scale={title_sh}:{title_sh}[tsh]")
    L.append(f"[1:v]scale={end_sh}:{end_sh}[esh]")
    L.append(f"color=c=0x09090B:s={W}x{H}:d=3:r=30[tbg]")
    L.append(f"[tbg][tsh]overlay=(W-w)/2:{title_sh_y}[tbg2]")
    L.append(f"[tbg2]drawtext=fontfile={FONTB}:textfile={TXT}/brand.txt:fontsize={title_fs}"
             f":fontcolor=white:x=(w-text_w)/2:y={title_by}:expansion=none[title]")
    L.append(f"color=c=0x09090B:s={W}x{H}:d=3:r=30[ebg]")
    L.append(f"[ebg][esh]overlay=(W-w)/2:{end_sh_y}[ebg2]")
    L.append(f"[ebg2]drawtext=fontfile={FONTB}:textfile={TXT}/brand.txt:fontsize={end_fs}"
             f":fontcolor=white:x=(w-text_w)/2:y={end_by}:expansion=none[ebg3]")
    L.append(f"[ebg3]drawtext=fontfile={FONT}:textfile={TXT}/price.txt:fontsize={price_fs}"
             f":fontcolor=0x10B981:x=(w-text_w)/2:y={price_y}:expansion=none[ebg4]")
    prev = "ebg4"
    for j, (tf, fs, y) in enumerate(url_lines):
        L.append(f"[{prev}]drawtext=fontfile={FONT}:textfile={TXT}/{tf}.txt:fontsize={fs}"
                 f":fontcolor=white:x=(w-text_w)/2:y={y}:expansion=none[ebg{5 + j}]")
        prev = f"ebg{5 + j}"
    L.append(f"[title][0:v][{prev}]concat=n=3:v=1:a=0[cat]")
    L.append(f"[cat]{cap_chain(INTRO_CAPS, cap_fs, cap_bw, cap_y)},"
             f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur - 0.5}:d=0.5[out]")
    L.extend(sfx_chain(*sfx, dur))
    open(os.path.join(ASM, name), "w").write(";\n".join(L) + "\n")

def build_hook(name, W, H, cap_fs, cap_bw, cap_y,
               end_sh, end_sh_y, end_fs, end_by, price_fs, price_y, url_lines, dur, sfx):
    L = []
    L.append(f"[1:v]scale={end_sh}:{end_sh}[esh]")
    L.append(f"color=c=0x09090B:s={W}x{H}:d=3:r=30[ebg]")
    L.append(f"[ebg][esh]overlay=(W-w)/2:{end_sh_y}[ebg2]")
    L.append(f"[ebg2]drawtext=fontfile={FONTB}:textfile={TXT}/brand.txt:fontsize={end_fs}"
             f":fontcolor=white:x=(w-text_w)/2:y={end_by}:expansion=none[ebg3]")
    L.append(f"[ebg3]drawtext=fontfile={FONT}:textfile={TXT}/price.txt:fontsize={price_fs}"
             f":fontcolor=0x10B981:x=(w-text_w)/2:y={price_y}:expansion=none[ebg4]")
    prev = "ebg4"
    for j, (tf, fs, y) in enumerate(url_lines):
        L.append(f"[{prev}]drawtext=fontfile={FONT}:textfile={TXT}/{tf}.txt:fontsize={fs}"
                 f":fontcolor=white:x=(w-text_w)/2:y={y}:expansion=none[ebg{5 + j}]")
        prev = f"ebg{5 + j}"
    L.append(f"[0:v][{prev}]concat=n=2:v=1:a=0[cat]")
    L.append(f"[cat]{cap_chain(HOOK_CAPS, cap_fs, cap_bw, cap_y)},"
             f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur - 0.5}:d=0.5[out]")
    L.extend(sfx_chain(*sfx, dur))
    open(os.path.join(ASM, name), "w").write(";\n".join(L) + "\n")

# ---------- middles (39s intro / 12s hook) ----------
# Desktop trims (this run's capture logs): take1 scroll settles ~3.7s;
# take2 click 4.7s; take3 EW click 3.1s / OD click 7.6s; take4 packet click 1.6s.
# take3 starts 2.6 so the EW tab (not the unsigned waiver tab) is under caption c5.
build_middle("middle_16x9.txt", [
    (f"{CAP}/take1-problem.webm", 1.3, 6.3),
    (f"{CAP}/take2-waiver.webm", 1.3, 15.3),
    (f"{CAP}/take3-warning.webm", 2.6, 13.3),
    (f"{CAP}/take4-packet.webm", 2.0, 11.3),
], 1920, 1080, 39)
# Vertical trims: take1v scroll settles ~5.0s; take2v click 4.6s; take3v EW 2.9s / OD 7.5s;
# take4v packet click ~2.0s. take3v starts 2.4 for the same c5 reason; total 38.2s,
# tpad clones the last packet frames to reach 39s (harmless hold under c8).
# take2v ran short this run (14.20s total, trim end 15.3 unreachable -> 12.9s real):
# take1v extended to 7.3s and pad=2s cloned packet frames fill the rest.
build_middle("middle_9x16.txt", [
    (f"{CAP}/take1v-problem.webm", 1.3, 7.3),
    (f"{CAP}/take2v-waiver.webm", 1.3, 15.3),
    (f"{CAP}/take3v-warning.webm", 2.4, 13.3),
    (f"{CAP}/take4v-packet.webm", 3.2, 11.5),
], 608, 1080, 39, pad=2)
# Hook middles: leak (tight crop-zoom on hero fee line, desktop only) + waiver click +
# countdown + packet.
build_middle("hook_middle_16x9.txt", [
    (f"{CAP}/take1-problem.webm", 1.3, 3.8),
    (f"{CAP}/take2-waiver.webm", 3.0, 8.5),
    (f"{CAP}/take3-warning.webm", 7.0, 9.0),
    (f"{CAP}/take4-packet.webm", 2.2, 4.2),
], 1920, 1080, 12, leak_crop=(160, 380, 1600, 900))
build_middle("hook_middle_9x16.txt", [
    (f"{CAP}/take1v-problem.webm", 1.3, 3.8),
    (f"{CAP}/take2v-waiver.webm", 3.5, 9.0),
    (f"{CAP}/take3v-warning.webm", 8.0, 10.0),
    (f"{CAP}/take4v-packet.webm", 3.6, 5.6),
], 608, 1080, 12)

# ---------- final assemblies ----------
# 16:9 intro: title shield 200 @ y396, brand 64 @ y620; end shield 140 @ y380,
# brand 56 @ y544, price 40 @ y616, url 28 @ y672.
build_intro("intro_16x9.txt", 1920, 1080, 34, 12, "h-100",
            200, 396, 64, 620, 140, 380, 56, 544, 40, 616, [("url", 28, 672)], 45, (11400, 22600, 34100))
# 9:16 intro: title shield 160 @ y426, brand 48 @ y606; end shield 120 @ y392,
# brand 44 @ y532, price 32 @ y590, url split to two 22px lines.
build_intro("intro_9x16.txt", 608, 1080, 26, 8, "h-120",
            160, 426, 48, 606, 120, 392, 44, 532, 32, 590, [("demo", 22, 636), ("url2", 22, 666)], 45, (11500, 22500, 34200))
# Hooks reuse the end-card geometry.
build_hook("hook_16x9.txt", 1920, 1080, 34, 12, "h-100",
           140, 380, 56, 544, 40, 616, [("url", 28, 672)], 15, (4200, 8600, 10000))
build_hook("hook_9x16.txt", 608, 1080, 26, 8, "h-120",
           120, 392, 44, 532, 32, 590, [("demo", 22, 636), ("url2", 22, 666)], 15, (3800, 8000, 10000))

print("filter scripts written to", ASM)
for f in sorted(os.listdir(ASM)):
    if f.endswith(".txt"):
        print(" ", f)
