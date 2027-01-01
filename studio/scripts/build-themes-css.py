"""Writes src/themes.css: the Jazz, Watercolour and Cartoon themes (ui/theme.ts), each in a light and a
dark mode, over the Sober design of index.css. Run from studio/ after changing it:

    python3 scripts/build-themes-css.py

The images (the paper's grain, the watercolour washes, the cartoon mascot and dots) are SVGs kept in
the stylesheet as data URIs, so this script writes them out; the rest is plain CSS below.
"""
from urllib.parse import quote

def svg(markup: str) -> str:
    """An SVG as a CSS url()."""
    return 'url("data:image/svg+xml,' + quote(markup, safe=" =:/'(),;-.") + '")'

# The paper's grain (light and dark)
GRAIN = {mode: svg(f"<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence baseFrequency='.85' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 {c} 0 0 0 0 {c} 0 0 0 0 {c} 0 0 0 {a} 0'/></filter><rect width='220' height='220' filter='url(#n)'/></svg>")
         for mode, c, a in [('light', '.35', '.08'), ('dark', '1', '.05')]}

def wash(colour: str, seed: int, strength: float = 1) -> str:
    """A watercolour stain: a pale blot of colour with a soft, ragged edge, as in the sketchbook mockup.
    strength scales how much colour it holds (lower in dark mode, where the paint would glare)."""
    return svg(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><filter id='w' x='-25%' y='-25%' width='150%' height='150%'>"
               f"<feTurbulence type='fractalNoise' baseFrequency='.02' numOctaves='3' seed='{seed}'/><feDisplacementMap in='SourceGraphic' scale='55'/><feGaussianBlur stdDeviation='4'/></filter></defs>"
               f"<circle cx='100' cy='100' r='70' fill='{colour}' fill-opacity='{.55 * strength:.2f}' filter='url(#w)'/></svg>")

# In dark mode see-through paint turns grey and muddy on the dark paper, so the stains there are
# opaque gouache instead: flat, bright colour with a darker dried edge, peeking from the cards' corners
# rather than lying under the text. Each light-mode colour has its gouache twin (the paint, its edge).
GOUACHE = {'#7fb3d5': ('#3f86e0', '#2f6cbc'), '#e9b44c': ('#f4b62e', '#d29618'), '#e98c7b': ('#ec5d50', '#c8463b'),
           '#8cc084': ('#3db56c', '#2b9454'), '#b49fdc': ('#9a6cf0', '#7d52cf'), '#e3a46b': ('#f2853a', '#cf6a25')}

def gouache(colour: str, seed: int) -> str:
    """An opaque gouache stain: flat colour, a darker dried edge, a hard ragged outline."""
    paint, edge = GOUACHE[colour]
    return svg(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><filter id='w' x='-25%' y='-25%' width='150%' height='150%'>"
               f"<feTurbulence type='fractalNoise' baseFrequency='.02' numOctaves='3' seed='{seed}'/><feDisplacementMap in='SourceGraphic' scale='50'/><feGaussianBlur stdDeviation='.8'/></filter></defs>"
               f"<g filter='url(#w)'><circle cx='100' cy='100' r='66' fill='{paint}'/><circle cx='100' cy='100' r='64' fill='none' stroke='{edge}' stroke-width='4'/></g></svg>")

def stain(colour: str, seed: int, dark: bool) -> str:
    """The image of a stain of this colour: a watercolour wash in light mode, gouache in dark mode."""
    return gouache(colour, seed) if dark else wash(colour, seed)

def desk_stains(dark: bool) -> str:
    """Big stains on the desk itself, at the edges of the page.

    In light mode they are pale washes that bleed out around the cards. In dark mode the gouache is
    opaque, so no stain may overlap anything: each one is sized by --stain (set below) to stay in the
    empty margin beside the content column, and disappears when there is no margin.
    """
    if dark:
        size = ['var(--stain)', 'calc(var(--stain) * 1.1)', 'calc(var(--stain) * .75)', 'calc(var(--stain) * .65)']
        spots = [('#e9b44c', 7, f"right calc({size[0]} * -.4) top -60px / {size[0]}"),
                 ('#7fb3d5', 8, f"left calc({size[1]} * -.4) bottom -40px / {size[1]}"),
                 ('#e98c7b', 9, f"right calc({size[2]} * -.4) top 62% / {size[2]}"),
                 ('#b49fdc', 10, f"left calc({size[3]} * -.4) top 38% / {size[3]}")]
    else:
        spots = [('#e9b44c', 7, 'right -90px top -110px / 460px'), ('#7fb3d5', 8, 'left -160px bottom -140px / 520px'),
                 ('#e98c7b', 9, 'right -150px top 62% / 340px'), ('#b49fdc', 10, 'left -120px top 38% / 260px')]
    return ', '.join(f"{stain(c, seed, dark)} {where} no-repeat" for c, seed, where in spots)

