# Mixdown2 — Architecture Specification

Status: v2.0 — 2026-09-25
Supersedes the mixdown v1 draft (`~/mixdown/SPEC.md`). Grounded in the paper
corpus mirrored at `research/` (204 papers; original `~/rubrik/research`) and
`~/mixdown/RESEARCH-NOTES.md`.

Implementation files (this folder):
- `rubric_schema.json` — the JSON Schema every entry validates against.
- `INSTRUCTIONS.md` — operating procedure for any AI (distill, apply, verify).
- `example_entry.json` — a complete, schema-valid example entry.
- `research/` — the source corpus this architecture is built from
  (see `research/README.md`).

---

## 1. What this is

Mixdown2 is a rubric architecture for visual, web, and guideline-based content.
One source — a website, a graphic, or a structured specification such as
WCAG 2.2 — is distilled into **one self-contained JSON file**. That file drives
three operations:

- **Distill** — analyze a source; write its rubric file.
- **Apply** — take an existing artifact and move it toward a rubric by a
  degree, 0–10, continuously.
- **Verify** — re-score the edited artifact and check the achieved change
  against the wanted change.

The architecture's promises: everything gradable is on a sliding scale;
application is a degree, not a boolean; verification is a table; the file is
the single source of truth.

---

## 2. Principles

1. **One file per source.** Self-contained. No references to external files,
   images, or dumps; every claim carries its evidence inline.
2. **Everything gradable on a sliding scale.** 0–10, half steps. The only
   binary elements in the system are rules (pass/fail gates) and checks
   (yes/no units that compose into scores).
3. **Degrees, not booleans.** Application moves items by degree; nothing is
   simply on or off.
4. **Counts are open-ended.** Moves: as many as the design actually has — no
   floor, no cap, no truncation. Checks: 2–5 per item, kept small. Scales:
   the closed canon of 25 plus typed `x_` extensions.
5. **Evidence required.** No evidence, no score. Every reading cites a
   concrete observation or a quoted clause.
6. **Fractions of a point are attention, not precision.** Values round to
   0.5; the working tolerance is ±1.
7. **Frozen during runs.** Rubric edits happen in new versions, never
   silently mid-run.
8. **Honesty about gaps.** Limitations are mandatory; a null with a reason
   beats an invented value.

---

## 3. Items and sliders

An **item** is anything gradable. Four kinds:

- **scale** — a direction slider: the design's position between two poles.
- **part** — an element or signature move, graded by fidelity.
- **value** — a concrete setting (font size, padding, hex), graded by
  proximity to target.
- **requirement** — a clause from a guideline source, graded against a
  pinned pass line.

Every item carries: id, kind, description, target/reading, evidence, and
**grade semantics** — what 0 and 10 mean for this item, in words.

### Two slider families, one field (0–10, half steps)

- **Direction sliders** (scales): 0 = fully the first pole, 10 = fully the
  second, fixed direction by canon. The reading is a position, not a quality
  judgment.
- **Fidelity sliders** (parts, values, requirements): 0 = absent / wrong /
  failing; 10 = exactly as specified / passing with margin. Default fidelity
  ladder for items that resist checks: 2 trace, 5 loose approximation,
  8 close with small deviations, 10 exact.
- **Requirement pass line**: a fixed anchor, default **5**. Below 5 =
  failing (the number says how badly); at or above 5 = passing (the number
  says how much margin). Overridable per file.

### Scores are computed where possible

An item with checks scores `10 × (passed check weights ÷ total weights)`,
rounded to 0.5. A failed **critical** check flags the item regardless of the
number. Judges answer yes/no questions; arithmetic answers the score. This is
the anti-drift device.

---

## 4. Layers of the file

### 4.0 Top-level shape

`format`, `version`, `rubric_id`, `class`, `intended_use`, `source`,
`element_inventory`, `parts`, `aspects` (each containing `scales`, `values`,
`rules`, `directives`), optional `requirements`, `limitations`.

