#!/usr/bin/env python3
"""Draw the four graphics on the Research page.

Each one is saved four times in old_site/assets/media/research/: for the light
and the dark theme, and in a wide and a narrow (phone) layout. The two maps
also get a .js file each, the data behind the interactive versions on the page.

    pip3 install matplotlib pandas numpy pillow shapely pyproj
    python3 research_figures/make_figures.py --help

The research data stay where they are, outside this repository.
"""

import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib import font_manager
from matplotlib.colors import LinearSegmentedColormap, TwoSlopeNorm, to_hex
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, PathPatch
from matplotlib.path import Path as MplPath

HERE = Path(__file__).resolve().parent

# The same colours as site.css.
THEMES = {
    "light": dict(bg="#eef0fb", ink="#171c38", muted="#474e72", line="#b1b8dd", land="#d3d9f0",
                  land2="#bcc5e8", accent="#4350a8", cloud="#85889c", warm="#b4531a", card="#f8f9fe",
                  neutral="#f3efe2"),
    "dark": dict(bg="#070b16", ink="#e8f7f1", muted="#b7cdc6", line="#3a4a52", land="#1a2433",
                 land2="#2b3a49", accent="#7eefc8", cloud="#6f8a92", warm="#ff9d5c", card="#101826",
                 neutral="#4a525c"),
}
WIDE, NARROW = 7.48, 3.6  # inches; 100 px each on the page
DPI = 220


def start(theme):
    c = THEMES[theme]
    plt.rcParams.update({
        "font.family": ["Outfit", "DejaVu Sans"], "font.size": 10,
        "text.color": c["ink"], "axes.labelcolor": c["muted"], "axes.edgecolor": c["line"],
        "xtick.color": c["muted"], "ytick.color": c["muted"], "axes.linewidth": 0.8,
        "axes.spines.top": False, "axes.spines.right": False, "axes.facecolor": "none",
        "figure.facecolor": "none", "savefig.facecolor": "none", "legend.frameon": False,
        "axes.labelsize": 10, "xtick.labelsize": 9, "ytick.labelsize": 9,
        "xtick.major.width": 0.8, "ytick.major.width": 0.8, "axes.unicode_minus": True,
    })
    return c


def stack(ax, x, y, text, size=10, color=None, coords="data", centred=True, leading=1.32, **kw):
    """Text with even line spacing (matplotlib's own varies with descenders)."""
    rows = text.split("\n")
    top = (len(rows) - 1) / 2 if centred else 0
    for i, row in enumerate(rows):
        ax.annotate(row, (x, y), xytext=(0, (top - i) * size * leading), xycoords=coords, textcoords="offset points",
                    fontsize=size, va="center", annotation_clip=False,
                    color=color or plt.rcParams["text.color"], **{"ha": "left", **kw})


# --- 1. Spatial demonstratives (Chen, Futrell & Mahowald 2023) ---------------

