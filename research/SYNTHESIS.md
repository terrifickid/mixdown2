# Rubrics for AI generation — synthesis of the corpus

Compiled 2026-09-25. Companion to `00_INDEX.md` (full file list). Every claim below
traces to files inside this directory; file names are given inline.

## 1. What a rubric is in this field

- An explicit set of criteria that turns a holistic quality judgment into structured,
  individually assessable standards: each criterion is scored on its own, then the
  scores are aggregated (survey `survey-from-holistic-to-structured`; blog
  `blog-deep-dive-rubrics-daod`).
- Positioning against its neighbors: reward models (implicit, one opaque scalar),
  RLVR (needs a verifiable answer; breaks on open-ended tasks), and LLM-as-a-judge
  (the compute engine rubrics run on). Rubrics are the explicit, inspectable middle
  layer — usable as evaluation, as reward signal, and as generator guidance
  (`blog-deep-dive-rubrics-daod`; `_meta/survey_RUC_readme.md`).
- Recurring finding: models trained on rubric signals adapt to both rubric-based and
  multiple-choice evaluation, and rubric signals reduce judge-variance across model
  scales (`papers/2507.17746`).

## 2. How rubrics are built (construction families)

From simple to complex (`_meta/survey_RUC_readme.md` sections; `blog-deep-dive-rubrics-daod`):

1. **Direct generation** — an LLM writes criteria from the task alone. Fast; risks
   incomplete coverage, inconsistent granularity, no discrimination check.
2. **Contrastive generation** — criteria extracted from preference pairs. Discriminative
   by construction; overfits the pair; the most salient difference is often style, not quality.
3. **Iterative generation** — propose → evaluate on held-out pairs → revise. This is
   Auto-Rubric's loop (arXiv:2510.17314; also in `/home/tk/rubric/research`): ~70
   preference pairs beat fully-trained reward models.
4. **Online / self-evolving** — rubrics evolve with training rollouts (`papers/2608.29856`
   GenRubric, `papers/2609.00892` CARE, `papers/2609.24174` CREDO, `papers/2609.12459` EvoRS).

Orthogonal axes: human-expert authoring (HealthBench: 262 physicians; ResearchRubrics:
expert-written, no seeds; GDPval: task writers author rubrics), automated, and
human-in-the-loop. Named sub-methods in the RUC survey: structural decomposition,
de-duplication and compression, verification-driven refinement.

## 3. Rubrics as training signal

- **Rubric reward modeling**: over-optimization comes from misspecifying the high-reward
  tail — rubrics that distinguish "great and diverse" responses fix it (`papers/2509.21500`,
  Chasing the Tail). Generative rubric RMs: `papers/2608.26956` (RubricRM),
  `papers/2510.01146` (mR3).
- **RL post-training**: RaR — checklist-style rubric rewards on-policy; +31% relative on
  HealthBench, +7% on GPQA-Diamond over Likert-based LLM-judge baselines
  (`papers/2507.17746`). Rubric Anchors (`papers/2508.12790`). Dense 2026 follow-ons:
  `papers/2608.09123` (RISE-RL), `papers/2609.23457` (RLVR²), `papers/2609.04094` (DRACO).
- **Aggregation is a core design axis**: how criterion-level verdicts collapse into one
  scalar shapes what the policy learns; the corpus tests several strategies
  (`papers/2507.17746`; AI9 survey §Rubric Reward Modeling).

## 4. Rubrics for evaluation, judging, and benchmarks

- Benchmarks with expert rubrics as ground truth: HealthBench (5,000 conversations,
  physician rubrics — `papers/2505.08775`, `web/openai-healthbench-blog`), HealthBench-Psych
  (`papers/2608.25071`), MentalHealthBench (1,215 conversations / 5,262 criteria /
  80+ clinicians — `web/mentalhealthbench-paper`), ResearchRubrics (101 prompts,
  20–43 criteria each; leading deep-research agents < 68% compliance — `papers/2511.07685`),
  PaperBench (rubric trees for research replication — `papers/2504.01848`), GDPval
  (expert graders; automated grader ≈ 2/3 agreement — `papers/2510.04374`), RubricEval
  (rubric-level meta-eval; GPT-4o 55.97% on hard — `papers/2603.25133`), RubricBench
  (27% gap between model-generated and human rubrics — `papers/2603.01562`), LitBench
  (`papers/2507.00769`), WritingBench (`papers/2503.05244`), TICK (`papers/2410.03608`).
