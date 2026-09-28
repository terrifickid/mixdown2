# mixdown2

A rubric architecture for visual, web, and guideline-based content. One
source — a website, a graphic, or a structured specification such as WCAG
2.2 — becomes **one self-contained JSON file**. That file drives three
operations:

- **Distill** — analyze a source, write its rubric file.
- **Apply** — move an existing artifact toward a rubric by a degree.
- **Verify** — re-score the edited artifact and check the change landed.

Everything gradable sits on a 0–10 sliding scale in half steps. The file is
the single source of truth: every claim carries its evidence inline, and no
step of reading it requires an external image, file, or dump.

## Layout

    ARCHITECTURE.md       the model: principles, items, sliders, layers, operations
    INSTRUCTIONS.md       operating procedure — Mode A/B distill, Mode C apply, Mode D verify
    rubric_schema.json    the JSON Schema every rubric file validates against
    example_entry.json    a complete, schema-valid example
    opencode/             skills for OpenCode
    tools/capture/        the capture tool (screens, computed styles, motion)
    research/             the paper corpus this architecture is built from

## Install

    npm install

One package. `puppeteer-core` is the only dependency, installed at the root.

## Capture a site

    npm run capture -- <url> <outdir> [name] [tag...]

Writes stills at 1440 / 834 / 390, `styles.json`, `motion.json` and
`text.txt` into `outdir`. Tag arguments rerun single widths, e.g.
`npm run capture -- <url> <outdir> name tablet834 mobile390`.

The tool reuses an existing Playwright Chromium via `puppeteer-core`; it does
not download a browser of its own.

## Write a rubric

Read `INSTRUCTIONS.md`. It describes the four modes and the laws that hold in
all of them. A rubric file is one JSON object validating against
`rubric_schema.json`; `example_entry.json` is a working sample.

Validate before delivering:

    python3 -c "import json, jsonschema; jsonschema.validate(json.load(open('ENTRY.json')), json.load(open('rubric_schema.json')))"

## Apply a rubric with OpenCode

`opencode/SKILL.md` teaches a coding agent to use a rubric file as a spec: to
build, restyle, or compare against it at whatever scope is asked — a whole
site, one aspect, one section, or a fraction. The rubric path is named in the
prompt; rubrics are pluggable.

## Grounding

The mechanisms come from the paper corpus in `research/` — checks rolling up
into scores, anchoring items to regions, canon-plus-instance structure, the
sensitivity tests, and the feedback-to-revision loop. `research/SYNTHESIS.md`
maps each mechanism to its source.