def demonstratives(sheets, theme, narrow):
    c = start(theme)
    tail = "fit_mu_0.2_pgs_0_0.789_-1.315num_dists_3.csv"
    real = pd.read_csv(sheets / f"real_lexicons_{tail}")
    possible = pd.read_csv(sheets / f"sim_lexicons_{tail}")
    curve = pd.read_csv(sheets / "ib_curve_non_deter_mu_0.2_pgs_0_0.789_-1.315num_dists_3.csv")
    x, y = "I[M;W]", "I[U;W]"
    cells = [col for col in real if col[0] == "D" and "_" in col]
    # Languages that divide the nine meanings the same way fall on one point.
    real["system"] = [tuple(pd.factorize(row)[0]) for row in real[cells].to_numpy()]
    systems = real.groupby("system").agg(n=("Language", "size"), x=(x, "first"), y=(y, "first"))
    systems = systems.sort_values("n", ascending=False)

    fig, ax = plt.subplots(figsize=(NARROW, 4.0) if narrow else (WIDE, 4.5))
    fig.subplots_adjust(left=0.135 if narrow else 0.075, right=0.985, top=0.985, bottom=0.125 if narrow else 0.115)
    ax.scatter(possible[x], possible[y], s=3 if narrow else 7, color=c["cloud"], alpha=0.13, lw=0, rasterized=True)
    curve = curve.sort_values("complexity")
    ax.plot(curve.complexity, curve.informativity, color=c["ink"], lw=2, solid_capstyle="round", zorder=3)
    k = 4.5 if narrow else 9
    ax.scatter(systems.x, systems.y, s=k * systems.n + (8 if narrow else 14), color=c["accent"], alpha=0.88,
               edgecolor=c["bg"], lw=0.9, zorder=4)

    def system_of(name):
        row = real[real.Language.str.startswith(name)].iloc[0]
        return systems.loc[[row.system]].iloc[0]

    size = 9 if narrow else 10

    def note(name, text, xy, line_from, ha="left"):
        s = system_of(name)
        stack(ax, *xy, text.format(int(s.n) - 1), size, ha=ha, zorder=6)
        ax.annotate("", (s.x, s.y), line_from, zorder=5,
                    arrowprops=dict(arrowstyle="-", color=c["muted"], lw=0.8, shrinkA=0, shrinkB=2))

    if narrow:
        note("English", "English and {} others:\nhere, there, from here,\nfrom there", (0.55, 0.555), (0.75, 0.505), "center")
        note("Finnish", "Finnish and\n{} others:\n9 words", (1.93, 0.29), (1.77, 0.335), "right")
        note("Hmong Njua", "Hmong Njua and\n{} others:\n2 words", (0.04, 0.37), (0.33, 0.325))
        stack(ax, 1.42, 0.09, "All possible systems", size, c["muted"], ha="center")
        stack(ax, 1.48, 0.655, "Theoretical limit", size, ha="right")
    else:
        note("English", "English and {} others, 4 words:\nhere, there, from here, from there", (0.62, 0.555), (0.76, 0.518), "center")
        note("Finnish", "Finnish and {} others:\n9 words, one per meaning", (1.93, 0.265), (1.76, 0.30), "right")
        note("Hmong Njua", "Hmong Njua and {} others:\n2 words, here and there", (0.13, 0.35), (0.45, 0.318))
        stack(ax, 1.30, 0.14, "All possible systems", size, c["muted"], ha="center")
        stack(ax, 1.37, 0.605, "Theoretical limit", size, ha="right")
    ax.set(xlim=(0, 1.95), ylim=(0, 0.68), xlabel="Complexity of the system (bits)", ylabel="Informativity (bits)")
    ax.set_xticks([0, 0.5, 1, 1.5])
    ax.set_yticks([0, 0.2, 0.4, 0.6])
    return fig


# --- 2. Names in Finland (Ramscar, Chen, Futrell & Mahowald 2026) ------------

# The same steps as prediction2.R, which draws Figure 3 of the paper.
SAMPLE = 50
PERIODS = ["Up to 1730", "1730–1780", "1780–1830", "1830–1880", "After 1880"]


def finland_table(csv):
    """Per parish and period: share with a hereditary byname, prefix-name entropy."""
    d = pd.read_csv(csv, keep_default_na=False, na_values=["NA"])
    d["child_first_nameN"] = d.child_first_nameN.fillna("NA")
    d["period"] = pd.cut(d.birth_year, [-np.inf, 1730, 1780, 1830, 1880, np.inf], labels=False)
    d["byname"] = d.dad_last_nameN.notna()
    groups = d.groupby(["parish_id", "period"])
    table = groups.agg(byname=("byname", "mean"), n=("byname", "size"), lon=("lon", "first"), lat=("lat", "first"))
    # Entropy of one random sample of 50 births, so that parish size does not matter.
    big = groups["child_first_nameN"].transform("size") >= SAMPLE
    names = d[big].groupby(["parish_id", "period"])["child_first_nameN"].sample(SAMPLE, random_state=42)
    share = names.groupby([d.parish_id, d.period]).value_counts(normalize=True)
    table["entropy"] = -(share * np.log2(share)).groupby(level=[0, 1]).sum()
    return table.reset_index().dropna(subset=["lon", "lat"])


