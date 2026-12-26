import type { AuditSummary, DatasetRow, OverlapFinding } from './types';

export const MODEL_ID = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';
export const MAX_ROWS_PER_SPLIT = 500;

export function normalizeText(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase().replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
}

export function cosineSimilarity(left: ArrayLike<number>, right: ArrayLike<number>): number {
  if (left.length !== right.length || left.length === 0) {
    return 0;
  }

  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;

  for (let index = 0; index < left.length; index += 1) {
    const a = left[index] ?? 0;
    const b = right[index] ?? 0;
    dot += a * b;
    leftNorm += a * a;
    rightNorm += b * b;
  }

  if (leftNorm === 0 || rightNorm === 0) {
    return 0;
  }

  return dot / Math.sqrt(leftNorm * rightNorm);
}

function labelValue(row: DatasetRow, key: string): string | null {
  if (!key) {
    return null;
  }
  const value = row[key]?.trim();
  return value ? value : null;
}

export function findExactOverlaps(
  trainRows: DatasetRow[],
  evalRows: DatasetRow[],
  trainTextKey: string,
  evalTextKey: string,
  trainLabelKey: string,
  evalLabelKey: string
): OverlapFinding[] {
  const trainIndex = new Map<string, number[]>();

  trainRows.forEach((row, index) => {
    const normalized = normalizeText(row[trainTextKey] ?? '');
    if (!normalized) {
      return;
    }
    const positions = trainIndex.get(normalized) ?? [];
    positions.push(index);
    trainIndex.set(normalized, positions);
  });

  const findings: OverlapFinding[] = [];

  evalRows.forEach((row, evalIndex) => {
    const normalized = normalizeText(row[evalTextKey] ?? '');
    const matches = trainIndex.get(normalized) ?? [];
    for (const trainIndexValue of matches) {
      const trainLabel = labelValue(trainRows[trainIndexValue], trainLabelKey);
      const evalLabel = labelValue(row, evalLabelKey);
      findings.push({
        kind: 'exact',
        trainIndex: trainIndexValue,
        evalIndex,
        trainText: trainRows[trainIndexValue][trainTextKey] ?? '',
        evalText: row[evalTextKey] ?? '',
        similarity: 1,
        trainLabel,
        evalLabel,
        labelConflict: Boolean(trainLabel && evalLabel && trainLabel !== evalLabel)
      });
    }
  });

  return findings;
}

export function buildSemanticOverlaps(
  trainRows: DatasetRow[],
  evalRows: DatasetRow[],
  trainTextKey: string,
  evalTextKey: string,
  trainLabelKey: string,
  evalLabelKey: string,
  vectors: Float32Array,
  dimensions: number,
  threshold: number,
  exactPairs: Set<string>
): OverlapFinding[] {
  const findings: OverlapFinding[] = [];

  for (let evalIndex = 0; evalIndex < evalRows.length; evalIndex += 1) {
    const evalStart = (trainRows.length + evalIndex) * dimensions;
    const evalVector = vectors.subarray(evalStart, evalStart + dimensions);
    const evalText = evalRows[evalIndex][evalTextKey] ?? '';

    if (!normalizeText(evalText)) {
      continue;
    }

    for (let trainIndex = 0; trainIndex < trainRows.length; trainIndex += 1) {
      const pairKey = `${trainIndex}:${evalIndex}`;
      if (exactPairs.has(pairKey)) {
        continue;
      }

      const trainStart = trainIndex * dimensions;
      const trainVector = vectors.subarray(trainStart, trainStart + dimensions);
      const similarity = cosineSimilarity(trainVector, evalVector);

      if (similarity < threshold) {
        continue;
      }

      const trainLabel = labelValue(trainRows[trainIndex], trainLabelKey);
      const evalLabel = labelValue(evalRows[evalIndex], evalLabelKey);

      findings.push({
        kind: 'semantic',
        trainIndex,
        evalIndex,
        trainText: trainRows[trainIndex][trainTextKey] ?? '',
        evalText,
        similarity,
        trainLabel,
        evalLabel,
        labelConflict: Boolean(trainLabel && evalLabel && trainLabel !== evalLabel)
      });
    }
  }

  return findings.sort((left, right) => right.similarity - left.similarity);
}

export function createSummary(
  trainRows: DatasetRow[],
  evalRows: DatasetRow[],
  threshold: number,
  exact: OverlapFinding[],
  semantic: OverlapFinding[]
): AuditSummary {
  const findings = [...exact, ...semantic].sort((left, right) => right.similarity - left.similarity);
  return {
    generatedAt: new Date().toISOString(),
    model: MODEL_ID,
    threshold,
    trainRows: trainRows.length,
    evalRows: evalRows.length,
    exactOverlaps: exact.length,
    semanticOverlaps: semantic.length,
    labelConflicts: findings.filter((finding) => finding.labelConflict).length,
    findings
  };
}