### 4.1 Foundations

- `format`: `"mixdown2"`.
- `intended_use`: `generate | evaluate | both`.
- `source`: what was captured or ingested, when, how, and the honest gaps.
- `element_inventory`: every element the entry speaks for, mapped to the
  aspects that cover it.
- `limitations`: never silent.

### 4.2 Parts — the identity

Two kinds: **moves** and **components**.

- A **move** is a distinctive gesture the design repeats. Entry test:
  distinctive, identity-carrying, and fails the removal test — delete it and
  the design stops looking like itself. The count is open-ended; the test
  excludes padding, not a number.
- A **component** is a buildable element: button system, card style, nav
  pattern.

Each part carries: name, kind, description, **anchor** (where it lives:
selector / DOM region for websites; region coordinates for graphics; clause
reference for guidelines), **recipe** (how to build it), checks where
checkable, and evidence. Anchors are what repairs later target.

### 4.3 Values — the settings

Per-aspect slots:

- layout: spacing unit, container widths, section padding, key measurements.
- structure: the section archetype list, in order.
- type: families with fallbacks, size scale, weights, leading, case rules.
- color: palette with roles and usage rules.
- motion: durations, easings, trigger list.
- imagery: aspect conventions, overlay parameters, radii.
- copy: phrasing patterns, punctuation policy, length rules.

Value classes: **number** (with unit and optional tolerance), **enumerated**
(a set), **identity** (font family, exact accent hex — these cannot average;
they resolve at apply time or take an explicit override). Grading is
proximity: 10 = on target.

### 4.4 Scales — the canon

The closed list of 25, grouped by the seven aspects. Fixed direction: first
pole = 0, second pole = 10. Read each scale off the artifact with the listed
measurements; when a measurement is a judgment call, compare against the
poles and cite the observation.

**layout**
- `density` — airy ↔ packed — blocks per viewport, chars per 100k px²,
  sections per page; body measure and leading.
- `grid_discipline` — free-form ↔ strict grid — share of edges snapping to
  one shared column/rail set; collage or overlap count.
- `symmetry` — asymmetric ↔ centered — center-axis share; mirrored vs
  offset composition.

**structure**
- `hierarchy_depth` — flat ↔ deep — distinct prominence tiers between
  heading and body.
- `rhythm` — uniform ↔ syncopated — repeated section templates vs
  variation: unique section archetypes ÷ total sections.
- `component_voice` — borderless ↔ framed — share of components boxed
  (borders, cards, containers) vs open layout.

**type**
- `scale_contrast` — even ↔ dramatic — display ÷ body size ratio.
- `weight_voice` — light ↔ heavy — dominant weights; stroke contrast.
- `family_register` — editorial/classical ↔ utilitarian/modern — serif and
  old-style vs geometric and neo-grotesque; mono reads utilitarian.
- `tracking_case` — sentence-case ↔ all-caps/wide — case usage;
  letter-spacing.

**color**
- `base_polarity` — light canvas ↔ dark canvas — canvas luminance and text
  polarity.
- `temperature` — cool ↔ warm — cast of the neutrals; accent hues.
- `chroma` — muted ↔ vivid — saturation spread; accent intensity.
- `palette_width` — singular/duo ↔ many hues — distinct hue families in
  real use.
- `contrast` — soft ↔ hard — text/canvas ratios; visibility of dividers.
- `surface_finish` — flat ↔ decorated — gradients, glows, grain, overlays.

**motion**
- `energy` — still ↔ kinetic — transitions and animations per screen;
  entrance and scroll effects; amplitude.
- `temperament` — functional ↔ expressive — easing families; durations.

**imagery**
- `role` — text-led ↔ image-led — area share of imagery.
- `medium` — photographic ↔ graphic — photos vs illustration, vector, 3D.
- `treatment` — natural ↔ stylized — grading, duotone, overlays, grain.
- `framing` — sharp ↔ rounded — container radii, masks, shapes.

