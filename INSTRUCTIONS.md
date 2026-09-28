# Mixdown2 — Instructions for any AI

You are working with the mixdown2 rubric format. One source — a website, a
graphic, or a guideline document such as WCAG 2.2 — becomes **one
self-contained JSON file** that validates against `rubric_schema.json`
(same folder; `example_entry.json` is a complete validated sample).

Four jobs. Every one of them is described below:

- **Mode A — Distill:** analyze a visual artifact; write its rubric file.
- **Mode B — Distill:** ingest a guideline source; write its rubric file.
- **Mode C — Apply:** move an existing artifact toward a rubric by a degree.
- **Mode D — Verify:** re-score the edited artifact and check the change
  landed.

Read `ARCHITECTURE.md` for the full model. The laws you must never break:

1. The file is self-contained. Every claim carries its evidence inline. No
   step of reading the file may require an external image, file, or dump.
   (Naming the source URL in `source` is fine — depending on it is not.)
2. Everything gradable is 0–10 in half steps. Only rules are pass/fail
   gates; checks are the yes/no units that compose scores.
3. Evidence required: no evidence, no score, no value.
4. Round to 0.5. Fractions of a point are attention, not precision.
5. Counts are open-ended. Moves: as many as the design has — no cap, no
   padding. Checks: 2–5 per item; more than 5 means split the item.
6. Frozen during runs. Corrections happen as a new version, never as a
   silent mid-run edit.

---

## Mode A — Distill a visual artifact

### A1. Capture

- Website: screenshots at desktop 1440, tablet 834, mobile 390 — full page
  and above the fold — plus hover/focus states of key controls.
- Graphic: native resolution plus zoomed crops.
- Computed styles for body, headings, buttons, links, cards: palette with
  roles, font stacks and sizes, spacing, radii, shadows, transition
  durations and easings.
- Record the date. Write what you could not capture into `source.gaps` and
  `limitations`. Never silently omit.
- If you cannot browse and only have images: work from the images, lower
  your confidence where measurement was impossible, and say so in `gaps`.

### A2. Elements and parts

- `element_inventory`: every element the entry speaks for — hero, nav,
  buttons, cards, footer, forms, … — each mapped to the aspects that cover
  it.
- `parts`: components and **moves**. A move is a distinctive gesture the
  design repeats, tested by: distinctive, identity-carrying, and the
  removal test — delete it and the design stops looking like itself.
  Examples: "the second headline line is outlined instead of filled";
  "cards have scalloped edges"; "an asterisk motif recurs as bullet,
  divider, and loading spinner."
- The count of moves is open-ended — capture them all. The entry test
  excludes padding; a number never truncates.
- Each part: name, kind (move|component), description, `entry_test` (for
  moves), `anchor` (selector / DOM region for sites; region coordinates
  for graphics), `recipe` (how to build it), checks where checkable.

### A3. Values

Write each concrete setting into its aspect's `values`:

- layout: spacing unit, container widths, section padding, key px values.
- structure: the section archetype list, in order.
- type: families with fallbacks, size scale, weights, leading, case rules.
- color: palette with roles (canvas, ink, accent, muted), hexes, usage
  rules.
- motion: durations, easings, the trigger list.
- imagery: aspect conventions, overlay parameters, asset style, radii.
- copy: CTA phrasing patterns, punctuation policy, length rules.

Value classes: `number` (add `unit`, optional `tolerance_pct`), `enum`
(a set), `identity` (font family, exact accent hex — these cannot average;
they resolve at apply time). Every value cites at least one piece of
evidence.

### A4. Scales

Score all 25 canon scales, grouped by aspect (fixed direction: first pole =
0, second = 10):

- layout: density (airy↔packed), grid_discipline (free-form↔strict grid),
  symmetry (asymmetric↔centered).
- structure: hierarchy_depth (flat↔deep), rhythm (uniform↔syncopated),
  component_voice (borderless↔framed).
- type: scale_contrast (even↔dramatic), weight_voice (light↔heavy),
  family_register (editorial↔utilitarian), tracking_case
  (sentence-case↔all-caps/wide).
