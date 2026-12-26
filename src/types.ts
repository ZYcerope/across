export type DatasetRow = Record<string, string>;

export type OverlapKind = 'exact' | 'semantic';

export interface OverlapFinding {
  kind: OverlapKind;
  trainIndex: number;
  evalIndex: number;
  trainText: string;
  evalText: string;
  similarity: number;
  trainLabel: string | null;
  evalLabel: string | null;
  labelConflict: boolean;
}

export interface AuditSummary {
  generatedAt: string;
  model: string;
  threshold: number;
  trainRows: number;
  evalRows: number;
  exactOverlaps: number;
  semanticOverlaps: number;
  labelConflicts: number;
  findings: OverlapFinding[];
}

export interface WorkerProgress {
  type: 'progress';
  stage: string;
  completed: number;
  total: number;
}

export interface WorkerComplete {
  type: 'complete';
  buffer: ArrayBuffer;
  dimensions: number;
  count: number;
}

export interface WorkerFailure {
  type: 'error';
  message: string;
}

export type WorkerResponse = WorkerProgress | WorkerComplete | WorkerFailure;