WASHES = ['#7fb3d5', '#e9b44c', '#e98c7b', '#8cc084', '#b49fdc', '#e3a46b']

MASCOT = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 140'><path d='M70 10v80' stroke='#111' stroke-width='7'/>"
             "<path d='M70 10c20 4 32 14 34 34-10-10-20-12-34-10' fill='#ff7aa2' stroke='#111' stroke-width='5' stroke-linejoin='round'/>"
             "<ellipse cx='50' cy='98' rx='30' ry='24' fill='#2bb3a3' stroke='#111' stroke-width='6'/><circle cx='40' cy='94' r='5' fill='#111'/>"
             "<circle cx='60' cy='94' r='5' fill='#111'/><circle cx='42' cy='92' r='1.6' fill='#fff'/><circle cx='62' cy='92' r='1.6' fill='#fff'/>"
             "<path d='M43 106q7 7 14 0' fill='none' stroke='#111' stroke-width='4' stroke-linecap='round'/>"
             "<ellipse cx='32' cy='104' rx='5' ry='3' fill='#ff7aa2'/><ellipse cx='68' cy='104' rx='5' ry='3' fill='#ff7aa2'/></svg>")

# Surfaces dressed by every theme: the cards and panels, and the controls
CARDS = ('.home-tile, .home-item, .stat, .today, .lesson-panel, .sight-picker, .unit-card, .theory-card, .lesson-step, .results, '
         '.scale-panel, .popover-panel, .lesson-unit-recap, .dialog, .game-home, .drill-note, .appearance-theme')
CONTROLS = ('.chip, .button, .topbar-button, .icon-button, .select, .stepper, .text-input, .library-search, .tunes-toggle, '
            '.band-toggle, .file-button, .library-import, .library-menu-toggle, .answer, .form-part, select')

def each(scope: str, selectors: str) -> str:
    """Selectors under a theme's root."""
    return ',\n'.join(f"{scope} {s.strip()}" for s in selectors.split(','))

J, W, C = ":root[data-style='jazz']", ":root[data-style='watercolour']", ":root[data-style='cartoon']"
JL, WL, CL = (f"{x}[data-mode='light']" for x in (J, W, C))
JD, WD, CD = (f"{x}[data-mode='dark']" for x in (J, W, C))

