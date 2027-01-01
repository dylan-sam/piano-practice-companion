"""The app's icons and splash screens, drawn from one picture: the watercolour note of the app
(public/favicon.svg, the AppMark of src/ui/AppLink.tsx), an ink eighth note over two soft washes
of colour, terracotta and blue, on the paper colour of the Watercolour theme.

Writes, under the studio folder given (default: the folder above this script):
  - Android: the launcher icons (square and round, every density), the adaptive icon's
    foreground (the note and its washes alone, inside the safe zone) and background colour, the splash screens
  - iOS: the 1024 px app icon (no transparency, iOS rounds the corners) and the splash screens
  - the web app: icon-192, icon-512, the maskable icon and the Apple touch icon

Run it after changing the picture:  python scripts/build_app_icons.py
It needs cairosvg and Pillow (pip install cairosvg pillow).
"""

import io
import sys
from pathlib import Path

import cairosvg
from PIL import Image

PAPER = '#fffcf4'
INK = '#3a352d'
TERRACOTTA = '#c4572f'
BLUE = '#2f5d7c'
NAME = 'Piano Practice Companion'

# The mark on a 32-unit grid, as in favicon.svg: two washes of colour, the note's stem and flag,
# and its head. BOX is the part of the grid it covers.
MARK = (
    f'<circle cx="13.3" cy="17.6" r="8" fill="{TERRACOTTA}" fill-opacity="0.35"/>'
    f'<circle cx="19.2" cy="13.9" r="6.9" fill="{BLUE}" fill-opacity="0.3"/>'
    f'<path d="M17.6 8v13.3M17.6 8c2.7.8 4.8 2.7 4.8 5.9" fill="none" stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>'
    f'<ellipse cx="14.9" cy="21.9" rx="3.2" ry="2.4" fill="{INK}"/>'
)
BOX = (5.3, 7.0, 26.1, 25.6)  # left, top, right, bottom

ANDROID_DENSITIES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def mark_group(width: float, height: float, size: float, centre_y: float | None = None) -> str:
    """The mark scaled so that its larger side is `size` pixels, centred in a picture of width x height."""
    left, top, right, bottom = BOX
    scale = size / max(right - left, bottom - top)
    x = width / 2 - (left + right) / 2 * scale
    y = (centre_y if centre_y is not None else height / 2) - (top + bottom) / 2 * scale
    return f'<g transform="translate({x:.3f} {y:.3f}) scale({scale:.5f})">{MARK}</g>'


def svg(width: int, height: int, body: str) -> str:
    """An SVG document of some pixel size."""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">{body}</svg>'


def icon(size: int, shape: str, mark: float) -> str:
    """A square icon: a paper background (`shape` square, rounded, circle or none) and the mark, `mark` of its size."""
    background = {
        'square': f'<rect width="{size}" height="{size}" fill="{PAPER}"/>',
        'rounded': f'<rect width="{size}" height="{size}" rx="{size * 0.22:.2f}" fill="{PAPER}"/>',
        'circle': f'<circle cx="{size / 2}" cy="{size / 2}" r="{size / 2}" fill="{PAPER}"/>',
        'none': '',
    }[shape]
    return svg(size, size, background + mark_group(size, size, size * mark))


def splash(width: int, height: int) -> str:
    """A splash screen: the mark in the middle of the paper, the app's name under it."""
    short = min(width, height)
    size = short * 0.26
    centre = height / 2 - short * 0.04
    text_y = centre + size * 0.5 + short * 0.09
    name = (f'<text x="{width / 2}" y="{text_y:.1f}" text-anchor="middle" fill="{INK}" '
            f'font-family="Georgia, \'DejaVu Serif\', serif" font-size="{short * 0.05:.1f}">{NAME}</text>')
    return svg(width, height, f'<rect width="{width}" height="{height}" fill="{PAPER}"/>' + mark_group(width, height, size, centre) + name)


def write(path: Path, document: str, opaque: bool = False) -> None:
    """Draw an SVG document into a PNG file (without transparency when `opaque`)."""
    png = cairosvg.svg2png(bytestring=document.encode())
    image = Image.open(io.BytesIO(png))
    image = image.convert('RGB') if opaque else image.convert('RGBA')
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, optimize=True)


def main(studio: Path) -> None:
    """Write every icon and splash screen of the app under the studio folder."""
    res = studio / 'android/app/src/main/res'
    for density, factor in ANDROID_DENSITIES.items():
        launcher = round(48 * factor)
        write(res / f'mipmap-{density}/ic_launcher.png', icon(launcher, 'rounded', 0.74))
        write(res / f'mipmap-{density}/ic_launcher_round.png', icon(launcher, 'circle', 0.68))
        # The adaptive icon: 108 dp, of which the launcher may show only the middle 66 dp
        write(res / f'mipmap-{density}/ic_launcher_foreground.png', icon(round(108 * factor), 'none', 0.5))
    (res / 'values/ic_launcher_background.xml').write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        f'    <color name="ic_launcher_background">{PAPER.upper()}</color>\n</resources>\n', encoding='utf-8')
    for path in sorted(res.glob('drawable*/splash.png')):
        width, height = Image.open(path).size
        write(path, splash(width, height), opaque=True)

    assets = studio / 'ios/App/App/Assets.xcassets'
    write(assets / 'AppIcon.appiconset/AppIcon-512@2x.png', icon(1024, 'square', 0.68), opaque=True)
    for path in sorted((assets / 'Splash.imageset').glob('*.png')):
        width, height = Image.open(path).size
        write(path, splash(width, height), opaque=True)

    public = studio / 'public'
    write(public / 'icon-192.png', icon(192, 'rounded', 0.74))
    write(public / 'icon-512.png', icon(512, 'rounded', 0.74))
    write(public / 'icon-maskable-512.png', icon(512, 'square', 0.56), opaque=True)  # the mark inside the 80% safe zone
    write(public / 'apple-touch-icon.png', icon(180, 'square', 0.68), opaque=True)


if __name__ == '__main__':
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent)