def polygon_path(geometry):
    verts, codes = [], []
    for poly in getattr(geometry, "geoms", [geometry]):
        if poly.geom_type != "Polygon":
            continue
        for ring in [poly.exterior, *poly.interiors]:
            xy = np.asarray(ring.coords)[:, :2]
            verts.append(xy)
            codes += [MplPath.MOVETO] + [MplPath.LINETO] * (len(xy) - 2) + [MplPath.CLOSEPOLY]
    return MplPath(np.concatenate(verts), codes)


WINDOW = 50e3, 6.60e6, 770e3, 7.80e6  # the part of the Finnish national grid that is drawn


def finland_land(countries):
    """Finland, its neighbours, and a function from degrees to the national grid."""
    from pyproj import Transformer
    from shapely import transform
    from shapely.geometry import box, shape

    to_map = Transformer.from_crs(4326, 3067, always_xy=True).transform  # the Finnish national grid
    window = box(5, 53, 45, 73)
    home, around = [], []
    for f in json.loads(Path(countries).read_text())["features"]:
        g = shape(f["geometry"])
        if not g.intersects(window):
            continue
        g = transform(g.buffer(0).intersection(window), to_map, interleaved=False).simplify(1500)
        (home if f["properties"]["ADMIN"] in ("Finland", "Aland") else around).append(g)
    return home, around, to_map


def finland(table, countries, theme, narrow):
    c = start(theme)
    home, around, to_map = finland_land(countries)
    middle = table.entropy.median()
    cmap = LinearSegmentedColormap.from_list("names", [c["warm"], c["neutral"], c["accent"]])
    specs = [("byname", "Hereditary bynames", TwoSlopeNorm(0.5, 0, 1), [0, 0.5, 1], ["0%", "50%", "100%"], "neither"),
             ("entropy", "Prefix-name entropy", TwoSlopeNorm(middle, middle - 0.8, middle + 0.8),
              [middle - 0.8, middle, middle + 0.8], [f"{middle + k:.1f}" for k in (-0.8, 0, 0.8)], "both")]
    w, h = (360, 990) if narrow else (748, 610)
    fig = plt.figure(figsize=(w / 100, h / 100))

    def place(x, y, dx, dy):  # pixels from the top left
        return fig.add_axes([x / w, 1 - (y + dy) / h, dx / w, dy / h])

    def label(m, x, y, text, size=10, **kw):
        stack(m, x / w, 1 - y / h, text, size, coords="figure fraction", **kw)

    for row, (col, title, norm, ticks, names, extend) in enumerate(specs):
        for i, period in enumerate(PERIODS):
            if narrow:
                m = place(64 + row * 150, 74 + i * 183, 106, 177)
                if row == 0:
                    label(m, 0, 74 + i * 183 + 88, period.replace("–", "–\n").replace("to ", "to\n").replace("After ", "After\n"), 9,
                          color=c["muted"])
            else:
                m = place(i * 152, 66 + row * 308, 140, 233)
                label(m, i * 152 + 70, 53 + row * 308, period, 9, color=c["muted"], ha="center")
            for g in around:
                m.add_patch(PathPatch(polygon_path(g), fc=c["land"], ec="none", alpha=0.35))
            for g in home:
                m.add_patch(PathPatch(polygon_path(g), fc=c["land"], ec="none"))
            t = table[(table.period == i) & table[col].notna()]
            t = t.iloc[np.argsort(np.abs(norm(t[col].to_numpy()) - 0.5))]
            px, py = to_map(t.lon.to_numpy(), t.lat.to_numpy())
            dots = m.scatter(px, py, c=t[col], cmap=cmap, norm=norm, s=7 if narrow else 9, ec=c["bg"], lw=0.25, zorder=3)
            m.set(xlim=WINDOW[::2], ylim=WINDOW[1::2], aspect="equal")
            m.axis("off")
        if narrow:
            label(m, 64 + row * 150 + 53, 12, title, ha="center")
            cax = place(64 + row * 150 + 3, 28, 100, 7)
        else:
            label(m, 0, 12 + row * 308, title)
            cax = place(170, 8 + row * 308, 150, 8)
        bar = fig.colorbar(dots, cax=cax, orientation="horizontal", ticks=ticks, extend=extend)
        bar.outline.set_visible(False)
        cax.set_xticklabels(names)
        cax.tick_params(length=0, pad=2.5)
        if col == "entropy":
            if narrow:
                label(m, 64 + row * 150 + 53, 63, "bits", 9, color=c["muted"], ha="center")
            else:
                label(m, 336, 12 + row * 308, "bits: higher means more varied first names", 9, color=c["muted"])
        elif not narrow:
            label(m, 336, 12, "share of births whose father had one", 9, color=c["muted"])
    return fig


