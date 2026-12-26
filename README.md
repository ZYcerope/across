# Across

**Find meaning-level overlap between training and evaluation data.**

Across is a local-first integrity checker for AI evaluation datasets. It compares two supplied data splits, catches normalized exact duplicates, surfaces cross-lingual semantic-overlap candidates, highlights label disagreements, and exports an evidence receipt for human review.

Across is a focused review workflow, not an analytics dashboard.

## Hackathon track

**AI for People** (Health, Science & Accessibility).

Across supports more trustworthy scientific evaluation by helping student researchers, benchmark maintainers, and small AI teams inspect possible overlap between training and evaluation records before interpreting benchmark results.

## The workflow

1. Select a training file and an evaluation file.
2. Confirm the text and optional label columns.
3. Run a browser-local semantic scan.
4. Review original record pairs and label differences.
5. Export a JSON evidence receipt or CSV findings file.

## Why this matters

Evaluation data is useful only when it provides credible evidence about generalization. Exact string matching can miss translated equivalents and paraphrases. Research has shown that semantic duplicates and cross-lingual contamination can affect benchmark reliability, even when surface text differs.

Relevant research:

- [Data Contamination Can Cross Language Barriers](https://aclanthology.org/2024.emnlp-main.990/), EMNLP 2024. Studies cross-lingual contamination that can evade surface-overlap checks.
- [C²LEVA: Toward Comprehensive and Contamination-Free Language Model Evaluation](https://arxiv.org/abs/2412.04947), Findings of ACL 2025. Presents a bilingual benchmark and systematic contamination-prevention approach.
- [An Open-Source Data Contamination Report for Large Language Models](https://aclanthology.org/2024.findings-emnlp.30/), Findings of EMNLP 2024. Introduces an open-source contamination-analysis pipeline.
- [Soft Contamination Means Benchmarks Test Shallow Generalization](https://arxiv.org/abs/2602.12413), arXiv preprint, submitted February 2026 and revised November 2026. Examines semantic duplicates and their effects on measured benchmark performance.

## Current prototype

- CSV, JSON, JSONL, and NDJSON input.
- Up to 500 records in each split.
- Column mapping for text and optional labels.
- Unicode-aware exact matching.
- Cross-lingual sentence embeddings from `Xenova/paraphrase-multilingual-MiniLM-L12-v2`.
- Configurable semantic-similarity threshold.
- Label-conflict highlighting.
- JSON evidence receipt and CSV findings export.
- Browser-local dataset parsing and inference in a Web Worker.

The model maps sentences and paragraphs into 384-dimensional vectors and is listed as supporting 50 languages by its upstream model card. Similarity quality varies by language pair, domain, text length, and threshold. The first model load requires an internet connection; inference runs in the browser after the model is available.

## Important limits

A similarity candidate is not proof that a model was trained on an evaluation example. Across compares only the two files supplied by the user; it cannot inspect private training corpora or prove training-set membership. A high similarity score may reflect shared subject matter rather than contamination. Every candidate requires human review.

The current prototype is capped at 500 rows per split to bound work on mobile hardware. No accuracy, precision, recall, or speed claim should be made until it has been measured on a documented test set and the target device.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite and choose **Try sample data**.

## Verify

```bash
npm run check
npm test
npm run build
```

## Privacy

- Dataset files are parsed in the browser.
- Embeddings are generated in a browser worker.
- Dataset rows are not sent to an application server.
- The public model files are downloaded from Hugging Face on first use and may be cached by the browser.
- The app does not include analytics, accounts, a database, or an application API.

## Development

The interface is mobile-first and can be edited from a browser-based development environment. The project intentionally avoids a dashboard, account system, and cloud data pipeline.

## Project status

Early functional prototype for the 12 Days of AI hackathon. The project still requires repeatable model evaluation and a real-device performance test before any benchmark-quality or performance claims are made.

## AI use disclosure

AI tools were used for brainstorming, research assistance, code drafting, and documentation. The participant must review, understand, test, and disclose significant AI assistance in the Devpost submission. The included sample records are synthetic demonstration data.

## Attribution

- [Transformers.js](https://github.com/huggingface/transformers.js)
- [Papa Parse](https://github.com/mholt/PapaParse)
- [Multilingual MiniLM ONNX model](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2)

See `CITATION.cff` for citation metadata.
