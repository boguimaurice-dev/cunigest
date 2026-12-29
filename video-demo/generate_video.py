#!/usr/bin/env python3
"""Génère la vidéo de démonstration CuniGest.

Sortie : video-demo/cunigest-demo.mp4
Format : MP4 H.264 (yuv420p), 1080x1920, 30 i/s, faststart, sans audio.

Aucune ressource externe n'est téléchargée : seules les captures de
docs/screenshots/, les polices système Windows et des formes dessinées
par code (Pillow) sont utilisées.

Usage :
    C:\\Python314\\python.exe video-demo\\generate_video.py
    C:\\Python314\\python.exe video-demo\\generate_video.py --preview
"""
from __future__ import annotations

import argparse
import math
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "video-demo"
SHOTS = ROOT / "docs" / "screenshots"
OUT_MP4 = OUT_DIR / "cunigest-demo.mp4"

W, H, FPS = 1080, 1920, 30
TRANS = 0.40  # durée d'un fondu enchaîné (s)

# Palette
CREAM = (245, 241, 231)
GREEN = (31, 107, 79)
GREEN_DARK = (22, 78, 58)
DARK = (28, 42, 36)
MUTED = (92, 107, 99)
WHITE = (255, 253, 248)
SAGE = (227, 239, 232)
SAGE_LIGHT = (235, 243, 237)
AMBER = (214, 138, 46)
AMBER_SOFT = (247, 231, 207)
LINE = (228, 220, 203)

URL = "boguimaurice-dev.github.io/cunigest"

# Polices système Windows (accents français + ligature œ)
FONT_REG = Path(r"C:\Windows\Fonts\segoeui.ttf")
FONT_BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")
if not FONT_REG.exists() or not FONT_BOLD.exists():  # secours
    FONT_REG = Path(r"C:\Windows\Fonts\arial.ttf")
    FONT_BOLD = Path(r"C:\Windows\Fonts\arialbd.ttf")

_font_cache: dict[tuple[int, bool], ImageFont.FreeTypeFont] = {}


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    key = (size, bold)
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(str(FONT_BOLD if bold else FONT_REG), size)
    return _font_cache[key]


# --------------------------------------------------------------------------
# Utilitaires
# --------------------------------------------------------------------------
def clamp01(x: float) -> float:
    return 0.0 if x < 0 else 1.0 if x > 1 else x


def ease_out(x: float) -> float:
    x = clamp01(x)
    return 1 - (1 - x) ** 3


def ease_in_out(x: float) -> float:
    x = clamp01(x)
    return x * x * (3 - 2 * x)


def prog(t: float, start: float, dur: float) -> float:
    """Progression 0..1 d'une animation démarrant à `start` pendant `dur`."""
    if dur <= 0:
        return 1.0 if t >= start else 0.0
    return clamp01((t - start) / dur)


def comp(base: Image.Image, layer: Image.Image | None, x: float, y: float, alpha: float = 1.0) -> None:
    """Composite un calque RGBA sur une base RGBA avec opacité globale."""
    if layer is None or alpha <= 0.003:
        return
    if alpha < 0.997:
        lut = [int(i * alpha) for i in range(256)]
        layer = layer.copy()
        layer.putalpha(layer.getchannel("A").point(lut))
    base.alpha_composite(layer, dest=(int(round(x)), int(round(y))))