- Judge frameworks: CheckEval — decomposed binary questions beat Likert scales on
  reliability (`papers/2403.18771`); LLM-Rubric — multidimensional questions + per-judge
  calibration network (`papers/2501.00274`); Prometheus lineage (`papers/2310.08491`,
  `papers/2405.01535`); RocketEval (`papers/2503.05142`).
- Reliability and bias: position bias (`papers/2602.02219`), self-preference bias
  (`papers/2604.06996`), rubric artifacts in judges (`papers/2609.02942`), cheap-judge
  critique (`papers/2609.29769`), psychometric tooling (Autorubric: atomic criteria,
  ensembles, abstention, reliability metrics — `papers/2603.00077`).
- Security: adversarial answers exploit generated rubrics (`papers/2609.16816`,
  ImpossibleRubrics); rubrics as an attack surface — stealthy preference drift
  (`papers/2602.13576`); medical blind spots (`papers/2609.12718`).

## 5. Industry practice (web/)

- OpenAI: HealthBench, PaperBench, GDPval (expert comparison primary; experimental
  automated grader), MentalHealthBench (Sep 2026).
- Scale AI: RaR and Chasing the Tail (`web/scale-*`); ResearchRubrics.
- Google Cloud: adaptive rubrics — "dynamically generated for each prompt, like unit
  tests; pass/fail per prompt" (`web/gcloud-adaptive-rubrics-docs`).
- AWS: Nova rubric-based LLM judge — rubric design, judge training, calibration
  (`web/aws-nova-rubric-judge-part1/2`).
- Anthropic: rubric-based scoring in the agent-eval grader toolbox; "grade each
  dimension with an isolated LLM-as-a-judge"; calibrate judges against human experts
  (`web/anthropic-demystifying-evals`).
- Ecosystem: `web/autorubric-site`, `web/encord-rubric-evaluation`,
  `web/hebbia-hybrid-rubric-agents`, `web/agentnotebook-llm-as-a-judge` (swap-order
  checks, length probes, calibration discipline), `web/awesome-llm-evaluation`.

## 6. Design choices the corpus converges on

- Atomic, self-contained criteria; one check per criterion; explicit anchors per level.
- Per-criterion verdicts (binary or graded) + a declared aggregation method; Likert
  drift and halo effects are the failure to design against (`papers/2403.18771`,
  `papers/2603.00077`).
- Calibrate against human labels; ensemble judges; allow abstention; report
  disagreement, not just the score.
- Rubric *quality* is the bottleneck, not judge reasoning power: model-generated
  rubrics lag human rubrics by ~26–27 points and don't close with scale
  (`papers/2603.01562`); human-expert rubrics remain the standard for high-stakes
  benchmarks.
- Guard the adversarial case: generated rubrics can be gamed by answers optimized
  against them (`papers/2609.16816`, `papers/2602.13576`).

## 7. Open problems named by the surveys

RUC: reward hacking, evaluation bias, personalization, rubric safety. AI9Stars:
rubric generation quality, execution fidelity, theoretical limits, weaponization, and
when to look beyond rubrics. Both surveys and the H2-2026 arXiv wave agree the open
frontier is auto-generated rubric reliability, not rubric adoption.

## 8. Adjacent material on this machine

- Education-rubric theory (UCD, Berkeley, Oppida) and the Auto-Rubric source text:
  `/home/tk/rubric/research/` (also copied into `/home/tk/mixdown/generator/research/`).
- Auto-Rubric (arXiv:2510.17314) is the direct ancestor of the mixdown rubric pipeline.
