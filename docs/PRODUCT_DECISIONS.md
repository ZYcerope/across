# Product decisions

## Target user

A student researcher, benchmark maintainer, or small AI team checking whether evaluation data contains exact duplicates, translated equivalents, or meaning-level paraphrases of training records.

## Core promise

Inspect possible cross-lingual train-evaluation overlap in a browser while keeping dataset rows on the user's device.

## Hackathon alignment

The selected track is **AI for People**. Its scope is Health, Science & Accessibility. The product addresses the reliability of scientific and AI evaluation workflows by making potential dataset overlap easier to inspect and document.

## Deliberate exclusions

- No analytics dashboard.
- No accounts or team workspace.
- No cloud database.
- No automatic deletion or rewriting of source records.
- No claim that a similarity match proves model-training exposure.
- No production-scale guarantee in the first prototype.

## Why browser-local inference

It keeps the project usable from a phone and avoids sending a research dataset to an application server. The public model files still need to be downloaded from their host on first use.

## Current constraints

The first prototype limits each split to 500 rows. This bounds all-pairs comparison for mobile hardware. Similarity thresholds must be calibrated on a controlled, cross-lingual test set before any accuracy claim is made. Model download time and scan speed must be measured on the target Android device.