def trail(ring, x0, y1, scale):
    """An outline as an SVG path, in relative steps to keep the file small."""
    points = np.round((np.array(ring.coords[:-1])[:, :2] - (x0, y1)) * (scale, -scale)).astype(int)
    steps = " ".join(f"{dx} {dy}" for dx, dy in np.diff(points, axis=0))
    return f"M{points[0][0]} {points[0][1]}l{steps}z".replace(" -", "-")


def write_data(out, name, data):
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    out.write_text(f"// Made by research_figures/make_figures.py.\nwindow.{name} = {text};\n", encoding="utf-8")


def finland_interactive(table, countries, out):
    """Write the data that site.js draws the Finland maps from, in kilometres."""
    from shapely.geometry import box

    home, around, to_map = finland_land(countries)
    x0, y0, x1, y1 = WINDOW

    def outline(shapes):
        clipped = [g.buffer(0).intersection(box(*WINDOW)) for g in shapes]
        return "".join(trail(ring, x0, y1, 1e-3) for g in clipped for part in getattr(g, "geoms", [g])
                       if part.geom_type == "Polygon" and part.area > 4e6 for ring in (part.exterior, *part.interiors))

    middle = table.entropy.median()
    parishes = []
    for _, rows in table.groupby("parish_id"):
        x, y = to_map(rows.lon.iloc[0], rows.lat.iloc[0])
        rows = rows.set_index("period").reindex(range(len(PERIODS)))

        def column(values, digits):
            return [None if pd.isna(v) else round(float(v), digits) if digits else int(round(v)) for v in values]

        parishes.append([round((x - x0) / 1e3, 1), round((y1 - y) / 1e3, 1),
                         column(rows.byname * 100, 0), column(rows.entropy, 2), column(rows.n, 0)])
    write_data(out, "FINLAND_NAMES", {
        "width": (x1 - x0) / 1e3, "height": (y1 - y0) / 1e3, "home": outline(home), "around": outline(around),
        "themes": {name: {k: c[k] for k in ("bg", "ink", "land", "warm", "neutral", "accent")} for name, c in THEMES.items()},
        "periods": PERIODS,
        "entropy": [round(float(middle + k), 3) for k in (-0.8, 0, 0.8)],  # the ends and middle of the colour scale
        "parishes": parishes,  # x, y, then per period: % with a hereditary byname, entropy in bits, births
    })


# --- 3. Languages (Chen, Gil, et al. 2024, PLoS ONE) -------------------------