def wrap_text(text: str, fnt: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    lines: list[str] = []
    for para in text.split("\n"):
        words = para.split()
        cur = ""
        for w in words:
            test = (cur + " " + w).strip()
            if not cur or fnt.getlength(test) <= max_width:
                cur = test
            else:
                lines.append(cur)
                cur = w
        lines.append(cur)
    return lines


def text_layer(lines: list[str], fnt: ImageFont.FreeTypeFont, fill: tuple, line_h: int) -> Image.Image:
    """Calque RGBA contenant des lignes centrées horizontalement."""
    max_w = max(fnt.getlength(l) for l in lines)
    w = int(math.ceil(max_w)) + 24
    h = line_h * len(lines) + 16
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, l in enumerate(lines):
        d.text((w / 2, 8 + line_h * (i + 0.5)), l, font=fnt, fill=fill, anchor="mm")
    return layer


def pill_layer(text: str, fnt: ImageFont.FreeTypeFont, bg: tuple, fg: tuple,
               pad_x: int = 40, h: int = 76, radius: int | None = None,
               border: tuple | None = None, border_w: int = 3) -> Image.Image:
    tw = fnt.getlength(text)
    w = int(math.ceil(tw)) + pad_x * 2
    radius = h // 2 if radius is None else radius
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if border is not None:
        d.rounded_rectangle([1, 1, w - 2, h - 2], radius=radius, fill=bg, outline=border, width=border_w)
    else:
        d.rounded_rectangle([0, 0, w - 1, h - 1], radius=radius, fill=bg)
    d.text((w / 2, h / 2 - 1), text, font=fnt, fill=fg, anchor="mm")
    return layer


def shadow_layer(w: int, h: int, radius: int, blur: int = 30,
                 offset: tuple[int, int] = (0, 18), opacity: int = 70,
                 color: tuple = DARK) -> tuple[Image.Image, int]:
    """Ombre portée douce autour d'un rectangle arrondi de taille w x h.

    Retourne (calque, marge) ; le rectangle est positionné à (marge, marge).
    """
    pad = blur * 3
    lw, lh = w + pad * 2, h + pad * 2
    layer = Image.new("RGBA", (lw, lh), color + (0,))
    d = ImageDraw.Draw(layer)
    ox, oy = offset
    d.rounded_rectangle(
        [pad + ox, pad + oy, pad + ox + w - 1, pad + oy + h - 1],
        radius=radius, fill=color + (opacity,),
    )
    return layer.filter(ImageFilter.GaussianBlur(blur)), pad


def rounded_layer(w: int, h: int, radius: int, fill: tuple,
                  border: tuple | None = None, border_w: int = 3) -> Image.Image:
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if border is not None:
        d.rounded_rectangle([1, 1, w - 2, h - 2], radius=radius, fill=fill, outline=border, width=border_w)
    else:
        d.rounded_rectangle([0, 0, w - 1, h - 1], radius=radius, fill=fill)
    return layer


# --------------------------------------------------------------------------
# Icônes et logo dessinés par code (suréchantillonnage 4x puis réduction)
# --------------------------------------------------------------------------
def _downscale(img: Image.Image, size: int) -> Image.Image:
    return img.resize((size, size), Image.LANCZOS)


def icon_rabbit(size: int, color: tuple = GREEN, inner: tuple = CREAM,
                eyes: tuple = DARK, nose: tuple = AMBER) -> Image.Image:
    """Tête de lapin stylisée."""
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))

    def rotated_ellipse(w: float, h: float, cx: float, cy: float, angle: float, fill: tuple) -> None:
        layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.ellipse([cx * s - w * s / 2, cy * s - h * s / 2, cx * s + w * s / 2, cy * s + h * s / 2], fill=fill)
        layer = layer.rotate(angle, resample=Image.BICUBIC, center=(cx * s, cy * s))
        img.alpha_composite(layer)

    # oreilles (tracées avant la tête)
    rotated_ellipse(0.165, 0.48, 0.385, 0.295, 10, color + (255,))
    rotated_ellipse(0.165, 0.48, 0.615, 0.295, -10, color + (255,))
    rotated_ellipse(0.072, 0.33, 0.385, 0.315, 10, inner + (255,))
    rotated_ellipse(0.072, 0.33, 0.615, 0.315, -10, inner + (255,))

    d = ImageDraw.Draw(img)
    # tête
    d.ellipse([0.225 * s, 0.375 * s, 0.775 * s, 0.845 * s], fill=color + (255,))
    # joues / museau clair
    d.ellipse([0.395 * s, 0.655 * s, 0.605 * s, 0.815 * s], fill=inner + (255,))
    # yeux
    for ex in (0.405, 0.595):
        d.ellipse([(ex - 0.032) * s, (0.585 - 0.034) * s, (ex + 0.032) * s, (0.585 + 0.034) * s],
                  fill=eyes + (255,))
        d.ellipse([(ex - 0.018) * s, (0.572 - 0.018) * s, (ex + 0.004) * s, (0.594 - 0.018) * s],
                  fill=WHITE + (255,))
    # nez
    d.ellipse([0.468 * s, 0.664 * s, 0.532 * s, 0.702 * s], fill=nose + (255,))
    return _downscale(img, size)


def icon_heart(size: int, color: tuple = GREEN) -> Image.Image:
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(160):
        t = 2 * math.pi * i / 160
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((s * 0.5 + x * s * 0.0285, s * 0.50 + y * s * 0.0285))
    d.polygon(pts, fill=color + (255,))
    return _downscale(img, size)