- color: base_polarity (light canvas↔dark canvas), temperature (cool↔warm),
  chroma (muted↔vivid), palette_width (singular/duo↔many hues), contrast
  (soft↔hard), surface_finish (flat↔decorated).
- motion: energy (still↔kinetic), temperament (functional↔expressive).
- imagery: role (text-led↔image-led), medium (photographic↔graphic),
  treatment (natural↔stylized), framing (sharp↔rounded).
- copy: register (casual↔formal), voice (plain↔playful), density
  (terse↔explanatory).

Procedure per scale: take the measurement (the hints are in
`ARCHITECTURE.md` §4.4) or a comparison against the poles; place a value
0–10 in half steps; cite the evidence; set confidence (high/medium/low —
low requires a note). Then do a **second pass cold** — without looking at
the first — and reconcile. Any scale where the passes disagree by ≥2.0
re-opens its evidence; if it stays unclear, set confidence low and explain.

A scale that genuinely does not apply: `value: null` with `na_reason`. A
design may add `x_<name>` scales when the canon misses something real.

### A5. Checks

For every fidelity item where checking is possible (parts, values, and
countable scales), write 2–5 checks. A check is a concrete yes/no
observation drawn from the capture — "second hero line is stroke, not
fill"; "accent appears only on interactive elements". Mark `critical: true`
for hard requirements. Prefer checks over pure judgment: where checks
exist, the score becomes arithmetic — `10 × passed weights ÷ total
weights`, rounded to 0.5 — and judges only answer yes/no. If an item needs
more than 5 checks, split the item.

### A6. Rules and directives