def language_table(csv, glottolog):
    """Languages with coordinates and at least one grammatical feature score."""
    d = pd.read_csv(csv, encoding="latin1", low_memory=False)
    first = list(d.columns).index("code_label_B014") + 1
    scores = d.iloc[:, first:].apply(pd.to_numeric, errors="coerce").notna().sum(axis=1)
    d = d[["Glottocode", "name_WALS", "Latitude", "Longitude"]].assign(scores=scores)
    d = d[(d.scores > 0) & d.Latitude.notna() & d.Glottocode.notna()]
    # Some languages have several WALS entries, such as Mandarin and Kunming.
    # Keep the one with the most data, which also gives the dot its place and name.
    best = d.sort_values("scores", ascending=False, kind="stable").drop_duplicates("Glottocode")
    d = d.loc[best.index.sort_values()].copy()
    # The file is UTF-8 with a few stray bytes, so it is read as Latin-1 and the names repaired.
    d["name"] = d.name_WALS.map(lambda name: name.encode("latin1").decode("utf8", "replace"))
    # Look the family up by Glottocode: the table's own family column disagrees
    # with Glottolog for some rows (Kati, for example, is listed as Trans New Guinea).
    languoid = pd.read_csv(glottolog, low_memory=False).set_index("id")
    top = d.Glottocode.map(languoid.family_id)
    d["family"] = top.fillna(d.Glottocode).map(languoid.name)
    # Glottolog retired this entry, so it has no family there. Nuuchahnulth is Wakashan.
    d.loc[d.Glottocode == "noot1239", "family"] = "Wakashan"
    d["isolate"] = (top.isna() & (d.Glottocode.map(languoid.level) == "language")).to_numpy()
    return d


# The ten largest families in the sample; every other family is grey.
FAMILY_STYLE = [("#1767b0", "o"), ("#7b3fa0", "o"), ("#a32a1c", "o"), ("#1b7a3a", "^"), ("#d1256b", "o"),
                ("#6f4518", "^"), ("#d97400", "s"), ("#0b7285", "s"), ("#857500", "^"), ("#c238a8", "D")]


def lighter(colour):
    """The same hue, light enough for the dark theme."""
    import colorsys
    from matplotlib.colors import to_rgb
    hue, _, saturation = colorsys.rgb_to_hls(*to_rgb(colour))
    return colorsys.hls_to_rgb(hue, 0.70, max(saturation, 0.6))


def project(table, land):
    """The continents and the languages on an Equal Earth map, in metres."""
    from pyproj import Transformer
    from shapely.affinity import translate
    from shapely import transform
    from shapely.geometry import box, shape
    from shapely.ops import unary_union

    centre = 11  # the edge of the map then runs through the Bering Strait
    to_map = Transformer.from_crs("EPSG:4326", f"+proj=eqearth +lon_0={centre} +datum=WGS84", always_xy=True).transform
    inside = box(centre - 179.999, -57, centre + 179.999, 84)
    pieces = []
    for f in json.loads(Path(land).read_text())["features"]:
        g = shape(f["geometry"]).buffer(0)
        for shift in (0, 360):
            part = translate(g, shift).intersection(inside)
            if not part.is_empty:
                pieces.append(part)
    continents = transform(unary_union(pieces).segmentize(1), to_map, interleaved=False)
    x0, y0, x1, y1 = continents.bounds
    x, y = to_map(table.Longitude.to_numpy(), table.Latitude.to_numpy())
    x0, x1 = min(x0, x.min()) - 1e5, max(x1, x.max()) + 1e5
    return continents, x, y, (x0, y0, x1, y1)


