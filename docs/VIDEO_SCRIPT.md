# Across demo video

Target length: 2 minutes 50 seconds.

## 00:00–00:25 — The problem

An evaluation set can contain a translated or paraphrased version of a training example. Exact string matching may miss it, weakening the evidence behind a benchmark result.

## 00:25–00:45 — The product

Across is a local-first integrity checker for AI evaluation datasets. It compares two files, surfaces exact and meaning-level overlap candidates, highlights label disagreements, and creates an evidence receipt for human review.

## 00:45–01:55 — Live demonstration

1. Open Across in a mobile browser.
2. Load the included training and evaluation sample files.
3. Confirm the text and label fields.
4. Run the browser-local scan.
5. Open a cross-lingual candidate and compare the original records.
6. Review a label disagreement.
7. Export the JSON evidence receipt.

## 01:55–02:25 — Why it is different

Across is focused on cross-lingual and meaning-level overlap rather than exact strings alone. It keeps source records visible, processes dataset rows locally, and produces a portable evidence file. It is a review workflow, not a dashboard.

## 02:25–02:50 — Impact and limits

Across helps student researchers and AI builders inspect evaluation data before interpreting benchmark results. A similarity match is only a candidate, not proof of training exposure. The tool cannot inspect private model training data, and each result needs human review.

## Recording checklist

- Record the real application, not a mockup.
- Use the included demonstration files.
- Show the model-loading step honestly.
- Do not invent performance numbers, user counts, or research outcomes.
- Keep the text readable on a phone screen.
- Disclose significant AI assistance, model use, data sources, and open-source components in the submission.
