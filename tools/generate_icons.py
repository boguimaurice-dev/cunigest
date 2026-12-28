"""Génère les icônes de l'application CuniGest (PWA)."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
SIZE = 1024
GREEN = (31, 107, 79, 255)
GREEN_DARK = (21, 75, 56, 255)
CREAM = (251, 243, 226, 255)
CREAM_SOFT = (244, 231, 203, 255)
PINK = (230, 176, 155, 255)
GOLD = (217, 164, 65, 255)
GOLD_SOFT = (240, 208, 137, 255)


def ellipse_layer(box, angle=0, inner=None, inner_angle=None):
    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(box, fill=CREAM)
    if inner:
        d.ellipse(inner, fill=PINK)
    if angle:
        cx = (box[0] + box[2]) / 2
        cy = (box[1] + box[3]) / 2
        layer = layer.rotate(angle, resample=Image.Resampling.BICUBIC, center=(cx, cy))
    return layer


def rabbit_layer():
    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # Queue, derrière le corps
    d.ellipse((742, 560, 872, 690), fill=CREAM)

    # Oreilles (dessinées avant la tête pour que la tête recouvre leur base)
    left_ear = ellipse_layer(
        (365, 34, 470, 445),
        angle=-10,
        inner=(392, 115, 443, 372),
    )
    right_ear = ellipse_layer(
        (554, 16, 660, 445),
        angle=9,
        inner=(581, 100, 633, 372),
    )
    layer = Image.alpha_composite(layer, left_ear)
    layer = Image.alpha_composite(layer, right_ear)
    d = ImageDraw.Draw(layer)

    # Corps
    d.ellipse((274, 500, 774, 944), fill=CREAM)
    # Reflet doux sur le ventre
    d.ellipse((366, 610, 678, 922), fill=CREAM_SOFT)

    # Tête
    d.ellipse((328, 262, 696, 616), fill=CREAM)
    # Joues
    d.ellipse((372, 420, 504, 548), fill=CREAM_SOFT)
    d.ellipse((520, 420, 652, 548), fill=CREAM_SOFT)
    # Museau
    d.ellipse((456, 466, 568, 548), fill=CREAM)

    # Yeux
    d.ellipse((438, 414, 472, 448), fill=GREEN_DARK)
    d.ellipse((552, 414, 586, 448), fill=GREEN_DARK)
    d.ellipse((447, 420, 457, 430), fill=CREAM)
    d.ellipse((561, 420, 571, 430), fill=CREAM)

    # Nez et bouche
    d.ellipse((500, 486, 524, 508), fill=GREEN)
    d.arc((478, 500, 546, 548), start=20, end=160, fill=GREEN_DARK, width=6)
    d.line((512, 508, 512, 526), fill=GREEN_DARK, width=6)

    # Moustaches
    for y, x1, x2 in ((505, 392, 462), (527, 392, 462), (505, 562, 632), (527, 562, 632)):
        d.line((x1, y, x2, y - 3), fill=(138, 123, 102, 255), width=4)

    return layer


def background(maskable=False):
    img = Image.new("RGBA", (SIZE, SIZE), GREEN)
    glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((700, -300, 1500, 500), fill=(217, 164, 65, 56))
    gd.ellipse((-360, 640, 420, 1420), fill=(76, 155, 121, 95))
    glow = glow.filter(ImageFilter.GaussianBlur(30))
    img = Image.alpha_composite(img, glow)
    return img


def make_icon(scale, maskable=False):
    canvas = background(maskable)
    rabbit = rabbit_layer()
    # Mise à l'échelle du lapin autour de son centre
    rabbit = rabbit.resize((int(SIZE * scale), int(SIZE * scale)), Image.Resampling.LANCZOS)
    offset = ((SIZE - rabbit.width) // 2, (SIZE - rabbit.height) // 2 + int(SIZE * 0.015))
    canvas.alpha_composite(rabbit, offset)
    return canvas


def main():
    OUT.mkdir(exist_ok=True)
    standard = make_icon(0.84)
    maskable = make_icon(0.70, maskable=True)
    maskable = maskable.convert("RGB")

    # Le fond doit être opaque pour les icônes.
    standard_flat = Image.new("RGB", (SIZE, SIZE), GREEN)
    standard_flat.paste(standard, mask=standard.split()[3])

    standard_flat.resize((512, 512), Image.Resampling.LANCZOS).save(OUT / "icon-512.png")
    standard_flat.resize((192, 192), Image.Resampling.LANCZOS).save(OUT / "icon-192.png")
    maskable.resize((512, 512), Image.Resampling.LANCZOS).save(OUT / "icon-maskable-512.png")
    standard_flat.resize((180, 180), Image.Resampling.LANCZOS).save(OUT / "apple-touch-icon.png")
    print("Icônes générées dans", OUT)


if __name__ == "__main__":
    main()
