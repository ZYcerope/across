import './style.css';
import { buildSemanticOverlaps, createSummary, findExactOverlaps, MAX_ROWS_PER_SPLIT } from './audit';
import { parseDataset, suggestLabelColumn, suggestTextColumn } from './parser';
import type { AuditSummary, DatasetRow, WorkerResponse } from './types';

const app = (() => {
  const element = document.querySelector<HTMLElement>('#app');
  if (!element) throw new Error('Application root is missing.');
  return element;
})();

let trainRows: DatasetRow[] = [];
let evalRows: DatasetRow[] = [];
let trainFileName = '';
let evalFileName = '';
let worker: Worker | null = null;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character] ?? character);
}

function selectMarkup(id: string, label: string, rows: DatasetRow[], selected: string, optional = false): string {
  const keys = Object.keys(rows[0] ?? {});
  const options = keys.map((key) => `<option value="${escapeHtml(key)}" ${key === selected ? 'selected' : ''}>${escapeHtml(key)}</option>`).join('');
  return `<label class="field"><span>${label}</span><select id="${id}">${optional ? '<option value="">No label field</option>' : ''}${options}</select></label>`;
}

function renderHome(): void {
  app.innerHTML = `
    <main class="shell">
      <header class="topbar"><a class="brand" href="#top" aria-label="Across home"><span class="brand-mark">A</span><span>ACROSS</span></a><span class="top-note">LOCAL-FIRST · AI DATA INTEGRITY</span></header>
      <section class="intro" id="top">
        <p class="eyebrow">BENCHMARK INTEGRITY CHECK</p>
        <h1>Is your test set<br><em>really unseen?</em></h1>
        <p class="lead">Find exact copies and meaning-level overlaps between training and evaluation data before they distort your AI results.</p>
      </section>
      <section class="workbench" aria-label="Dataset upload">
        <div class="step-heading"><span class="step-number">01</span><div><h2>Bring two datasets</h2><p>Use CSV, JSON, or JSONL. Your records stay in this browser.</p></div></div>
        <div class="file-grid">
          <label class="file-card" for="train-file"><span class="file-icon">↑</span><span class="file-title">Training data</span><span class="file-hint" id="train-name">Choose a file</span><input id="train-file" type="file" accept=".csv,.json,.jsonl,.ndjson,text/csv,application/json" /></label>
          <label class="file-card" for="eval-file"><span class="file-icon">↓</span><span class="file-title">Evaluation data</span><span class="file-hint" id="eval-name">Choose a file</span><input id="eval-file" type="file" accept=".csv,.json,.jsonl,.ndjson,text/csv,application/json" /></label>
        </div>
        <div class="actions"><button class="button button-secondary" id="sample-button" type="button">Try sample data</button><button class="button button-primary" id="continue-button" type="button" disabled>Continue <span>→</span></button></div>
        <p class="privacy"><span class="privacy-dot"></span>Files are processed locally. Only the public embedding model is downloaded; dataset rows are not sent to a server.</p>
      </section>
      <footer class="footer"><span>Built for people who build and evaluate AI.</span><span>NO ACCOUNT · NO UPLOAD · NO DASHBOARD</span></footer>
    </main>`;

  const trainInput = document.querySelector<HTMLInputElement>('#train-file');
  const evalInput = document.querySelector<HTMLInputElement>('#eval-file');
  const continueButton = document.querySelector<HTMLButtonElement>('#continue-button');

  const refresh = () => {
    const trainFile = trainInput?.files?.[0];
    const evalFile = evalInput?.files?.[0];
    document.querySelector('#train-name')!.textContent = trainFile?.name ?? 'Choose a file';
    document.querySelector('#eval-name')!.textContent = evalFile?.name ?? 'Choose a file';
    continueButton!.disabled = !(trainFile && evalFile);
  };

  trainInput?.addEventListener('change', refresh);
  evalInput?.addEventListener('change', refresh);
  document.querySelector('#sample-button')?.addEventListener('click', loadSample);
  continueButton?.addEventListener('click', async () => {
    const trainFile = trainInput?.files?.[0];
    const evalFile = evalInput?.files?.[0];
    if (!trainFile || !evalFile) return;
    try {
      trainRows = await parseDataset(trainFile);
      evalRows = await parseDataset(evalFile);
      trainFileName = trainFile.name;
      evalFileName = evalFile.name;
      renderMapping();
    } catch (error) {
      showError(error instanceof Error ? error.message : 'The selected files could not be read.');
    }
  });
}

