---
name: drawio-diagram
description: Create or edit architecture diagrams in this blog (site). All diagrams are draw.io, generated from code in tools/drawio/ and baked to SVG at build time. Use when adding or changing a gallery diagram under src/content/diagrams/, adding a diagram to a post body, picking icons, separating overlapping or crossing edges, or debugging draw.io output that looks wrong — labels crossing container borders, edges overlapping, lines routed through the wrong container, or icons rendering in the wrong style.
---

# draw.io diagrams in this blog

Every diagram in this project is draw.io. The markdown pipeline has no diagram
code-block plugin, so a diagram can never be written inline — it is always generated
to SVG first and referenced as an image.

Project root for all paths: `site/`.

Every rule here came from measuring real output. Follow them as defaults; deviate
only with a measurement that says otherwise.

## Where diagrams live

Nothing is hand-authored as XML. `tools/drawio/figures.mjs` declares the diagrams
and `render.mjs` generates `.drawio`, substitutes labels, and calls the draw.io CLI.

```
tools/drawio/
  figures.mjs   diagram definitions + DOCS (gallery) + POST_FIGURES (post bodies)
  build.mjs     XML helpers: icon() group() tile() edge() mxfile(), ICON map
  labels.json   ko / en / ja label tables
  icons/        icon PNGs, embedded as data URIs
  render.mjs    generate -> substitute -> drawio CLI -> manifest
```

Output — every figure is rendered **twice**, light and dark:

| | Path |
| --- | --- |
| Gallery SVG | `public/diagrams/<slug>/<figure>[.<locale>][.dark].svg` |
| Post-body SVG | `public/diagrams/posts/<name>.<locale>[.dark].svg` |
| Manifest | `src/generated/diagrams.json` — `src` + `darkSrc` per locale |

Both `public/diagrams/` and `src/generated/` are gitignored — they are build output.

## Adding a gallery diagram

1. Write a builder function in `figures.mjs` and register it under `DOCS`:

```js
export const DOCS = {
  'my-arch': {
    localized: true,          // false = one language-neutral SVG shared by all locales
    figures: [['01-overview', myOverview]],
  },
};
```

2. Add any new label keys to all three locales in `labels.json`. Reference them in
   the builder with `L('key')`, which emits a `${key}` placeholder.
3. Create `src/content/diagrams/my-arch/index.md`. `figures[].file` must match the
   figure name registered in `DOCS`.

## Adding a diagram to a post body

draw.io cannot render inside a markdown code fence, so bake it first and reference
the image.

1. Register the builder in `POST_FIGURES` (always localized).
2. In the post markdown, use an absolute path including the locale:

```markdown
![kube-proxy-flow](/diagrams/posts/kube-proxy-flow.ko.svg)
```

Each locale's markdown points at its own SVG. The path must be absolute —
`satteri-wiki-image.mjs` rewrites *relative* image paths to `/images/...` for the
old Chirpy assets, and would mangle a relative diagram path.

## Dark mode

Site dark mode is a manual `data-theme` toggle on `<html>`. draw.io's default
`--theme auto` makes the SVG follow the **OS** `prefers-color-scheme`, so the two
are decoupled and an adaptive SVG cannot track the toggle. A referenced SVG's
internals are also out of CSS's reach.

So both variants are baked and swapped in markup:

- `render.mjs` runs the CLI once per theme with `--theme light|dark`.
- Gallery components use `DiagramImage.astro`, which emits two `<img>` tags with
  `.diagram-light` / `.diagram-dark`.
- Post bodies get the same treatment from `satteri-diagram-theme.mjs`, which expands
  any `/diagrams/**.svg` image into both variants. Markdown only names the light one.
- `global.css` hides the wrong one per `[data-theme]`.

Two consequences when authoring:

**Never hardcode `fontColor`.** `--theme dark` cannot override an explicitly set
style, so a hardcoded dark label stays dark on a dark background. `icon()` and
`edge()` deliberately omit it. `tile()` keeps `fontColor=#ffffff` because that text
sits on a saturated brand colour in both themes.

**Black line-art icons need a dark variant.** AWS's General-class icons (User,
Internet Gateway) are black and vanish on dark. `make-dark-icons.py` measures each
icon's luminance and saturation and inverts only the dark monochrome ones into
`icons/<name>.dark.png`; `iconDataUri()` prefers that file in the dark pass. Run it
after adding an icon:

```bash
python3 tools/drawio/make-dark-icons.py
```

It is a one-off generator whose output is committed — Python is not a build
dependency.

## Hard rules

### 1. Never use draw.io's built-in AWS stencil

`shape=mxgraph.aws4.resourceIcon` is the 2019 generation: flat background, black
line art. draw.io 32.8.0 bundles only `aws`/`aws2`/`aws3`/`aws4` — there is no
`aws24`/`aws25`.

Use `icon()` from `build.mjs`, which emits `shape=image` with a base64 data URI from
`tools/drawio/icons/`. Those are the current-generation AWS icons.

### 2. Icon style mixing is correct, not a bug

AWS's own icon system draws these differently. Do not try to force one style.

| Class | Look | Examples |
| --- | --- | --- |
| Service | colour gradient tile | ELB, EKS, EC2, Fargate, Aurora, S3, ECR, Bedrock |
| Resource | purple line art | NAT Gateway, Internet Gateway, ENI |
| General | black line art | User, Client |