css = f"""/* The themes over the Sober design of index.css: Jazz (the default), Watercolour and Cartoon, each in
   a light and a dark mode (ui/theme.ts sets data-style and data-mode on the root). Written by
   scripts/build-themes-css.py: change it there. Each theme sets its palette (the same colours as
   BUILT_IN in ui/theme.ts), its fonts, and the shapes of the cards, panels and controls; the
   home screen's tiles get the theme's decoration. Colours the person changes are set inline on the
   root and win over the palettes here. */

/* ================= Jazz: a 1950s-60s record sleeve ================= */
{J} {{
  --display: 'Bebas Neue', 'Oswald', sans-serif;
  --heading: 'Oswald', var(--sans);
  --card-radius: 0px;
  --cover-1: #1d3b8b; --cover-2: #f05a28; --cover-3: #e8b026; --cover-4: #151515; --cover-5: #2a7f62; --cover-6: #c9302c;
  --shadow: #151515;
}}
{JL} {{
  --desk: #efe7d6; --paper: #fffaf0; --paper-edge: #e2d8c3; --ink: #151515; --ink-2: #3a3a3a; --muted: #6f6a60;
  --line: #d8ccb4; --control: #f7f0e2; --highlighter: #e8b026; --highlighter-blend: multiply; --note-playing: #f05a28;
  --on-ink: #fffaf0; --danger: #c9302c; --accent: #f05a28; --accent-2: #1d3b8b; --on-accent: #ffffff; --good: #2a7f62;
  --sub-color: #1d3b8b; color-scheme: light;
}}
{JD} {{
  --desk: #0f1730; --paper: #1a2547; --paper-edge: #2a3766; --ink: #efe7d6; --ink-2: #d4ccbb; --muted: #9aa3bf;
  --line: #2e3b6b; --control: #1f2b52; --highlighter: rgb(232 176 38 / 0.45); --highlighter-blend: normal; --note-playing: #f05a28;
  --on-ink: #0f1730; --danger: #ff7a66; --accent: #f05a28; --accent-2: #e8b026; --on-accent: #ffffff; --good: #4fbf8f;
  --sub-color: #8fb0ff; --shadow: #050915; --cover-4: #efe7d6; color-scheme: dark;
}}
{each(J, CARDS)} {{ border-radius: 0; border: none; box-shadow: 6px 6px 0 var(--shadow); }}
{each(J, CONTROLS)} {{ border-radius: 0; font-family: var(--heading); letter-spacing: 0.04em; }}
{J} .label, {J} .wordmark, {J} .home-tile-title, {J} .home-item-title, {J} .stat-label, {J} .today-kicker {{ font-family: var(--heading); letter-spacing: 0.08em; text-transform: uppercase; }}
{J} .wordmark {{ font-size: 17px; }}
{J} .home-hello h1 {{ font-family: var(--display); font-weight: 400; font-size: 64px; line-height: 0.9; letter-spacing: 0.01em; color: var(--accent-2); }}
{JD} .home-hello h1 {{ color: var(--accent-2); }}
{J} .home-main h2, {J} .lessons-intro h1, {J} .lesson-page-head h1, {J} .lesson-page h2, {J} .lesson-week h3, {J} .today-title, {J} .stat-value {{ font-family: var(--display); font-weight: 400; letter-spacing: 0.02em; }}
{J} .home-main h2 {{ font-size: 32px; color: var(--accent); }}
{J} .today-title {{ font-size: 30px; }}
{J} .stat-value {{ font-size: 40px; }}
{J} .today {{ background: var(--accent); color: #fff; }}
/* The tiles are album covers: a flat colour and a shape of another */
{J} .home-tile {{ position: relative; overflow: hidden; border: none; color: #fff; min-height: 150px; isolation: isolate; }}
{J} .home-tile::before, {J} .home-tile::after {{ content: ''; position: absolute; z-index: -1; }}
{J} .home-tile .icon {{ color: currentColor; }}
{J} .home-tile-title {{ font-family: var(--display); font-size: 30px; font-weight: 400; letter-spacing: 0.02em; text-transform: none; line-height: 0.95; }}
{J} .home-tile-desc {{ color: inherit; opacity: 0.85; font-family: var(--heading); text-transform: uppercase; letter-spacing: 0.1em; font-size: 11px; }}
{J} .home-tile:nth-child(6n+1) {{ background: var(--cover-1); }}
{J} .home-tile:nth-child(6n+1)::before {{ right: -40px; top: -44px; width: 96px; height: 96px; border-radius: 50%; background: var(--cover-2); }}
{J} .home-tile:nth-child(6n+2) {{ background: var(--cover-2); }}
{J} .home-tile:nth-child(6n+2)::before {{ right: 16px; top: 0; height: 50px; width: 18px; background: var(--cover-4); }}
{J} .home-tile:nth-child(6n+2)::after {{ right: 44px; top: 0; height: 50px; width: 8px; background: var(--cover-4); }}
{J} .home-tile:nth-child(6n+3) {{ background: var(--cover-3); color: #151515; }}
{J} .home-tile:nth-child(6n+3)::before {{ right: -30px; top: -6px; width: 150px; height: 34px; background: var(--cover-1); transform: rotate(-12deg); }}
{J} .home-tile:nth-child(6n+4) {{ background: #151515; }}
{J} .home-tile:nth-child(6n+4)::before {{ right: 12px; top: 10px; width: 42px; height: 42px; box-sizing: border-box; border: 8px solid var(--cover-3); border-radius: 50%; }}
{J} .home-tile:nth-child(6n+5) {{ background: var(--cover-5); }}
{J} .home-tile:nth-child(6n+5)::before {{ right: 0; top: 0; border-left: 54px solid transparent; border-top: 54px solid #f3ead7; }}
{J} .home-tile:nth-child(6n+6) {{ background: var(--cover-6); }}
{J} .home-tile:nth-child(6n+6)::before {{ right: 14px; top: 12px; width: 44px; height: 40px; background: repeating-linear-gradient(to bottom, #f3ead7 0 6px, transparent 6px 12px); }}
{J} .home-tile:hover {{ transform: translate(-2px, -2px); box-shadow: 8px 8px 0 var(--shadow); }}
{J} .sheet {{ box-shadow: 6px 6px 0 var(--accent); }}
{J} .transport .play {{ background: var(--accent); color: #fff; border-radius: 50%; }}

/* ================= Watercolour: a sketchbook ================= */
{W} {{
  --display: 'Caveat', 'Comic Sans MS', cursive;
  --sans: 'Nunito', system-ui, sans-serif;
  --card-radius: 18px;
  --sketch: 255px 18px 225px 18px / 18px 225px 18px 255px;
}}
{WL} {{
  --desk: #f6efe2; --paper: #fffcf4; --paper-edge: #e3d6bd; --ink: #3a352d; --ink-2: #5a5246; --muted: #8b7f6c;
  --line: #d9cbb1; --control: #fbf5e9; --highlighter: #ffd166; --highlighter-blend: multiply; --note-playing: #c4572f;
  --on-ink: #fffcf4; --danger: #b8432a; --accent: #c4572f; --accent-2: #2f5d7c; --on-accent: #fffaf0; --good: #5e9b54;
  --sub-color: #2f6fb0; --wash-opacity: 1; color-scheme: light;
}}
{WD} {{
  --desk: #1c1d21; --paper: #26272c; --paper-edge: #36373e; --ink: #f1ece2; --ink-2: #d6d0c4; --muted: #9e9a92;
  --line: #3f4047; --control: #2e2f35; --highlighter: rgb(233 180 76 / 0.35); --highlighter-blend: normal; --note-playing: #e8875f;
  --on-ink: #1c1d21; --danger: #f08a72; --accent: #e8875f; --accent-2: #7fb3d5; --on-accent: #1c1d21; --good: #8cc084;
  --sub-color: #8fb8e8; --wash-opacity: 1; color-scheme: dark;
}}
{WL} {{ background: {GRAIN['light']}, var(--desk); }}
{WD} {{ background: {GRAIN['dark']}, var(--desk); }}
{WL} body {{ background: {desk_stains(False)}, {GRAIN['light']}, var(--desk); }}
{WD} body {{ background: {GRAIN['dark']}, var(--desk); }}
/* The stain's size: a blot shows up to 88% of its box and is pushed 40% off the screen, so it fills
   0.48 of its size; that must fit the margin beside the home's 1040px column (a 16px gap kept).
   Only the home screen and the menus have such margins; the work screens span the window. */
{WD} body:has(.home) {{ --stain: clamp(0px, calc((50vw - 536px) / .48), 380px); background: {desk_stains(True)}, {GRAIN['dark']}, var(--desk); }}
{each(W, CARDS)} {{ border: 1.5px solid var(--ink); border-radius: var(--sketch); box-shadow: 3px 4px 0 rgb(0 0 0 / 0.1); }}
{each(W, CONTROLS)} {{ border-radius: var(--sketch); border-color: var(--ink-2); }}
{W} .wordmark {{ font-family: var(--display); font-size: 24px; font-weight: 700; }}
{W} .home-hello h1 {{ font-family: var(--display); font-weight: 700; font-size: 56px; line-height: 1; }}
{W} .home-main h2, {W} .lessons-intro h1, {W} .lesson-page-head h1, {W} .lesson-page h2, {W} .lesson-week h3, {W} .lesson-unit-recap h3 {{ font-family: var(--display); font-weight: 700; }}
{W} .home-main h2, {W} .lesson-week h3 {{ font-size: 32px; }}
{W} .lessons-intro h1, {W} .lesson-page-head h1 {{ font-size: 44px; }}
{W} .lesson-page h2, {W} .lesson-unit-recap h3 {{ font-size: 28px; }}
{W} .today-title, {W} .stat-value {{ font-family: var(--display); font-weight: 700; font-size: 32px; }}
{W} .home-tile-title, {W} .home-item-title {{ font-family: var(--display); font-weight: 700; font-size: 28px; line-height: 1.05; }}
{W} .button, {W} .chip {{ font-weight: 700; }}
/* A wash of colour behind each tile, a different one each time */
{W} .home-tile {{ position: relative; overflow: hidden; isolation: isolate; background: var(--paper); }}
{W} .home-tile::before {{ content: ''; position: absolute; z-index: -1; right: -50px; top: -40px; width: 230px; height: 230px; background: center / contain no-repeat; opacity: var(--wash-opacity); }}
""" + ''.join(f"{WL} .home-tile:nth-child(6n+{i + 1})::before {{ background-image: {stain(colour, 20 + i, False)}; }}\n"
          f"{WD} .home-tile:nth-child(6n+{i + 1})::before {{ background-image: {stain(colour, 20 + i, True)}; }}\n" for i, colour in enumerate(WASHES)) + f"""{W} .home-hello {{ position: relative; isolation: isolate; }}
{W} .home-hello::before {{ content: ''; position: absolute; z-index: -1; left: -60px; top: -50px; width: 220px; height: 220px; background: {stain('#e9b44c', 3, False)} center / contain no-repeat; opacity: var(--wash-opacity); }}
{WD} .home-hello::before {{ background-image: {stain('#e9b44c', 3, True)}; }}
/* Today's lesson is a page of the sketchbook, as the other cards, with a stain in its corner */
{W} .today {{ position: relative; isolation: isolate; overflow: hidden; background: var(--paper); color: var(--ink); }}
{W} .today::before {{ content: ''; position: absolute; z-index: -1; right: 8%; top: -60px; width: 220px; height: 220px; background: {stain('#8cc084', 12, False)} center / contain no-repeat; opacity: var(--wash-opacity); }}
{WD} .today::before {{ background-image: {stain('#8cc084', 12, True)}; }}
/* Dark mode: the gouache sits in the corners, away from the text, so it stays bright and readable */
{WD} .home-tile::before {{ right: -95px; top: -70px; width: 190px; height: 190px; }}
{WD} .home-hello::before {{ display: none; }} /* the page's own stain is already in that corner */
{WD} .today::before {{ display: none; }} /* no free corner: its buttons fill the right, its text the left */
{W} .today-title {{ color: var(--ink); }}
{W} .today-bar {{ background: color-mix(in srgb, var(--ink) 15%, transparent); }}
{W} .today-bar i {{ background: var(--accent); }}
{W} .today-start {{ background: var(--accent-2); color: var(--paper); border-radius: var(--sketch); font-family: var(--display); font-size: 20px; }}
{W} .today-all {{ border-color: var(--ink-2); color: var(--ink); border-radius: var(--sketch); }}
/* The menus that open from a button (Appearance, Display, Export, Settings, Practice, the Mixer, ⋯) stay square: drawn corners look odd on a box that floats */
{W} .popover-panel, {W} .popover-panel .appearance-theme {{ border-radius: 4px; }}
/* The song list stays plain paper, so no stain sits under the song names */
{WL} .library {{ background: {GRAIN['light']}, var(--desk); }}
{WD} .library {{ background: {GRAIN['dark']}, var(--desk); }}
/* Dark mode's gouache is opaque: the bars with buttons stay plain paper so no stain hides them */
{WD} .topbar, {WD} .transport {{ background: {GRAIN['dark']}, var(--desk); }}
{W} .bar-highlight {{ border-radius: 40% 30% 45% 35%; }}
{W} .sheet {{ border-color: var(--ink-2); box-shadow: 3px 4px 0 rgb(0 0 0 / 0.1); }}

/* ================= Phones: the screen's title on two lines fits the top bar ================= */
@media (max-width: 820px) and (min-height: 501px), (max-width: 600px) {{
  {J} .wordmark {{ font-size: 15px; line-height: 1.05; }}
  {W} .wordmark {{ font-size: 20px; line-height: 0.95; }}
  {W} .wordmark-text {{ padding-right: 4px; }} /* the slanted last letter is not clipped */
}}

/* ================= Cartoon: stickers ================= */
{C} {{
  --display: 'Fredoka', system-ui, sans-serif;
  --sans: 'Fredoka', system-ui, sans-serif;
  --card-radius: 22px;
  --tile-1: #2bb3a3; --tile-2: #ffb627; --tile-3: #ff7aa2; --tile-4: #8f7cf7; --tile-5: #4fc1ff; --tile-6: #9ddf5b;
}}
{CL} {{
  --desk: #fff6e5; --paper: #ffffff; --paper-edge: #e9dcc4; --ink: #111111; --ink-2: #333333; --muted: #6b6257;
  --line: #e9dcc4; --control: #ffffff; --highlighter: #ffb627; --highlighter-blend: multiply; --note-playing: #e5487a;
  --on-ink: #ffffff; --danger: #e5484d; --accent: #2bb3a3; --accent-2: #ff7aa2; --on-accent: #111111; --good: #3fae4f;
  --sub-color: #6a55e8; --outline: #111111; --dots: #f1dfbd; color-scheme: light;
}}
{CD} {{
  --desk: #1c1a2b; --paper: #2a2740; --paper-edge: #3d3958; --ink: #fff6e5; --ink-2: #e6dccb; --muted: #b9b1c9;
  --line: #3d3958; --control: #332f4d; --highlighter: rgb(255 182 39 / 0.5); --highlighter-blend: normal; --note-playing: #ff7aa2;
  --on-ink: #1c1a2b; --danger: #ff6b6f; --accent: #2bb3a3; --accent-2: #ff7aa2; --on-accent: #111111; --good: #6ad07a;
  --sub-color: #a99bff; --outline: #000000; --dots: #2a2740; color-scheme: dark;
}}
{C}, {C} body {{ background: var(--desk) radial-gradient(var(--dots) 2px, transparent 2.5px) 0 0 / 26px 26px; }}
{each(C, CARDS)} {{ border: 3px solid var(--outline); border-radius: 22px; box-shadow: 5px 5px 0 var(--outline); }}
{each(C, CONTROLS)} {{ border: 2.5px solid var(--outline); border-radius: 14px; font-weight: 600; box-shadow: 2px 2px 0 var(--outline); }}
{C} .wordmark, {C} .home-tile-title, {C} .home-item-title {{ font-weight: 700; }}
{C} .home-hello h1 {{ font-family: var(--display); font-weight: 700; font-size: 44px; text-shadow: 3px 3px 0 var(--tile-2); }}
{C} .home-main h2, {C} .lessons-intro h1, {C} .lesson-page-head h1, {C} .lesson-page h2, {C} .lesson-week h3, {C} .today-title, {C} .stat-value {{ font-family: var(--display); font-weight: 700; }}
{C} .today {{ background: var(--tile-2); color: #111; }}
/* Bright tiles, an icon on a white sticker */
{C} .home-tile {{ color: #111; }}
{C} .home-tile-desc {{ color: #111; opacity: 0.8; font-weight: 600; }}
{C} .home-tile .icon {{ width: 44px; height: 44px; padding: 7px; background: #fff; color: #111; border: 3px solid var(--outline); border-radius: 14px; }}
""" + ''.join(f"{C} .home-tile:nth-child(6n+{i})  {{ background: var(--tile-{i}); }}\n" for i in range(1, 7)) + f"""{C} .home-tile:hover {{ transform: translate(-2px, -2px); box-shadow: 7px 7px 0 var(--outline); }}
/* The mascot, cheering by the greeting */
{C} .home-hello {{ position: relative; padding-right: 96px; }}
{C} .home-hello::after {{ content: ''; position: absolute; right: 0; top: -14px; width: 84px; height: 98px; background: {MASCOT} center / contain no-repeat; transform: rotate(8deg); }}
{C} .sheet {{ border: 3px solid var(--outline); border-radius: 18px; box-shadow: 5px 5px 0 var(--outline); }}
{C} .bar-highlight {{ border-radius: 10px; }}
"""

open('src/themes.css', 'w').write(css)
print(f"src/themes.css: {len(css.splitlines())} lines")