def icon_cross(size: int, color: tuple = GREEN) -> Image.Image:
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(s * 0.06)
    d.rounded_rectangle([0.405 * s, 0.16 * s, 0.595 * s, 0.84 * s], radius=r, fill=color + (255,))
    d.rounded_rectangle([0.16 * s, 0.405 * s, 0.84 * s, 0.595 * s], radius=r, fill=color + (255,))
    return _downscale(img, size)


def icon_bowl(size: int, color: tuple = GREEN, grain: tuple = AMBER) -> Image.Image:
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # grains au-dessus du bol
    for gx, gy, gr in ((0.36, 0.30, 0.058), (0.50, 0.235, 0.062), (0.64, 0.30, 0.058)):
        d.ellipse([(gx - gr) * s, (gy - gr) * s, (gx + gr) * s, (gy + gr) * s], fill=grain + (255,))
    # cuve du bol
    d.pieslice([0.15 * s, 0.30 * s, 0.85 * s, 1.00 * s], 0, 180, fill=color + (255,))
    # rebord
    d.rounded_rectangle([0.11 * s, 0.40 * s, 0.89 * s, 0.52 * s], radius=int(s * 0.055), fill=color + (255,))
    # reflet clair
    d.rounded_rectangle([0.30 * s, 0.60 * s, 0.45 * s, 0.645 * s], radius=int(s * 0.022), fill=CREAM + (210,))
    return _downscale(img, size)


def icon_economy(size: int, color: tuple = GREEN, coin: tuple = AMBER) -> Image.Image:
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    base_y = 0.84 * s
    for cx, top, col in ((0.26, 0.52, color), (0.47, 0.38, color), (0.68, 0.24, color)):
        d.rounded_rectangle([(cx - 0.068) * s, top * s, (cx + 0.068) * s, base_y],
                            radius=int(s * 0.035), fill=col + (255,))
    # pièce
    cxx, cyy, rr = 0.74 * s, 0.24 * s, 0.135 * s
    d.ellipse([cxx - rr, cyy - rr, cxx + rr, cyy + rr], fill=coin + (255,))
    d.ellipse([cxx - rr * 0.78, cyy - rr * 0.78, cxx + rr * 0.78, cyy + rr * 0.78],
              outline=WHITE + (210,), width=max(2, int(s * 0.012)))
    f = font(int(s * 0.20), bold=True)
    d.text((cxx, cyy - s * 0.005), "F", font=f, fill=WHITE + (255,), anchor="mm")
    return _downscale(img, size)


def icon_check(size: int, bg: tuple = AMBER_SOFT, fg: tuple = GREEN) -> Image.Image:
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([0, 0, s - 1, s - 1], fill=bg + (255,))
    pts = [(0.29 * s, 0.52 * s), (0.44 * s, 0.67 * s), (0.72 * s, 0.36 * s)]
    d.line(pts, fill=fg + (255,), width=int(s * 0.085), joint="curve")
    for p in pts:
        r = s * 0.042
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=fg + (255,))
    return _downscale(img, size)