def interactive(table, land, out):
    """Write the data that site.js draws the interactive map from."""
    continents, x, y, (x0, y0, x1, y1) = project(table, land)
    width = 1000
    scale = width / (x1 - x0)
    height = round((y1 - y0) * scale, 1)

    shapes = continents.simplify(0.2 / scale)
    path = "".join(trail(ring, x0, y1, 10 * scale) for part in getattr(shapes, "geoms", [shapes]) if part.area * scale**2 > 0.05
                   for ring in (part.exterior, *part.interiors))
    sizes = table.family.value_counts()
    number = {family: i for i, family in enumerate(sizes.index)}
    write_data(out, "LANGUAGE_MAP", {
        "width": width, "height": height, "land": path,  # the outline is in tenths of a unit
        "themes": {name: {k: c[k] for k in ("bg", "land", "cloud", "ink")} for name, c in THEMES.items()},
        "styles": [{"light": colour, "dark": to_hex(lighter(colour)), "shape": marker} for colour, marker in FAMILY_STYLE],
        "families": [[family, int(n)] for family, n in sizes.items()],
        # name, family number, x, y, and 1 for a language isolate
        "languages": [[row.name, number[row.family], round((px - x0) * scale, 2), round((y1 - py) * scale, 2),
                       int(row.isolate)]
                      for row, px, py in zip(table[["name", "family", "isolate"]].itertuples(index=False), x, y)],
    })


