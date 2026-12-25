# Editing the preview

These files are the text of the site. The previous Hugo site is in `old_site/`.

After you edit, rebuild the pages:

```
python3 build.py
```

Run that from the project folder.

English lives in `content/en/`. Greek lives in `content/el/`. Each folder uses the same files.

| File | What it controls |
| --- | --- |
| `site.md` | Your name, position, photo, navigation, footer, and the links under the bio |
| `home.md` | The bio, interests, education, fellowships, jobs, the note outside the lab, and media coverage |
| `research.md` | The research page. English only, until you add `content/el/research.md` and a Research link in `content/el/site.md` |
| `publications.md` | Every paper. A paper with `selected:` also appears under Selected papers on the homepage |
| `gallery.md` | The gallery page. `album: stars` shows every photo in `assets/media/albums/stars` |

A graphic on the research page is an image line with its caption on the next line:

```
![Description for screen readers](old_site/assets/media/research/languages-map.webp)
The caption under the graphic.
```

Beside `languages-map.webp`, the builder looks for `languages-map-dark.webp` (dark theme), `languages-map-narrow.webp` (phones), and `languages-map-narrow-dark.webp`, and uses the ones it finds. `research_figures/make_figures.py` draws all of them from the research data.

`languages-map` and `finland-names` also have a `.js` file beside the picture. It holds the data for an interactive version, which the page shows in place of the picture; visitors without JavaScript still see the picture. `make_figures.py` writes these files too, and the code that draws the interactive versions is at the end of `site.js`.

In `site.md`, write the email as `name at example.org`, and link to it with `[Email](email)`. The builder scrambles it, and the real address appears only when a visitor clicks Email. This keeps it away from simple address scrapers, both on the site and in the public GitHub repository, so do not write the full address or a `mailto:` link in `content/`.

Greek paper titles stay shared with `content/en/publications.md` until you add `content/el/publications.md`. Photo, CV, and PDF paths are written from the site root, such as `old_site/content/en/authors/admin/avatar.jpg`. The builder adds the extra `../` for pages in `el/`.

The language menu is the button labeled with the current language. English Research’s Greek choice opens the Greek homepage, because that page does not exist in Greek yet.

A new paper looks like this:

```
## 2026
title: Title of the paper
authors: **Chen** & Someone
venue: Name of the journal
type: journal
pdf: https://example.com/paper.pdf
selected: efficiency
```

`type` is required and sets the heading the paper goes under on the Publications page: `journal`, `conference`, `preprint`, or `thesis`. Within a heading, papers keep the order of this file.

`selected` is optional. Leave it off and the paper stays on the Publications page only. Words after `selected:` are the homepage filters. The ones in use now are `efficiency`, `society`, and `comprehension`.

In gallery sections, `album: city` points at a folder of photos. A line like `IMG_2999.jpg: The Milky Way` sets that photo’s description. Add a place after a bar and it appears when someone hovers the photo and under the full-size preview: `IMG_2999.jpg: The Milky Way | Bar Harbor`. A place by itself is fine: `IMG_3137.jpg: | Cape Cod`. Those places are drawn as pins on the map at the top of the gallery. Photos without a line use the section heading.

The site does not serve the original photos. `build.py` makes a small thumbnail and a 2400px copy of each one in `old_site/assets/media/albums_web/`, and only redoes a photo when it changes. After you add or edit a photo, run `python3 build.py` on your computer (it needs Pillow: `pip3 install pillow`) and commit `albums_web/` with it, because Netlify's build does not make new copies.

A media item in `home.md` is a year, a linked title, and the outlet:

```
### 2026
[Title of the article](https://example.com/story)
Name of the outlet
```