def logo_layer(card: int = 240, pad: int = 44) -> tuple[Image.Image, int]:
    """Carte arrondie claire avec tête de lapin verte + ombre douce."""
    layer = Image.new("RGBA", (card + pad * 2, card + pad * 2), (0, 0, 0, 0))
    sh, _ = shadow_layer(card, card, int(card * 0.28), blur=26, offset=(0, 16), opacity=64)
    layer.alpha_composite(sh, dest=(pad - 78, pad - 78))
    card_img = rounded_layer(card, card, int(card * 0.28), WHITE + (255,), border=LINE + (255,), border_w=3)
    layer.alpha_composite(card_img, dest=(pad, pad))
    rabbit = icon_rabbit(int(card * 0.74))
    layer.alpha_composite(rabbit, dest=(pad + (card - rabbit.width) // 2, pad + int(card * 0.12)))
    return layer, pad


# --------------------------------------------------------------------------
# Fonds décoratifs
# --------------------------------------------------------------------------
def build_bg(accent: str = "sage") -> Image.Image:
    img = Image.new("RGBA", (W, H), CREAM + (255,))
    d = ImageDraw.Draw(img)
    # grands disques doux hors cadre
    d.ellipse([W - 300, -360, W + 420, 360], fill=SAGE + (255,))
    d.ellipse([-360, H - 420, 340, H + 280], fill=(238, 231, 217, 255))
    d.ellipse([-180, -220, 220, 180], fill=SAGE_LIGHT + (255,))
    if accent == "amber":
        d.ellipse([W - 250, H - 330, W + 230, H + 150], fill=AMBER_SOFT + (255,))
    else:
        d.ellipse([W - 240, H - 300, W + 200, H + 140], fill=SAGE + (255,))
    # petit anneau décoratif
    d.ellipse([78, 196, 138, 256], outline=GREEN + (60,), width=6)
    return img


# --------------------------------------------------------------------------
# Téléphone et écrans
# --------------------------------------------------------------------------
SCREEN_W, SCREEN_H = 588, 1272
BEZEL = 26
PHONE_W, PHONE_H = SCREEN_W + 2 * BEZEL, SCREEN_H + 2 * BEZEL  # 640 x 1324
PHONE_R = 74
SCREEN_R = 44
PHONE_TOP = 250
PHONE_X = (W - PHONE_W) // 2

_screen_mask: Image.Image | None = None


def screen_mask() -> Image.Image:
    global _screen_mask
    if _screen_mask is None:
        m = Image.new("L", (SCREEN_W, SCREEN_H), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, SCREEN_W - 1, SCREEN_H - 1], radius=SCREEN_R, fill=255)
        _screen_mask = m
    return _screen_mask


def build_phone_frame() -> Image.Image:
    """Cadre sombre du téléphone, écran évidé (transparent)."""
    body = Image.new("RGBA", (PHONE_W, PHONE_H), (27, 40, 34, 255))
    d = ImageDraw.Draw(body)
    # liseré extérieur plus clair
    d.rounded_rectangle([2, 2, PHONE_W - 3, PHONE_H - 3], radius=PHONE_R - 2,
                        outline=(58, 78, 69, 255), width=4)
    m = Image.new("L", (PHONE_W, PHONE_H), 0)
    dm = ImageDraw.Draw(m)
    dm.rounded_rectangle([0, 0, PHONE_W - 1, PHONE_H - 1], radius=PHONE_R, fill=255)
    dm.rounded_rectangle([BEZEL, BEZEL, BEZEL + SCREEN_W - 1, BEZEL + SCREEN_H - 1], radius=SCREEN_R, fill=0)
    body.putalpha(m)
    return body


def load_shot(name: str) -> Image.Image:
    return Image.open(SHOTS / name).convert("RGB")


def blurred_shot(name: str, blur: float = 5.5) -> Image.Image:
    src = load_shot(name).filter(ImageFilter.GaussianBlur(blur))
    wash = Image.new("RGB", src.size, CREAM)
    return Image.blend(src, wash, 0.42)


def zoom_shot(src: Image.Image, zoom: float) -> Image.Image:
    sw, sh = src.size
    cw, ch = sw / zoom, sh / zoom
    left, top = (sw - cw) / 2, (sh - ch) / 2
    return src.resize((SCREEN_W, SCREEN_H), Image.LANCZOS, box=(left, top, left + cw, top + ch))


def rounded_screen(screen_rgb: Image.Image) -> Image.Image:
    rgba = screen_rgb.convert("RGBA")
    rgba.putalpha(screen_mask())
    return rgba


# --------------------------------------------------------------------------
# Scènes
# --------------------------------------------------------------------------
class Scene:
    duration: float

    def render(self, t: float) -> Image.Image:  # pragma: no cover - interface
        raise NotImplementedError


class IntroScene(Scene):
    duration = 3.6

    def __init__(self) -> None:
        self.bg = build_bg()
        self.logo, self.logo_pad = logo_layer(250)
        self.title = text_layer(["CuniGest"], font(170, True), DARK + (255,), 200)
        self.subtitle = text_layer(
            wrap_text("L’app de gestion de votre élevage de lapins", font(60), 860),
            font(60), DARK + (255,), 82,
        )
        self.url_pill = pill_layer(URL, font(43, True), GREEN + (255,), WHITE + (255,), pad_x=52, h=116)
        chips = ["PWA installable", "Hors ligne", "FCFA"]
        cf = font(38, True)
        self.chips = [pill_layer(c, cf, SAGE + (255,), GREEN_DARK + (255,), pad_x=36, h=78) for c in chips]

    def render(self, t: float) -> Image.Image:
        base = self.bg.copy()

        # logo : apparition avec léger zoom
        e_logo = ease_out(prog(t, 0.05, 0.55))
        if e_logo > 0:
            scale = 0.82 + 0.18 * e_logo
            lw, lh = self.logo.size
            logo = self.logo.resize((max(1, int(lw * scale)), max(1, int(lh * scale))), Image.LANCZOS)
            cx = W / 2
            top = 330
            comp(base, logo, cx - logo.width / 2, top + (lh - logo.height) / 2, alpha=e_logo)

        # titre
        e_title = ease_out(prog(t, 0.28, 0.55))
        comp(base, self.title, (W - self.title.width) / 2, 700 + (1 - e_title) * 46, alpha=e_title)

        # barre d'accent ambre qui s'étire
        e_bar = ease_out(prog(t, 0.5, 0.5))
        if e_bar > 0:
            bw = int(150 * e_bar)
            bar = rounded_layer(bw, 12, 6, AMBER + (255,))
            comp(base, bar, (W - bw) / 2, 905, alpha=1)

        # sous-titre
        e_sub = ease_out(prog(t, 0.55, 0.6))
        comp(base, self.subtitle, (W - self.subtitle.width) / 2, 965 + (1 - e_sub) * 34, alpha=e_sub)

        # pastilles
        gap = 22
        total = sum(c.width for c in self.chips) + gap * (len(self.chips) - 1)
        x = (W - total) / 2
        for i, chip in enumerate(self.chips):
            e = ease_out(prog(t, 0.8 + i * 0.09, 0.5))
            comp(base, chip, x, 1170 + (1 - e) * 26, alpha=e)
            x += chip.width + gap

        # URL
        e_url = ease_out(prog(t, 1.05, 0.55))
        comp(base, self.url_pill, (W - self.url_pill.width) / 2, 1340 + (1 - e_url) * 40, alpha=e_url)

        # mention bas de page
        foot = text_layer(["Animaux · Reproduction · Santé · Économie"], font(40), MUTED + (255,), 54)
        e_foot = ease_out(prog(t, 1.35, 0.6))
        comp(base, foot, (W - foot.width) / 2, 1560 + (1 - e_foot) * 20, alpha=e_foot)

        return base.convert("RGB")


class PhoneScene(Scene):
    """Capture mobile dans un cadre de téléphone + légende."""

    def __init__(self, shot: str, tag: str, caption: str, duration: float,
                 blur: bool = False, zoom_to: float = 1.04) -> None:
        self.duration = duration
        self.bg = build_bg()
        self.src = blurred_shot(shot) if blur else load_shot(shot)
        self.zoom_to = zoom_to
        self.frame = build_phone_frame()
        self.shadow, self.shadow_pad = shadow_layer(PHONE_W, PHONE_H, PHONE_R, blur=38, offset=(0, 28), opacity=78)
        self.tag = pill_layer(tag, font(33, True), GREEN + (255,), WHITE + (255,), pad_x=42, h=76)

        cap_font = font(55, True)
        lines = wrap_text(caption, cap_font, 960)
        self.cap_lines = lines
        self.caption = text_layer(lines, cap_font, DARK + (255,), 74)

    def render(self, t: float) -> Image.Image:
        base = self.bg.copy()

        # étiquette de scène
        e_tag = ease_out(prog(t, 0.05, 0.5))
        comp(base, self.tag, (W - self.tag.width) / 2, 148 + (1 - e_tag) * 22, alpha=e_tag)

        # téléphone : montée + fondu
        e_phone = ease_out(prog(t, 0.12, 0.7))
        py = PHONE_TOP + (1 - e_phone) * 80
        if e_phone > 0:
            comp(base, self.shadow, PHONE_X - self.shadow_pad, py - self.shadow_pad, alpha=e_phone)
            zoom = 1.0 + (self.zoom_to - 1.0) * ease_in_out(prog(t, 0.0, self.duration))
            screen = rounded_screen(zoom_shot(self.src, zoom))
            comp(base, screen, PHONE_X + BEZEL, py + BEZEL, alpha=e_phone)
            comp(base, self.frame, PHONE_X, py, alpha=e_phone)

        # légende
        e_cap = ease_out(prog(t, 0.5, 0.6))
        cap_y = 1618 + (1 - e_cap) * 40
        comp(base, self.caption, (W - self.caption.width) / 2, cap_y, alpha=e_cap)

        return base.convert("RGB")


class FeatureScene(Scene):
    """Capture floutée + carte « verre dépoli » avec icône, titre et mots-clés."""

    def __init__(self, shot: str, tag: str, caption: str, title: str, chips: list[str],
                 icon_fn, duration: float = 4.2) -> None:
        self.duration = duration
        self.bg = build_bg("amber" if icon_fn is icon_economy else "sage")
        self.src = blurred_shot(shot)
        self.frame = build_phone_frame()
        self.shadow, self.shadow_pad = shadow_layer(PHONE_W, PHONE_H, PHONE_R, blur=38, offset=(0, 28), opacity=78)
        self.tag = pill_layer(tag, font(33, True), GREEN + (255,), WHITE + (255,), pad_x=42, h=76)

        cap_font = font(55, True)
        self.caption = text_layer(wrap_text(caption, cap_font, 960), cap_font, DARK + (255,), 74)

        # Carte interne (coordonnées écran 588 x 1272)
        cw, ch = 500, 764
        self.card_w, self.card_h = cw, ch
        pad = 40
        self.card_pad = pad
        layer = Image.new("RGBA", (cw + pad * 2, ch + pad * 2), (0, 0, 0, 0))
        sh, sp = shadow_layer(cw, ch, 50, blur=24, offset=(0, 14), opacity=64)
        layer.alpha_composite(sh, dest=(pad - sp, pad - sp))
        card = rounded_layer(cw, ch, 50, (255, 253, 248, 244), border=(236, 228, 212, 255), border_w=3)
        layer.alpha_composite(card, dest=(pad, pad))

        d = ImageDraw.Draw(layer)
        cx = pad + cw // 2
        # pastille icône
        ic_bg = AMBER_SOFT if icon_fn is icon_economy else SAGE
        d.ellipse([cx - 88, pad + 40, cx + 88, pad + 216], fill=ic_bg + (255,))
        ic = icon_fn(112)
        layer.alpha_composite(ic, dest=(cx - 56, pad + 72))
        # titre
        d.text((cx, pad + 282), title, font=font(62, True), fill=DARK + (255,), anchor="mm")
        # petit trait ambre
        d.rounded_rectangle([cx - 38, pad + 334, cx + 38, pad + 341], radius=4, fill=AMBER + (255,))
        # mots-clés
        chip_font = font(35, True)
        cy = pad + 372
        for label in chips:
            chip_h = 78
            d.rounded_rectangle([pad + 40, cy, pad + 40 + 420, cy + chip_h], radius=26, fill=SAGE_LIGHT + (255,))
            d.text((cx, cy + chip_h // 2 - 1), label, font=chip_font, fill=GREEN_DARK + (255,), anchor="mm")
            cy += chip_h + 16
        self.card = layer

    def render(self, t: float) -> Image.Image:
        base = self.bg.copy()

        e_tag = ease_out(prog(t, 0.05, 0.5))
        comp(base, self.tag, (W - self.tag.width) / 2, 148 + (1 - e_tag) * 22, alpha=e_tag)

        e_phone = ease_out(prog(t, 0.1, 0.7))
        py = PHONE_TOP + (1 - e_phone) * 80
        if e_phone > 0:
            comp(base, self.shadow, PHONE_X - self.shadow_pad, py - self.shadow_pad, alpha=e_phone)
            zoom = 1.0 + 0.025 * ease_in_out(prog(t, 0.0, self.duration))
            screen = rounded_screen(zoom_shot(self.src, zoom))
            comp(base, screen, PHONE_X + BEZEL, py + BEZEL, alpha=e_phone)

            # carte en verre dépoli, apparition décalée
            e_card = ease_out(prog(t, 0.38, 0.6))
            card_x = PHONE_X + BEZEL + (SCREEN_W - self.card_w) // 2 - self.card_pad
            card_y = py + BEZEL + 248 - self.card_pad + (1 - e_card) * 36
            comp(base, self.card, card_x, card_y, alpha=e_card)

            comp(base, self.frame, PHONE_X, py, alpha=e_phone)

        e_cap = ease_out(prog(t, 0.45, 0.6))
        comp(base, self.caption, (W - self.caption.width) / 2, 1618 + (1 - e_cap) * 40, alpha=e_cap)
        return base.convert("RGB")


class OutroScene(Scene):
    duration = 5.4

    def __init__(self) -> None:
        self.bg = build_bg("amber")
        self.logo, self.logo_pad = logo_layer(180)
        title_font = font(80, True)
        self.title = text_layer(["Installez CuniGest", "sur votre téléphone"], title_font, DARK + (255,), 102)
        self.url_pill = pill_layer(URL, font(43, True), GREEN + (255,), WHITE + (255,), pad_x=52, h=116)
        chips = ["PWA", "Hors ligne", "Sans compte"]
        cf = font(38, True)
        self.chips = [pill_layer(c, cf, SAGE + (255,), GREEN_DARK + (255,), pad_x=36, h=78) for c in chips]

        # carte de réassurance
        card_w, card_h = 930, 352
        pad = 40
        self.card_w, self.card_h, self.card_pad = card_w, card_h, pad
        layer = Image.new("RGBA", (card_w + pad * 2, card_h + pad * 2), (0, 0, 0, 0))
        sh, sp = shadow_layer(card_w, card_h, 54, blur=26, offset=(0, 16), opacity=60)
        layer.alpha_composite(sh, dest=(pad - sp, pad - sp))
        layer.alpha_composite(rounded_layer(card_w, card_h, 54, WHITE + (255,), border=LINE + (255,), border_w=3),
                              dest=(pad, pad))
        chk = icon_check(104)
        layer.alpha_composite(chk, dest=(pad + (card_w - chk.width) // 2, pad + 36))
        body_font = font(48, True)
        lines = wrap_text("Gratuit au départ — vos données restent sur votre appareil", body_font, 800)
        assert len(lines) <= 3, lines
        tl = text_layer(lines, body_font, DARK + (255,), 64)
        layer.alpha_composite(tl, dest=(pad + (card_w - tl.width) // 2, pad + 158))
        self.card = layer

        self.foot = text_layer(["CuniGest · PWA d’élevage de lapins"], font(44), MUTED + (255,), 58)

    def render(self, t: float) -> Image.Image:
        base = self.bg.copy()

        e_logo = ease_out(prog(t, 0.05, 0.55))
        if e_logo > 0:
            scale = 0.82 + 0.18 * e_logo
            lw, lh = self.logo.size
            logo = self.logo.resize((max(1, int(lw * scale)), max(1, int(lh * scale))), Image.LANCZOS)
            comp(base, logo, W / 2 - logo.width / 2, 170 + (lh - logo.height) / 2, alpha=e_logo)

        e_title = ease_out(prog(t, 0.25, 0.6))
        comp(base, self.title, (W - self.title.width) / 2, 470 + (1 - e_title) * 44, alpha=e_title)

        e_url = ease_out(prog(t, 0.55, 0.55))
        comp(base, self.url_pill, (W - self.url_pill.width) / 2, 742 + (1 - e_url) * 36, alpha=e_url)

        gap = 22
        total = sum(c.width for c in self.chips) + gap * (len(self.chips) - 1)
        x = (W - total) / 2
        for i, chip in enumerate(self.chips):
            e = ease_out(prog(t, 0.75 + i * 0.09, 0.5))
            comp(base, chip, x, 908 + (1 - e) * 26, alpha=e)
            x += chip.width + gap

        e_card = ease_out(prog(t, 1.0, 0.65))
        card_x = (W - self.card_w) // 2 - self.card_pad
        card_y = 1080 - self.card_pad + (1 - e_card) * 44
        comp(base, self.card, card_x, card_y, alpha=e_card)

        e_foot = ease_out(prog(t, 1.4, 0.6))
        comp(base, self.foot, (W - self.foot.width) / 2, 1595 + (1 - e_foot) * 18, alpha=e_foot)

        return base.convert("RGB")


# --------------------------------------------------------------------------
# Montage
# --------------------------------------------------------------------------
def build_scenes() -> list[Scene]:
    return [
        IntroScene(),
        PhoneScene(
            "05-dashboard-mobile.png",
            "02 · TABLEAU DE BORD",
            "Effectif, alertes, revenus :\ntout en un coup d’œil",
            duration=5.4,
        ),
        PhoneScene(
            "06-animals-mobile.png",
            "03 · ÉLEVAGE",
            "Fiches animales : matricule, sexe,\nrace, poids, clapier",
            duration=5.4,
        ),
        FeatureScene(
            "06-animals-mobile.png",
            "04 · REPRODUCTION",
            "Saillies, gestation,\nmises bas, sevrages",
            "Reproduction",
            ["Saillies", "Gestation", "Mises bas", "Sevrages"],
            icon_heart,
        ),
        FeatureScene(
            "05-dashboard-mobile.png",
            "05 · SANTÉ",
            "Traitements, vaccinations,\ncoûts, délais d’attente",
            "Santé",
            ["Traitements", "Vaccinations", "Coûts des soins", "Délais d’attente"],
            icon_cross,
        ),
        FeatureScene(
            "06-animals-mobile.png",
            "06 · ALIMENTATION",
            "Stocks d’aliments, seuils d’alerte,\nration quotidienne",
            "Alimentation",
            ["Stocks d’aliments", "Seuils d’alerte", "Ration quotidienne", "Couverture en jours"],
            icon_bowl,
        ),
        FeatureScene(
            "05-dashboard-mobile.png",
            "07 · ÉCONOMIE",
            "Recettes, dépenses,\nrésultat net, trésorerie",
            "Économie",
            ["Recettes", "Dépenses", "Résultat net", "Trésorerie"],
            icon_economy,
        ),
        PhoneScene(
            "07-assistant-mobile.png",
            "08 · ASSISTANT VOCAL",
            "Un conseiller vocal qui répond\navec vos chiffres, même hors ligne",
            duration=5.8,
            zoom_to=1.035,
        ),
        OutroScene(),
    ]


class Timeline:
    def __init__(self, scenes: list[Scene], transition: float = TRANS) -> None:
        self.scenes = scenes
        self.transition = transition
        self.starts: list[float] = []
        cur = 0.0
        for i, s in enumerate(scenes):
            self.starts.append(cur)
            cur += s.duration - (transition if i < len(scenes) - 1 else 0.0)
        self.total = cur

    def frame_at(self, t: float) -> Image.Image:
        t = min(max(t, 0.0), self.total - 1e-6)
        # scène active
        idx = 0
        for i, st in enumerate(self.starts):
            if t >= st:
                idx = i
        # zone de transition vers la scène suivante ?
        nxt = idx + 1
        if nxt < len(self.scenes) and t >= self.starts[nxt]:
            a = clamp01((t - self.starts[nxt]) / self.transition)
            a = ease_in_out(a)
            img_a = self.scenes[idx].render(t - self.starts[idx])
            img_b = self.scenes[nxt].render(t - self.starts[nxt])
            return Image.blend(img_a, img_b, a)
        return self.scenes[idx].render(t - self.starts[idx])


def render_video(timeline: Timeline, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    n_frames = int(round(timeline.total * FPS))
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-an",
        "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
        "-c:v", "libx264", "-preset", "slow", "-crf", "18",
        "-profile:v", "high", "-level", "4.2",
        "-pix_fmt", "yuv420p",
        "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-g", str(FPS * 2),
        "-movflags", "+faststart",
        str(out_path),
    ]
    t0 = time.time()
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    try:
        for n in range(n_frames):
            t = n / FPS
            img = timeline.frame_at(t)
            proc.stdin.write(img.tobytes())
            if (n + 1) % 60 == 0 or n + 1 == n_frames:
                el = time.time() - t0
                print(f"  {n + 1}/{n_frames} images ({el:5.1f} s, {(n + 1) / max(el, 1e-6):4.1f} i/s)", flush=True)
    finally:
        proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise SystemExit(f"ffmpeg a échoué (code {rc})")
    print(f"Vidéo écrite : {out_path} ({n_frames} images, {timeline.total:.2f} s)")


def render_previews(timeline: Timeline, out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    for i, s in enumerate(timeline.scenes):
        mid = timeline.starts[i] + s.duration * 0.62
        mid = min(mid, timeline.total - 0.05)
        img = timeline.frame_at(mid)
        p = out_dir / f"scene_{i + 1:02d}.png"
        img.save(p)
        print("aperçu :", p)


def main() -> None:
    ap = argparse.ArgumentParser(description="Génère la vidéo démo CuniGest.")
    ap.add_argument("--preview", action="store_true", help="écrit des images d'aperçu au lieu de la vidéo")
    ap.add_argument("--preview-dir", default=str(Path(tempfile.gettempdir()) / "cunigest_preview"))
    ap.add_argument("--out", default=str(OUT_MP4))
    args = ap.parse_args()

    timeline = Timeline(build_scenes())
    print(f"Durée totale : {timeline.total:.2f} s — {int(round(timeline.total * FPS))} images à {FPS} i/s")
    for i, s in enumerate(timeline.scenes):
        print(f"  scène {i + 1}: {type(s).__name__:13s} {s.duration:4.1f} s (début {timeline.starts[i]:5.2f} s)")

    if args.preview:
        render_previews(timeline, Path(args.preview_dir))
    else:
        render_video(timeline, Path(args.out))


if __name__ == "__main__":
    main()