- `rules`: always/never — the non-negotiables that make the design itself.
- `directives`: imperative build lines, per aspect ("set body background to
  the canvas token; the accent appears only on interactive elements").

### A7. Validate

- **Sensitivity:** change one property of a sample (e.g. one control's
  weight) — only its item's reading moves.
- **Invariance:** rewrite the sample's copy text — nothing moves.
- **Discrimination:** score a deliberately different design — at least a
  third of scales move by ≥2.0. If everything scores the same, the entry is
  not measuring anything.
- **Self-consistency:** re-score the source using the entry's own evidence;
  readings land within ±1.0.

### A8. Freeze

- Schema-valid (command at the bottom).
- Self-contained — no external references anywhere.
- All 25 canon scales carry a value or null + reason; evidence on every
  non-null reading.
- Anchors on every part; checks small and concrete; rules phrased
  always/never; directives imperative.
- Limitations written honestly.
- Production use requires human sign-off on the frozen file.

---

## Mode B — Distill a guideline source (text or JSON, e.g. WCAG 2.2)

1. **Parse** the source into its clauses (success criteria, rules,
   principles, sections).
2. **Classify** each clause:
   - must / must-not → contributes a `rule` (always/never).
   - numeric requirement → a `value` (threshold), e.g. contrast 4.5:1.
   - gradable quality ("error messages should be helpful") → a scale-style
     item, attached to a canon aspect where one fits.
   - testable statement → one or more `checks`.
3. **Build `requirements`** — one item per clause: `clause` reference,
   `statement`, `requirement_kind` (must | must_not | threshold | quality),
   the numeric `value` where one exists, `pass_line` (default 5), `checks`,
   and evidence citing the clause (id + quote). Tag `level` when the source
   has tiers (e.g. AA) so a caller can filter.
4. **Pass line**: below 5 = failing and the number says how badly; 5 and
   above = passing and the number says how much margin. A site at 7:1
   contrast reads higher than one scraping by at 4.6:1.
5. **Validate**: a known-failing exemplar must land below the pass line; a
   known-passing exemplar at or above it; re-score for stability.
6. **Freeze** as in Mode A. Parts and visual layers may be empty for pure
   guideline sources — that is expected, not a defect.

---

## Mode C — Apply a rubric to an existing artifact

Inputs: the rubric file, the artifact, a global degree `d` (0–10), and any
per-item nudges.

1. Capture/measure the artifact's current state — the same methods as A1.
2. Compute the **wanted table** — every item:

   `wanted = before + (d ÷ 10) × (target − before)`

   - Parts: introduced or strengthened to the degree — a scalloped edge at
     degree 4 is a subtle scallop; at 10 it is the source's.
   - Values: numbers move toward target (unit-rounded); enumerations resolve
     to one member; identity values resolve to the source's, or take an
     explicit override (you cannot have 40% of a font).
   - Rules ride the degree: at full degree all hold; partial runs report
     which hold so far.
3. Edit the artifact toward the wanted table (code for websites, image for
   graphics). Keep a repair history; scope each edit to the item's anchor
   region so other regions do not regress.
4. Multiple rubrics on one artifact: apply one, then the next —
   **sequential application**. There is no parent-averaging blend, and you
   must not invent one.

## Mode D — Verify (mandatory after every apply)

1. Capture the edited artifact the same way the source was captured.
2. **Blind re-score**: run the same scoring procedure as A4/A5 — and do not
   tell the scorer what the intent was. A scorer that knows the intent
   grades the intent, not the artifact.
3. **Delta table**: item | before | wanted | after | miss. Hit = within
   ±1.0 (or the value's stated tolerance).
4. **Collateral check**: re-score the touched aspect plus its neighbors — a
   fix in one place sometimes drags a neighbor.
5. Iterate: undershoot → raise the degree or nudge the item; overshoot →
   pull back. Stop when inside the band — or when the caller decides this
   reading is where they want to stop. If scores plateau while a human
   still sees a gap, stop iterating and cut a new rubric version instead.

---

## Bias controls (every scoring pass)

- Two independent passes; the second cold.
- Anchors in text, not numbered menus; shuffle option order; match anchor
  text, not position.
- Reconciliation pass: use a different model family.
- Human calibration on a fixed scale set periodically; when labels and
  scores disagree, suspect the rubric.
- No evidence, no score.

---

## Prompt templates

Distill (visual):

> Analyze [source + captures + computed styles] per mixdown2, Mode A. Write
> one self-contained JSON validating against rubric_schema.json: element
> inventory; all signature moves (open-ended count, entry test, anchors,
> recipes); values per slot; all 25 canon scales scored with evidence and
> confidence (two cold passes); checks 2–5 per fidelity item. Then run the
> four validation tests and report results. Write honest limitations.

Distill (guideline):

> Ingest [WCAG 2.2 JSON / document] per mixdown2, Mode B. Split into
> clauses; classify each (rule / value / scale item / check); build
> requirement items with pass line 5 and clause-citing evidence; tag
> levels [AA]. Validate against a known-failing and a known-passing
> example. Output one JSON validating against rubric_schema.json.

Apply + verify:

> Rubric: [file]. Artifact: [captures]. Apply at degree [d]; nudges:
> [none]. Compute the wanted table, edit the artifact, then verify with a
> blind re-score and report the delta table (item | before | wanted |
> after | miss) plus collateral rows.

---

## Pitfalls

- Do not cap the number of moves — and do not pad it either. The entry
  test is the only filter.
- Do not write a score without evidence. Do not invent a value for a gap —
  null with a reason.
- Do not let the verifier know what the apply was trying to do.
- Do not edit a rubric during a run; cut a new version.
- Do not average two rubrics. Combining means sequential application.
- Do not exceed 5 checks on an item — split the item instead.
- Round to 0.5; half of a point is attention, not precision.

## Validation commands

Schema check:

    python3 -c "import json, jsonschema; jsonschema.validate(json.load(open('ENTRY.json')), json.load(open('rubric_schema.json')))"

Self-containment check (nothing may depend on an external file):

    grep -nE '\.(png|jpg|jpeg|webp|gif|svg|html?)\b' ENTRY.json
    grep -n 'renders/' ENTRY.json
    (both must come back empty; naming a source URL in `source` is fine)

File naming: `<source>_<thing>_v<N>.json` — e.g. `aurora-tea_site_v1.json`.
