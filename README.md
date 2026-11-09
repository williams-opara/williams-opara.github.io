# Persona-Style Essay Portfolio

A Persona 3 menu-inspired portfolio for English essays.
Design adapted from Numal Das's Persona-style portfolio.

## Where to edit things

| What | Where |
|---|---|
| Your name, intro, top tags, bio, contact links | `index.html` (look for ✏️ EDIT comments) |
| Essay list (title, tag, course, date, word count, blurb, featured) | `js/model.js` → `essays` |
| Skill bars | `js/model.js` → `skills` |
| Contact form email | `js/model.js` → `contactEmail` |
| Colours | top of `css/style.css` (`--red` is the main accent, despite the name) |

## Adding an essay

1. Pick a short id with no spaces, e.g. `macbeth`.
2. Save the text as `essays/macbeth.txt`:
   - blank line between paragraphs
   - `## Heading` for headings (e.g. `## Works Cited`)
   - `*Title*` for italics
3. Optionally save a PDF as `essays/macbeth.pdf` (the download button hides if it's missing).
4. Add an entry to the `essays` list in `js/model.js` with `id: "macbeth"`.

Each essay gets its own link: `yoursite/#macbeth`.

## Optional images

- `assets/me.jpg`: your photo on the About screen
- `assets/menus/home.jpg`, `essays.jpg`, `skills.jpg`, `about.jpg`, `contact.jpg`: background art per screen

Anything missing just hides itself.

## Run locally

```
python3 -m http.server
```
Run it from inside this folder, then open http://localhost:8000

## Publish

GitHub Pages: upload everything in this folder to a public repo, then
Settings → Pages → Deploy from a branch → main → / (root).
Or drag the folder onto https://app.netlify.com/drop

## Controls

↑ / ↓ select · Enter confirm · Esc back · click the name to go home