async function loadSample(): Promise<void> {
  try {
    const [trainResponse, evalResponse] = await Promise.all([
      fetch(`${import.meta.env.BASE_URL}sample-train.jsonl`),
      fetch(`${import.meta.env.BASE_URL}sample-eval.jsonl`)
    ]);
    if (!trainResponse.ok || !evalResponse.ok) throw new Error('Sample files are not available.');
    const trainText = await trainResponse.text();
    const evalText = await evalResponse.text();
    trainRows = parseJsonLines(trainText);
    evalRows = parseJsonLines(evalText);
    trainFileName = 'sample-train.jsonl';
    evalFileName = 'sample-eval.jsonl';
    renderMapping();
  } catch (error) {
    showError(error instanceof Error ? error.message : 'Sample data could not be loaded.');
  }
}

function parseJsonLines(content: string): DatasetRow[] {
  return content.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line) as DatasetRow);
}

function renderMapping(): void {
  const trainText = suggestTextColumn(trainRows);
  const evalText = suggestTextColumn(evalRows);
  const trainLabel = suggestLabelColumn(trainRows);
  const evalLabel = suggestLabelColumn(evalRows);

  app.innerHTML = `
    <main class="shell">
      <header class="topbar"><a class="brand" href="#top"><span class="brand-mark">A</span><span>ACROSS</span></a><button class="text-button" id="back-button" type="button">← Start over</button></header>
      <section class="intro compact"><p class="eyebrow">STEP 02 · COLUMN MAPPING</p><h1>Tell Across what<br><em>to compare.</em></h1><p class="lead">We guessed the text fields. Check the mapping before the scan begins.</p></section>
      <section class="workbench">
        <div class="dataset-pair"><div><span class="small-label">TRAINING</span><strong>${escapeHtml(trainFileName)}</strong><span>${trainRows.length.toLocaleString()} records</span></div><div><span class="small-label">EVALUATION</span><strong>${escapeHtml(evalFileName)}</strong><span>${evalRows.length.toLocaleString()} records</span></div></div>
        <div class="mapping-grid">${selectMarkup('train-text', 'Training text column', trainRows, trainText)}${selectMarkup('eval-text', 'Evaluation text column', evalRows, evalText)}${selectMarkup('train-label', 'Training label (optional)', trainRows, trainLabel, true)}${selectMarkup('eval-label', 'Evaluation label (optional)', evalRows, evalLabel, true)}</div>
        <div class="threshold-row"><label for="threshold">Semantic similarity threshold</label><output id="threshold-value">84%</output><input id="threshold" type="range" min="70" max="98" step="1" value="84" /></div>
        <div class="actions"><button class="button button-secondary" id="mapping-back" type="button">Back</button><button class="button button-primary" id="scan-button" type="button">Run integrity scan <span>→</span></button></div>
        <p class="privacy"><span class="privacy-dot"></span>For mobile performance, Across currently accepts up to ${MAX_ROWS_PER_SPLIT} records per split.</p>
      </section>
      <footer class="footer"><span>One focused workflow. Evidence, not noise.</span><span>NO DASHBOARD</span></footer>
    </main>`;

  document.querySelector('#back-button')?.addEventListener('click', renderHome);
  document.querySelector('#mapping-back')?.addEventListener('click', renderHome);
  const slider = document.querySelector<HTMLInputElement>('#threshold');
  slider?.addEventListener('input', () => {
    document.querySelector('output#threshold-value')!.textContent = `${slider.value}%`;
  });
  document.querySelector('#scan-button')?.addEventListener('click', () => {
    const trainTextKey = (document.querySelector('#train-text') as HTMLSelectElement).value;
    const evalTextKey = (document.querySelector('#eval-text') as HTMLSelectElement).value;
    const trainLabelKey = (document.querySelector('#train-label') as HTMLSelectElement).value;
    const evalLabelKey = (document.querySelector('#eval-label') as HTMLSelectElement).value;
    const threshold = Number(slider?.value ?? 84) / 100;
    runScan(trainTextKey, evalTextKey, trainLabelKey, evalLabelKey, threshold);
  });
}