There is no gradient variant of NAT Gateway or Internet Gateway; the line art is
the correct asset. But pick the *service* tile where one exists — ALB must use
`elastic-load-balancing.png`, not the line-art `elb-application-load-balancer.png`.

For a service with no icon at all (Anthropic, OpenAI), use `tile()`.

### 3. Let `connect()` place the connection points

`connect()` computes them, and it is almost always right. It picks the **facing
side** from the two nodes' relative centres, then splits that side into `n + 1` parts
when `n` edges share it — two incoming edges land at 1/3 and 2/3, four at 1/5 … 4/5.
Order follows the other endpoint's position along the side, so the runs do not cross.

This needs node geometry, which `icon()`, `tile()` and `group()` register as they are
built. `mxfile()` resolves all edges at once — that is why `connect()` returns a spec
object instead of XML, and why edge specs must go in the same `cells` array.

Do not pass `exit`/`entry` just to spread edges apart; that is what the automatic
split already does. Override only when the geometry genuinely demands it.

### 3a. Separating the middle of crossing edges

Splitting the endpoints does not separate the **middle** of two edges that change
rank — both still descend through the same vertical channel and read as one line.
Give each a distinct `channel: <absolute x>`; it inserts a waypoint at that x,
halfway between the two nodes.

When you do hand-write `points`, route through the **gaps between boxes** rather than
around everything. Work the corridors out from the absolute coordinates first — in
`vpc-3tier` the clear lanes are x=521 (between the private and isolated subnets) and
y=250 (between the public and private subnets). Taking the long way around the
outside reads as the line heading away from its target before doubling back.

A manual `exit`/`entry` does not take part in the automatic split, so it can land on
the same point as an auto-placed edge. Pick a fraction that avoids the auto one —
with a single auto edge on that side, that means anything other than 0.5.

Routing levers, in the order to reach for them:

| Problem | Fix |
| --- | --- |
| X-shaped crossing | `edgeStyle=orthogonalEdgeStyle` (always on) |
| Several edges meeting one node | nothing — `connect()` splits the side |
| Crossing edges sharing a vertical run | `channel: x` on each, different values |
| A route cutting through the wrong container | `points: [[x, y], …]` through the gaps between boxes |
| A crossing that has to stay | `jumpStyle=arc` (always on) |

### 4. Align rows so straight runs stay straight

The orthogonal router inserts a jog whenever two connected nodes' centres differ on
the cross axis — even by 10px. Give nodes that should connect in a straight line the
same centre coordinate, and leave `exit`/`entry` off that pair so the default
centre-to-centre path is used. Setting connection-point ratios on an already-aligned
pair reintroduces the bend.

Only edges that genuinely change rank should bend; those are the ones that need
channel waypoints.

### 5. Waypoints are absolute diagram coordinates

Not relative to the parent container, even for an edge whose endpoints are inside
one. Work out the absolute position (container `x` + child `x`) before choosing a
channel, and keep the channel inside the container it belongs to — a waypoint
outside the VPC box routes the line out of the VPC, which is semantically wrong.

### 6. Container labels need room

`icon()` places the label *below* the icon, and draw.io does not grow a parent
container to fit a child's outside label. Size groups with the label in mind, or
the bottom-most label crosses the border. Measured: a 440px-tall group had to
become 470px for "OpenAI API" to fit.

### 7. `tile()` keeps its short text inside

`verticalLabelPosition` must stay `middle`. With `bottom`, the short text moves
outside the tile and collides with the separate label cell beneath it.

### 8. Cluster order follows declaration order

Declare `AZ A` before `AZ B` and A lands on top. Edge order does not affect it.

## One CLI call per build

draw.io is an Electron app and takes seconds to start. `render.mjs` writes every
substituted `.drawio` into one working directory and converts it with a single
`--export --recursive` invocation. Do not call the CLI per figure — 20 files would
pay the startup cost 20 times.

## After any diagram change

```bash
cd site
nvm use                 # Astro 7 hard-requires node >=22.23.4
npm run build           # diagrams -> astro build -> pagefind
```

Then **screenshot and look at it.** Several defects here were invisible in the
source and obvious on screen: labels crossing borders, lines routed through the
wrong subnet, doubled tile text, reversed A/B order.

```bash
npx astro preview --port 4322
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --disable-gpu --hide-scrollbars --window-size=1440,1300 \
  --screenshot=/tmp/shot.png http://localhost:4322/diagrams/<slug>/
```

Then read `/tmp/shot.png`.

Clearing caches matters when editing a plugin or the build config:

```bash
rm -rf dist .astro node_modules/.astro public/diagrams src/generated
```

## Requirements

- draw.io desktop: `brew install --cask drawio` (binary at
  `/Applications/draw.io.app/Contents/MacOS/draw.io`). `render.mjs` fails with an
  install hint if it is missing.
- CI: the workflow installs the same draw.io `.deb` and runs the build under
  `xvfb-run -a` — Electron needs a display, and the `.deb` must be installed
  *without* `--no-install-recommends` or its runtime libraries are missing. Verified
  on `ubuntu-latest`: 12/12 figures converted. That is why the generated SVGs stay
  gitignored.