**copy**
- `register` — casual ↔ formal — contractions, slang, jargon.
- `voice` — plain ↔ playful — wordplay, asides, emoji.
- `density` — terse ↔ explanatory — characters per block; labels vs
  paragraphs.

**Extensions**: an entry may add `x_<name>` scales when the canon misses
something real. Extensions apply only with entries that carry the same id;
they never block.

**Null policy**: a scale that genuinely does not apply is `null` with an
`na_reason`. Null scales are excluded from arithmetic and reported.

### 4.5 Checks

2–5 per fidelity item; each is a concrete yes/no observation drawn from the
capture ("headline line 2 is stroke text, not fill"). A check may be marked
`critical` (hard requirement). Direction scales' measurement hints are
checks in disguise and are named as such when countable.

### 4.6 Rules and directives

- **Rules**: always/never gates — the non-negotiables that make a design
  recognizably itself. In application, rules ride the same degree as
  everything else: at a full degree they all hold; partial runs report which
  ones hold so far.
- **Directives**: imperative build lines, per aspect.

---

## 5. Operations

### 5.1 Distill (source → file)

**Mode A — visual artifact.**
1. Capture: screens at desktop 1440, tablet 834, mobile 390 (full page and
   above the fold), key control states; computed styles for body, headings,
   buttons, links, cards; graphic: native resolution plus crops. Record the
   date. Note gaps.
2. Inventory elements; find the signature moves (entry test; open-ended
   count — no cap, no padding); write each part with anchor and recipe.
3. Extract values per slot.
4. Score all 25 canon scales: measurement or judgment + evidence +
   confidence. Two independent passes; a scale disagreeing by ≥2.0 re-opens
   its evidence.
5. Write checks on fidelity items (2–5 each, critical flags where earned).
6. Write rules and directives from what the capture shows.
7. Validate (see below).
8. Freeze: schema-valid, self-contained, limitations written; human sign-off
   for production use.

**Mode B — guideline source (text or structured, e.g. WCAG 2.2 JSON).**
1. Parse the source into clauses (success criteria, rules, principles).
2. Classify each clause: must/must-not → rule; numeric requirement →
   value/threshold; gradable quality → scale-attached item; testable
   statement → check.
3. Build requirement items: clause reference, statement, requirement kind,
   pass line (default 5), checks, evidence citing the clause (id + quote).
   A/AA/AAA-style levels become a level tag chosen at ingest.
4. Validate (below).
5. Freeze.

**Validation tests (both modes).**
- Sensitivity: change one property of a sample artifact — only its item's
  reading should move.
- Invariance: rewrite the sample's copy text — nothing should move.
- Discrimination: score a deliberately different artifact — at least a third
  of scales should move by ≥2.0.
- Self-consistency: re-score the source with the entry's own evidence —
  values land within ±1.0.

### 5.2 Apply (file + artifact + degree → edited artifact)

- Two dials: a global degree `d` (0–10) for the whole application, plus
  per-item nudges — both continuous, both non-binary.
- Per item: `wanted = before + (d ÷ 10) × (target − before)`.
- Parts: introduced or strengthened to the chosen degree — a scalloped edge
  at degree 4 is a subtle scallop; at degree 10 it is the source's.
- Values: numbers move (weighted toward target, unit-rounded); enumerations
  resolve to one member; identity values resolve to the source's or take an
  explicit override.
- Rules ride the degree.
- Multiple rubrics on one artifact: **sequential application** — apply one,
  then the next. There is no parent-averaging blend in this architecture; it
  is retired.
- Output: the **wanted table** (item, before, target, wanted), which the
  artifact edit then targets.

### 5.3 Verify (mandatory after apply)

1. Capture the edited artifact the same way the source was captured; values
   read directly from measurements.
2. **Blind re-score**: the same scoring procedure as Distill — and the
   scorer does not know what was intended. If the scorer knows the intent,
   it grades the intent instead of the artifact.