function renderProgress(stage: string, percent: number): void {
  app.innerHTML = `
    <main class="shell progress-shell">
      <header class="topbar"><span class="brand"><span class="brand-mark">A</span><span>ACROSS</span></span><span class="top-note">LOCAL AI SCAN</span></header>
      <section class="progress-panel"><div class="pulse-mark"><span></span><span></span><span></span></div><p class="eyebrow">ACROSS IS WORKING</p><h1>Looking for<br><em>hidden overlap.</em></h1><p class="lead" id="progress-stage">${escapeHtml(stage)}</p><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><p class="progress-detail" id="progress-detail">${percent}% complete</p><p class="privacy"><span class="privacy-dot"></span>Your data has not left this device.</p></section>
    </main>`;
}

function runModel(texts: string[], onProgress: (stage: string, percent: number) => void): Promise<{ vectors: Float32Array; dimensions: number }> {
  return new Promise((resolve, reject) => {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.type === 'progress') {
        onProgress(message.stage, Math.round((message.completed / Math.max(message.total, 1)) * 100));
      } else if (message.type === 'complete') {
        resolve({ vectors: new Float32Array(message.buffer), dimensions: message.dimensions });
        worker?.terminate();
        worker = null;
      } else if (message.type === 'error') {
        reject(new Error(message.message));
        worker?.terminate();
        worker = null;
      }
    });
    worker.addEventListener('error', (event) => {
      reject(new Error(event.message || 'The AI worker failed.'));
      worker?.terminate();
      worker = null;
    });
    worker.postMessage({ texts });
  });
}

async function runScan(
  trainTextKey: string,
  evalTextKey: string,
  trainLabelKey: string,
  evalLabelKey: string,
  threshold: number
): Promise<void> {
  if (trainRows.length > MAX_ROWS_PER_SPLIT || evalRows.length > MAX_ROWS_PER_SPLIT) {
    showError(`For this mobile-first version, each dataset must contain ${MAX_ROWS_PER_SPLIT} records or fewer.`);
    return;
  }

  const exact = findExactOverlaps(trainRows, evalRows, trainTextKey, evalTextKey, trainLabelKey, evalLabelKey);
  const exactPairs = new Set(exact.map((finding) => `${finding.trainIndex}:${finding.evalIndex}`));
  const allTexts = [
    ...trainRows.map((row) => row[trainTextKey] ?? ''),
    ...evalRows.map((row) => row[evalTextKey] ?? '')
  ];

  renderProgress('Preparing dataset records', 2);

  try {
    const embeddingResult = await runModel(allTexts, (stage, percent) => {
      const progress = Math.max(8, Math.min(92, 8 + Math.round(percent * 0.82)));
      const stageElement = document.querySelector('#progress-stage');
      const fillElement = document.querySelector<HTMLElement>('.progress-fill');
      const detailElement = document.querySelector('#progress-detail');
      if (stageElement) stageElement.textContent = stage;
      if (fillElement) fillElement.style.width = `${progress}%`;
      if (detailElement) detailElement.textContent = `${progress}% complete`;
    });

    const semantic = buildSemanticOverlaps(
      trainRows,
      evalRows,
      trainTextKey,
      evalTextKey,
      trainLabelKey,
      evalLabelKey,
      embeddingResult.vectors,
      embeddingResult.dimensions,
      threshold,
      exactPairs
    );
    const summary = createSummary(trainRows, evalRows, threshold, exact, semantic);
    renderResults(summary);
  } catch (error) {
    showError(`The local embedding model could not run. ${error instanceof Error ? error.message : ''} Check your connection and retry. Your dataset files were not uploaded.`);
  }
}

