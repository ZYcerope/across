# Evaluation plan

## Objective

Measure whether Across can surface planted exact and cross-lingual semantic-overlap candidates between training and evaluation splits without presenting similarity as proof of contamination.

## Test design

1. Build a labelled test set containing exact duplicates, translated equivalents, paraphrases, topical-but-not-equivalent controls, unrelated controls, and label disagreements.
2. Keep the ground-truth pair manifest separate from the input files.
3. Run scans at thresholds 0.78, 0.84, 0.90, and 0.94.
4. Compare flagged pairs against the ground-truth manifest.
5. Calculate precision, recall, and F1 for candidate-pair retrieval.
6. Record model identifier, browser, device, model download time, scan time, and dataset size.
7. Repeat after a page refresh to test cached model behavior.
8. Review false positives and false negatives by pair type and language pair.

## Required evidence

- A reproducible input dataset and separate ground-truth manifest.
- A machine-readable evaluation result.
- Precision, recall, and F1 computed from measured runs.
- A false-positive and false-negative review.
- A limitations section describing threshold sensitivity and model behavior.

## Acceptance criteria

- Exact duplicates are detected after case, whitespace, and Unicode normalization.
- Planted semantic pairs are surfaced at a documented threshold.
- Topical controls are not described as confirmed contamination.
- The application remains responsive during inference on the target phone.
- Dataset rows are not sent to an application server.
- The exported receipt contains input counts, model identifier, threshold, candidate pairs, similarity values, and label-conflict status.

No metric should be published until it has been measured from a repeatable run.