3. **Delta table**: item | before | wanted | after | miss. Hit = within the
   pass band (±1.0, or a value's stated tolerance).
4. **Collateral check**: re-score the touched aspect plus its neighbors — a
   fix in one place sometimes drags a neighboring scale; catch it now.
5. Iterate: undershoot → raise the degree or nudge the item; overshoot →
   pull back. Stop when inside the band — or when the caller decides the
   current reading is where they actually want to stop. A plateau means a
   rubric revision (new version), not more rounds.

---

## 6. Bias controls and guardrails

- Two independent scoring passes; the second made cold (no access to the
  first).
- Anchors in text, not numbered menus; shuffle option order; require the
  anchor text to be matched, not the position.
- Reconciliation pass uses a different model family (self-preference bias is
  documented for rubric judging).
- Periodic human calibration on a fixed scale set; when human labels and
  scores disagree, the rubric is the suspect.
- No evidence, no score — this is also the reward-hacking defense: an
  artifact that satisfies numbers without the substance fails its checks.
- Rubric frozen during runs; improvements land in a new version.
- Repairs are scoped and prioritized with a history — avoid regression
  whack-a-mole ("visual repair coupling").

---

## 7. Relationship to mixdown v1

**Carried over:** single-file self-containment and the lint that enforces
it; the entry concept; element inventory; the 25-scale canon; the null
policy; the apply loop; repair discipline; bias controls.

**Changed:** the 4→1 grade layer was already replaced by sliders; the
parent-blending arithmetic is replaced by degree application plus sequential
apply; the 3–7 moves cap is retired (open-ended); checks were added so
scores are computed rather than felt; part anchors were added; the guideline
ingest mode was added; verification is formalized as the before/wanted/after
table.

---

## 8. Grounding (why these mechanisms)

- Checks rolling up into scores: TechImage-Bench — arXiv 2512.12220.
- Anchoring rubric items to code regions; localized repair: RCCA — arXiv
  2608.27906.
- Canon ⊕ instance structure: ADAPTRUBRIC — arXiv 2608.24174 (R = Rc ⊕ Rf).
- Sensitivity / invariance test design: Crome — arXiv 2506.16507.
- Output-blind authoring; one rubric reused across candidates: VideoArgus —
  arXiv 2608.05485.
- Feedback → revision loop: Feedback-to-Rubrics — arXiv 2605.29857.
- Two cold passes, descriptor-writing rules, sort-based calibration: the v1
  corpus (Auto-Rubric; UCD; Berkeley; Oppida).
- **Honest limit:** degree-application itself is this project's construction.
  The papers validate the parts; nobody has published a degree-based design
  rubric system.

---

## 9. Committed defaults (overridable per file)

- Range 0–10, half steps; round all values to 0.5.
- Pass band ±1.0; requirement pass line at 5.
- Checks: 2–5 per fidelity item; an item needing more should be split.
- Multiple rubrics: sequential application.
- Number tolerances: ±10% where the source does not fix one.
- One file per source; limitations mandatory.

---

## 10. Glossary

- **item** — anything gradable: scale, part, value, or requirement.
- **part** — element or signature move; graded by fidelity.
- **move** — distinctive recurring gesture; identity-carrying (removal
  test). Open-ended in count.
- **anchor** — where a part lives in the artifact; repair targets it.
- **check** — a binary observation composing a fidelity score.
- **degree** — the 0–10 application dial, global or per item.
- **wanted table** — item, before, target, wanted — the apply brief.
- **blind re-score** — scoring the edited artifact without knowing intent.
- **pass band** — ±1.0 tolerance for a hit.
- **pass line** — the anchor on guide-line items where failing becomes
  passing (default 5).
- **canon** — the closed list of 25 scales; extensions are `x_`-typed.
- **identity value** — a value that cannot average (a font, an exact hex);
  resolves or takes an override.