function renderResults(summary: AuditSummary): void {
  const total = summary.exactOverlaps + summary.semanticOverlaps;
  const riskLabel = total === 0 ? 'No candidates found' : total > 5 ? 'Review required' : 'Potential overlap found';
  const findingsMarkup = summary.findings.slice(0, 12).map((finding, index) => `
    <article class="finding-card">
      <div class="finding-top"><span class="finding-index">${String(index + 1).padStart(2, '0')}</span><span class="finding-type ${finding.kind}">${finding.kind === 'exact' ? 'EXACT MATCH' : 'SEMANTIC CANDIDATE'}</span><span class="finding-score">${Math.round(finding.similarity * 100)}%</span></div>
      <div class="comparison"><div><span class="small-label">TRAIN · ROW ${finding.trainIndex + 1}</span><p>${escapeHtml(finding.trainText)}</p>${finding.trainLabel ? `<small>Label: ${escapeHtml(finding.trainLabel)}</small>` : ''}</div><div><span class="small-label">EVALUATION · ROW ${finding.evalIndex + 1}</span><p>${escapeHtml(finding.evalText)}</p>${finding.evalLabel ? `<small>Label: ${escapeHtml(finding.evalLabel)}</small>` : ''}</div></div>
      ${finding.labelConflict ? '<p class="conflict-note">The labels differ. Review this pair before using the evaluation set.</p>' : ''}
      <p class="review-note">Candidate overlap only. Human review is required.</p>
    </article>`).join('');

  app.innerHTML = `
    <main class="shell results-shell">
      <header class="topbar"><a class="brand" href="#top"><span class="brand-mark">A</span><span>ACROSS</span></a><button class="text-button" id="new-audit" type="button">New audit ↗</button></header>
      <section class="results-intro"><p class="eyebrow">INTEGRITY RECEIPT</p><h1>${total === 0 ? 'No overlap<br><em>candidates found.</em>' : 'Your evaluation set<br><em>needs a closer look.</em>'}</h1><p class="lead">${riskLabel}. Across compared ${summary.trainRows.toLocaleString()} training records with ${summary.evalRows.toLocaleString()} evaluation records.</p></section>
      <section class="count-list"><div><strong>${summary.exactOverlaps}</strong><span>Exact overlaps</span></div><div><strong>${summary.semanticOverlaps}</strong><span>Semantic candidates</span></div><div><strong>${summary.labelConflicts}</strong><span>Label conflicts</span></div></section>
      <section class="findings-section"><div class="section-title"><div><p class="eyebrow">EVIDENCE</p><h2>${summary.findings.length ? 'Pairs to review' : 'No candidate pairs'}</h2></div><span class="small-label">TOP ${Math.min(12, summary.findings.length)}</span></div>
      ${findingsMarkup || '<div class="empty-state"><span class="empty-symbol">✓</span><h3>Nothing crossed the selected threshold.</h3><p>This does not prove that the dataset is contamination-free. Try a lower threshold or a different sample.</p></div>'}
      ${summary.findings.length > 12 ? `<p class="more-note">Showing the 12 highest-scoring pairs. The downloadable receipt contains all ${summary.findings.length} findings.</p>` : ''}
      </section>
      <section class="receipt-actions"><button class="button button-primary" id="download-report" type="button">Download evidence receipt <span>↓</span></button><button class="button button-secondary" id="download-findings" type="button">Download findings CSV</button><button class="button button-quiet" id="new-audit-secondary" type="button">Run another audit</button></section>
      <p class="disclaimer">Similarity is not proof of training-data exposure. This scan cannot inspect a model's private training corpus. It identifies overlap candidates between the two files you provide.</p>
      <footer class="footer"><span>Model: ${escapeHtml(summary.model)}</span><span>RUN LOCALLY IN YOUR BROWSER</span></footer>
    </main>`;

  document.querySelector('#new-audit')?.addEventListener('click', renderHome);
  document.querySelector('#new-audit-secondary')?.addEventListener('click', renderHome);
  document.querySelector('#download-report')?.addEventListener('click', () => downloadFile('across-evidence-receipt.json', JSON.stringify(summary, null, 2), 'application/json'));
  document.querySelector('#download-findings')?.addEventListener('click', () => downloadFile('across-findings.csv', findingsToCsv(summary), 'text/csv'));
}

function findingsToCsv(summary: AuditSummary): string {
  const fields = ['kind', 'trainIndex', 'evalIndex', 'similarity', 'trainLabel', 'evalLabel', 'labelConflict', 'trainText', 'evalText'];
  const quote = (value: unknown) => {
    const raw = String(value ?? '');
    const safe = /^[\s]*[=+@\-]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [fields.join(','), ...summary.findings.map((finding) => fields.map((field) => quote(finding[field as keyof typeof finding])).join(','))].join('\n');
}

function downloadFile(fileName: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function showError(message: string): void {
  const existing = document.querySelector('.error-banner');
  existing?.remove();
  const banner = document.createElement('div');
  banner.className = 'error-banner';
  banner.setAttribute('role', 'alert');
  banner.textContent = message;
  app.prepend(banner);
}

renderHome();
