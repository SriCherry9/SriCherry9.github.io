# The Aisle — stippled pastel illustrations (v3, translucent layers)

Based on `belt-version` with the belt views removed (Grid + search only, checkbox-only compare). Illustrations are re-printed as stippled pastel inks: a softened silhouette gives each object a pastel body with dotted edges, and three tone plates (dark, mid, light) add the shading. Each ink plate is printed at reduced opacity and slightly out of register so overlaps layer like stamped ink. Fine-grain dots, crisp shapes; colours come from six themes picked per product. Paper is cream.



New in this version: Grid view (3 per row, larger art) and Belt view (a revolving conveyor; hover, touch or focus holds it; Pause belt button; static scrollable row under reduced motion). Search works in both (name, shelf, ingredient, allergen). The tick-box has no "Compare" word and sits right-aligned.

Butter-yellow paper (#f0e19b), tiles with no white card. All illustrations (and the intro storefront) in one purple + pink pair, sharper print filters (wobble 1.3, almost no grain, no plate drift).

# The Aisle: olive riso version

Walk into the store, open an aisle, read a label, compare two products, decide.
Built on `system-version` with an olive green paper and one fixed two-colour print for every illustration. The original project, `threshold-version`, `riso-version` and `system-version` are untouched.

## Run it
Open `index.html` (works from file://; `data/products.js` is the fallback when `fetch` is blocked), or serve the folder: `python3 -m http.server 8000`.

## Story flow
01 Walk the aisle, 02 Read the label (pick a product, receipt pop-up), 03 Compare two, 04 Decide. Tick the Compare box at the top of two tiles; a sticky tray appears at the bottom. Once two are ticked every other box is disabled, and the tray's Compare button opens a receipt pop-up with the rings, heatmap, ingredient strips and the verdict.

## What is different in this version
- **Paper:** olive green (`--paper: #c8cc94`) with the same fibre and grain texture. Every category ink was darkened just enough to keep at least 4.5:1 contrast on it.
- **Illustrations:** all 24 product prints, and the opening storefront, use the same two inks: navy `#232f78` (linework plate) and red-orange `#f0553a` (tone plate), printed slightly out of register.
- **Compare pop-up:** the first product's charts use navy and the second's use red-orange, so the two are always distinguishable.

## Design system rules

**Type scale: augmented fourth (1.414), base 16px**

| Token | Size |
|---|---|
| step--1 | 0.707rem |
| step-0 | 1rem |
| step-1 | 1.414rem |
| step-2 | 2rem |
| step-3 | 2.828rem |
| step-4 | 4rem |
| step-5 | 5.657rem |

Line heights are multiples of 8px. Fonts: Anton (display) and Raleway (everything else, variable weight), both SIL OFL 1.1, bundled in `fonts/` with licences.

**Spacing:** every margin, padding, gap and size is a multiple of 8px (8, 16, 24, 32, 40, 48, 64, 80, 96). Stroke is 2px.

**Colour rule:** one ink per food category. The product title and the category (shelf) label always share that ink. Illustrations ignore the category ink and share the fixed navy and red-orange pair.

| Category | Ink |
|---|---|
| Bakery | #8a4b14 |
| Soup | #b73a09 |
| Drinks | #0d6ea8 |
| Pantry | #8a6200 |
| Seafood | #3846b5 |
| Dairy | #00796f |
| Dessert | #c42a5c |
| Deli | #a3261e |
| Fresh | #2b7a2f |
| Mains | #6b2fa0 |
| Breakfast | #a3187f |

All inks reach at least 4.4:1 on the paper colour (#f3ece1).

**Ingredient quality is shown by pattern, not extra colours:** whole (solid), staple (hatch), processed (cross-hatch), added sugar or salt (dots), not specified (tint).

## Visualisations (Chart.js 4, chartjs-chart-matrix, GSAP 3)
- Ingredient strip (Pudding-style hierarchy bar)
- Per-ingredient ring with "% whole food" in the centre
- Compare pop-up: concentric ring (outer = first product, inner = second)
- Allergen heatmap (one product, compare, and the whole aisle)
- Hatched bar charts ("How common is this allergen?")

All share the same sketchy wobble filter. Each chart has a `role="img"` label and a screen-reader table alternative.

## Data caveat
`data/products.json` holds 24 products (well under 1 MB). Ingredient **quantities are estimates** from role weights (main 55, sweetener 15, fat/oil 15, seasoning 15), and the quality tier is classified from ingredient names. The page says so.

## Criteria
Flexbox layout (mobile and desktop), Chart.js and GSAP, asynchronously loaded data, several views, aria labels, skip link, focus management, reduced-motion support.

## Licences
Chart.js (MIT), chartjs-chart-matrix (MIT, in `vendor/`), GSAP (standard licence), Anton and Raleway (OFL).

## Watercolour version
Illustrations are painted, not stippled: each product's silhouette is filled with a pale base wash, a neighbouring-hue wash through soft noise blotches (wet-in-wet), a tonal glaze from the sketch's shading, deeper pigment pooled toward the edge, and fine granulation. The rim is a grainy, fuzzy speckle and a faint pencil line sits on top. See `sketchSvg()` in app.js and the `fBlot*`, `fPool`, `fTone`, `fGran`, `thrS` filters in index.html. Themes are now [deep, wash, light].


## Watercolour 2
Pure watercolour: no stipple dots, no pencil linework. Smooth wobbly silhouette edge, wet-in-wet blotches, pooled pigment at the rim, soft tonal glaze from the sketch, faint paper grain.


## Crayon version
Bold gouache / crayon look: ragged silhouette, flat streaky colour blocks (base + two patches + cream highlight), blue/yellow misregistered rims, dry-brush tooth, dark drawn contours. See `sketchSvg()` and the `fPA*`, `fPB*`, `fHL*`, `fTooth`, `fLn`, `fSh`, `thrS` filters.


## Crayon 2
Same gouache look, but colour now follows the form: the sketch's own shading is posterised into mid and dark paint layers and the contours are drawn in deep colour, so each product reads clearly. Random patches are reduced to one soft layer.


## Crayon 3
Every product has its own natural food palette (golden fish sticks, yellow lemonade, brown chocolate cake, golden dosa, brown satay...) so the illustration matches the title at a glance. Drawing technique is unchanged from Crayon 2.


## Crayon 4
Crayon 3 natural colours kept. Pesto Chicken keeps its Crayon 3 drawing (a drumstick redraw read worse); Masala Dosa as a long rolled crepe with potato filling and two chutney bowls.


## Crayon 5
Back to the bright crayon palette (warm, peach, berry, plum, blue, green). Hues are matched to each food where the palette allows (fish sticks, satay, dosa, lemonade in warm yellows and oranges; soups in warm; Chocolate Cake stays plum), with the clearer form-following drawing and the redrawn Masala Dosa.


## Crayon 6
Every product is painted in the real colours of the food (red apple, orange juice, blue-grey tuna, yellow lemonade, brown chocolate cake...) with a second ingredient colour as the accent patch (lime in lemonade, carrot in soup, cherry on cake, tomato in quinoa). Shapes and technique as Crayon 5.


## Crayon 7
Masala Dosa redrawn: long thin crisp crepe with ridges and toasted spots, open end showing the potato masala and peas, spilled filling on a steel plate, sambar and chutney bowls.


## Crayon 8
Masala Dosa redrawn from a reference photo: long rolled crepe with curved toasted bands, golden potato masala at the open end, green oval plate, three small bowls (coconut chutney, chutney, sambar).
## Crayon 9
Avoid chips and tiles have hover states, search is sticky, strip charts removed (ring and heatmap stay), compare tray restyled (Clear left, Compare right), product pop-up shows the other picked item and a one-click compare.


## Crayon 10 (light)
- Search removed.
- Illustrations are pre-rendered once to `art/*.webp` (24 images, about 1.4 MB in all) from the crayon9 page. The live SVG filter pipeline that drew them in the browser is gone from the page, and so are its 20+ filters in index.html.
- `sketches.js` is kept in the folder as the source of the drawings but is no longer loaded.
- Hover on tiles only lifts and outlines the tile. The tray and tile outline no longer use an SVG filter.


## Crayon 11 (checked against the rubric)
- Data: `fetch` + `await response.json()` in an async `loadData()`; `data/products.js` is now loaded only if that request fails (file:// use), not on every visit.
- Accessibility: automated axe-core scan (WCAG 2.2 AA + best practice) on the grid, product, compare and insights pop-ups at 1440 and 390 px. Fixed the H1 "The" contrast and the tile accessible names, which now come from their visible text.


## Crayon 12
Footer note removed. Compare bar restyled as a soft paper strip (thin top line, faint lift) instead of a framed card with a hard offset shadow. Font and library licences are still in `fonts/` and `vendor/`.

## Crayon 13

The intro storefront is now drawn in the same crayon style as the product art and contains no text. It is four pre-rendered WebP layers (`art/store-clouds.webp`, `store-scene.webp`, `store-door-l.webp`, `store-door-r.webp`) stacked in `.store`; GSAP slides the two door layers apart and drifts the clouds, so the intro stays light (about 280 KB in total). The old SVG storefront and its text were removed.

## Crayon 14

- Aisle insights: Heatmap / Table buttons sit at the top right of the heading (replacing the "read as a table" disclosure); the "Till roll" label is gone.
- Heatmap cells (insights and compare) are hand-drawn: wobbly crayon outline, colour wash with strokes, blue/yellow rims; absent allergens are dashed pencil boxes.
- The sticky compare tray appears only after a tick on a main-page tile, and is hidden while any pop-up is open. Picking inside the product pop-up no longer raises it.
- The avoid chips, Aisle insights button and the colour key are one sticky bar at the top of the page while the shelves scroll (one compact row on phones, chips scroll sideways).

## Crayon 15

On phones, Aisle insights sits on its own row below the Avoid chips (still part of the sticky top bar).

## Crayon 16

Only two products are ever compared, but the picks are no longer locked. Tick a third tile and the tray asks which of the two it replaces (or Cancel). In the product pop-up, a third product offers Replace A / Replace B instead of a disabled button.


## Crayon 17

Product pop-up: the ring chart is centred and the ingredient list beside it is removed from view (it stays for screen readers). Hover or tap any slice to see its whole quality group: what foods, how many, and about how much of each. The legend now lists only the groups that product has, with their share. The colour key and the quality-group legend use hand-drawn squares (wobbly outline, off-register blue and yellow rims, crayon fill) to match the heatmap and the illustrations.

## Crayon 18
Ring tooltip redesigned for readability: group name with its sketch swatch, a one-line meaning, a bold summary ("2 ingredients · about 74% of this product"), then one row per food with its share and a bar. The hovered food is marked with ▸ and a full-strength bar. Other charts keep the simple tooltip.
Also in crayon 18: allergen tags use hand-drawn sketch icons (milk bottle, wheat, egg, fish, shell, peanut, nut, soybean pod) and the diet tags use a sketch tick or cross, replacing the text symbols. Dashed dividers inside the product and compare pop-ups are now 1px and grey, matching the main page.