def world(table, land, theme, narrow):
    c = start(theme)
    continents, x, y, (x0, y0, x1, y1) = project(table, land)
    width, legend = (NARROW, 1.32) if narrow else (WIDE, 0.82)
    tall = width * (y1 - y0) / (x1 - x0)
    fig = plt.figure(figsize=(width, tall + legend))
    ax = fig.add_axes([0, legend / (tall + legend), 1, tall / (tall + legend)])
    ax.add_patch(PathPatch(polygon_path(continents), fc=c["land"], ec="none"))
    size = 5 if narrow else 14
    sizes = table.family.value_counts()
    named = list(sizes.index[:len(FAMILY_STYLE)])
    rest = ~table.family.isin(named).to_numpy()
    dot = dict(ec=c["bg"], lw=0.15 if narrow else 0.35)
    ax.scatter(x[rest], y[rest], s=size * 0.75, color=c["cloud"], zorder=3, **dot)
    keys = []
    for family, (colour, marker) in zip(named, FAMILY_STYLE):
        colour = lighter(colour) if theme == "dark" else colour
        at = (table.family == family).to_numpy()
        ax.scatter(x[at], y[at], s=size, color=[colour], marker=marker, zorder=4, **dot)
        keys.append((family, int(at.sum()), colour, marker))
    keys.append(("Other families and isolates", int(rest.sum()), c["cloud"], "o"))
    ax.set(xlim=(x0, x1), ylim=(y0, y1), aspect="equal")
    ax.axis("off")
    key = fig.add_axes([0, 0, 1, legend / (tall + legend)])
    key.set(xlim=(0, width), ylim=(legend, 0))
    key.axis("off")
    columns = 2 if narrow else 4
    rows = -(-len(keys) // columns)
    for i, (family, n, colour, marker) in enumerate(keys):
        kx, ky = 0.09 + ([0, 1.62] if narrow else [0, 1.42, 3.4, 5.15])[i // rows], 0.22 + (i % rows) * 0.205
        key.scatter(kx, ky, s=24, color=[colour], marker=marker, lw=0)
        key.text(kx + 0.12, ky, f"{family} ({n})", fontsize=8.5 if narrow else 9, va="center", color=c["ink"])
    return fig


# --- 4. The noisy channel ----------------------------------------------------

def noisy_channel(theme, narrow):
    c = start(theme)
    w, h = (360, 616) if narrow else (748, 410)
    fig = plt.figure(figsize=(w / 100, h / 100))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set(xlim=(0, w), ylim=(h, 0))
    ax.axis("off")
    serif = dict(family=["Source Serif 4", "DejaVu Serif"])

    def card(x, y, cw, ch, edge=None):
        ax.add_patch(FancyBboxPatch((x + 12, y + 12), cw - 24, ch - 24, boxstyle="round,pad=12", fc=c["card"],
                                    ec=edge or c["line"], lw=1.6 if edge else 0.9))

    def text(x, y, s, size=10, color="ink", **kw):
        if "\n" in s:
            return stack(ax, x, y, s, size, c[color], **kw)
        return ax.text(x, y, s, fontsize=size, color=c[color], **{"va": "center", "ha": "left", **kw})

    def words(x, y, parts, size):
        """One line of words, with some of them in another colour."""
        fig.canvas.draw()
        for s, color in parts:
            t = text(x, y, s, size, color, va="baseline", **serif)
            box_ = t.get_window_extent().transformed(ax.transData.inverted())
            x = box_.x1 + size * 0.34

    def arrow(a, b, color="muted"):
        ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=13, color=c[color], lw=1.6, shrinkA=0, shrinkB=0))

    rng = np.random.default_rng(4)

    def noise(a, b, x, y, vertical=False):
        steps = 34 if vertical else 90
        t = np.linspace(0, 1, steps)
        jag = rng.uniform(-1, 1, steps) * 13 * np.sin(np.pi * t) ** 0.6
        along = a + (b - a) * t
        ax.plot(*((x + jag, along) if vertical else (along, y + jag)), color=c["warm"], lw=1.3, solid_joinstyle="round")

    def bar(x, y, full, share, color):
        ax.add_patch(FancyBboxPatch((x + 4, y - 0.5), full - 8, 1, boxstyle="round,pad=4", fc=c["land"], ec="none"))
        ax.add_patch(FancyBboxPatch((x + 4, y - 0.5), max(full * share - 8, 0.5), 1, boxstyle="round,pad=4", fc=c[color], ec="none"))

    said = [("The mother gave the candle", "ink")]
    # Illustrative sizes, not estimates: prior, likelihood, and their normalised product.
    prior, like = np.array([0.80, 0.05]), np.array([0.35, 0.95])
    post = prior * like / (prior * like).sum()

    if narrow:
        card(1, 2, 358, 74)
        text(16, 22, "The speaker means", 9, "muted")
        words(16, 54, said + [("to", "warm"), ("the daughter.", "ink")], 11)
        noise(82, 124, 60, 0, vertical=True)
        text(84, 103, "Noise: a small word gets lost", 9.5, "warm")
        card(1, 130, 358, 74)
        text(16, 150, "The listener hears", 9, "muted")
        words(16, 182, said + [("the daughter.", "ink")], 11)
        arrow((60, 210), (60, 240))
        text(84, 225, "What was meant?", 9.5, "ink")
        top, lefts, full = 246, [16], 150
        for i, (reading, color) in enumerate([("The daughter got the candle", "accent"), ("The candle got the daughter", "cloud")]):
            y = top + i * 152
            card(1, y, 358, 142, c["accent"] if i == 0 else None)
            text(16, y + 24, reading, 11.5, "ink", **serif)
            for j, (label, share) in enumerate([("Likely thing to say?", prior[i]), ("Likely to be heard this way?", like[i]),
                                                ("Belief in this reading", post[i])]):
                yy = y + 56 + j * 28
                text(16, yy, label, 9.5, "ink" if j == 2 else "muted")
                bar(208, yy, 134, share, color)
        text(180, 562, "belief  ∝  likely to say  ×  likely to be heard", 9.5, "ink", ha="center")
        text(180, 593, "A supportive context raises the first bar\nfor the sensible reading.", 9.5, "muted", ha="center")
        return fig

    card(1, 2, 300, 92)
    text(18, 24, "The speaker means", 9.5, "muted")
    words(18, 53, said, 12.5)
    words(18, 76, [("to", "warm"), ("the daughter.", "ink")], 12.5)
    noise(309, 432, 0, 48)
    arrow((428, 48), (441, 48), "warm")
    text(372, 14, "Noise", 10.5, "warm", ha="center")
    text(372, 80, "“to” gets lost", 9.5, "warm", ha="center")
    card(447, 2, 300, 92)
    text(464, 24, "The listener hears", 9.5, "muted")
    words(464, 53, said, 12.5)
    words(464, 76, [("the daughter.", "ink")], 12.5)
    arrow((597, 101), (597, 136))
    text(583, 118, "What was meant?", 10, "ink", ha="right")

    card(1, 142, 746, 200)
    cols = [252, 424, 596]
    full = 128
    for x, head in zip(cols, ["Is it a likely\nthing to say?", "Would it end up\nheard this way?", "Belief in\nthis reading"]):
        text(x, 177, head, 10, "ink" if x == cols[2] else "muted")
    text(18, 177, "Possible\nreading", 10, "muted")
    for x, sign in ((cols[1] - 22, "×"), (cols[2] - 22, "∝")):
        for y in (232, 298):
            text(x, y, sign, 13, "muted", ha="center")
    ax.plot([18, 730], [265, 265], color=c["line"], lw=0.8)
    for i, (reading, color) in enumerate([("The daughter\ngot the candle", "accent"), ("The candle\ngot the daughter", "cloud")]):
        y = 232 + i * 66
        text(18, y, reading, 12.5, "ink", **serif)
        for x, share in zip(cols, (prior[i], like[i], post[i])):
            bar(x, y, full, share, color)
    arrow((cols[0] + 52, 384), (cols[0] + 52, 350), "accent")
    text(cols[0] + 52, 399, "A supportive context raises this for the sensible reading", 10, "ink", ha="center")
    return fig


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--demonstratives", type=Path, required=True, help="the spatial_demonstratives/sheets folder")
    ap.add_argument("--finland", type=Path, required=True, help="names/Data/finnish_data_selected.csv")
    ap.add_argument("--languages", type=Path, required=True, help="extroverted_language/Data/compiled_table_20231010.csv")
    ap.add_argument("--glottolog", type=Path, required=True, help="Glottolog's languoid.csv")
    ap.add_argument("--natural-earth", type=Path, required=True,
                    help="folder with ne_50m_land.geojson and ne_10m_admin_0_countries.geojson "
                         "(github.com/nvkelso/natural-earth-vector)")
    ap.add_argument("--fonts", type=Path, help="folder with static .ttf files of Outfit and Source Serif 4")
    ap.add_argument("--out", type=Path, default=HERE.parent / "old_site/assets/media/research")
    ap.add_argument("--only", nargs="+", help="draw only these, e.g. languages-map")
    a = ap.parse_args()
    for f in sorted(a.fonts.glob("*.ttf")) if a.fonts else []:
        font_manager.fontManager.addfont(f)
    a.out.mkdir(parents=True, exist_ok=True)

    parishes = finland_table(a.finland)
    languages = language_table(a.languages, a.glottolog)
    for i, t in parishes.dropna().groupby("period"):
        print(f"{PERIODS[i]}: {len(t)} parishes with {SAMPLE}+ births, Spearman {t.byname.corr(t.entropy, 'spearman'):.2f}")
    print(f"{len(languages)} languages")
    draw = {
        "demonstratives": lambda t, n: demonstratives(a.demonstratives, t, n),
        "finland-names": lambda t, n: finland(parishes, a.natural_earth / "ne_10m_admin_0_countries.geojson", t, n),
        "languages-map": lambda t, n: world(languages, a.natural_earth / "ne_50m_land.geojson", t, n),
        "noisy-channel": noisy_channel,
    }
    for name, make in draw.items():
        if a.only and name not in a.only:
            continue
        for theme in THEMES:
            for narrow in (False, True):
                fig = make(theme, narrow)
                suffix = ("-narrow" if narrow else "") + ("-dark" if theme == "dark" else "")
                fig.savefig(a.out / f"{name}{suffix}.webp", dpi=DPI, pil_kwargs={"lossless": True, "quality": 90})
                plt.close(fig)
        if name == "finland-names":
            finland_interactive(parishes, a.natural_earth / "ne_10m_admin_0_countries.geojson", a.out / "finland-names.js")
        if name == "languages-map":
            interactive(languages, a.natural_earth / "ne_50m_land.geojson", a.out / "languages-map.js")
        print("drew", name)


if __name__ == "__main__":
    main()
