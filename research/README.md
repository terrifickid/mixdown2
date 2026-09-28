# Mixdown2 — Research Sources

The source corpus the mixdown2 architecture is built from, mirrored here so
the project travels as one unit. Original at `~/rubrik/research`; this is a
snapshot taken 2026-09-25. The format never depends on this folder at
runtime — it is provenance, not a dependency.

## Structure

- `papers/` — 204 full-text arXiv papers (17.7 MB) retrieved 2026-09.
  Filenames keep the arXiv id: `<id>_<slug>.txt`.
- `web/` — 21 industry sources: lab and vendor writeups, blog deep-dives,
  survey pages.
- `v1-sources/` — the four education-rubric sources carried from mixdown
  v1, still valid for the human-side rules: the Auto-Rubric paper, UC
  Berkeley's GSI guide, University College Dublin's rubric guide, and the
  Oppida blog. (Raw html/pdf versions remain in `~/rubric/research/`.)
- `_meta/` — how the corpus was assembled: fetch scripts, arXiv id lists,
  download log, curated survey lists (RUC, AI9Stars), paper metadata.
- `00_INDEX.md` — corpus index. `SYNTHESIS.md` — what the corpus says.

## Where each mixdown2 mechanism comes from

- checks → computed scores: `papers/2512.12220` — TechImage-Bench
  (criteria decomposed into binary checks, penalty aggregation).
- part anchors + localized repair: `papers/2608.27906` — RCCA
  (rubric items tied to code regions).
- canon ⊕ instance structure: `papers/2608.24174` — ADAPTRUBRIC (R = Rc ⊕ Rf).
- sensitivity / invariance test design: `papers/2506.16507` — Crome
  (causal vs neutral augmentations).
- output-blind authoring, rubric reused across candidates: `papers/2608.05485`
  — VideoArgus.
- feedback → revision loop: `papers/2605.29857` — Feedback-to-Rubrics.
- two cold passes, descriptor rules, sort-based calibration, criterion
  quality checklist: `v1-sources/` (Auto-Rubric; Berkeley; UCD; Oppida).
- degree application, the two slider families, the wanted/verify tables:
  mixdown2's own construction — see `../ARCHITECTURE.md` §8 for the honest
  limit on what the literature does and does not support.
