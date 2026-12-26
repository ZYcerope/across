import Papa from 'papaparse';
import type { DatasetRow } from './types';

export async function parseDataset(file: File): Promise<DatasetRow[]> {
  const content = await file.text();
  const extension = file.name.toLowerCase().split('.').pop();
  let rows: unknown[];

  if (extension === 'jsonl' || extension === 'ndjson') {
    rows = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        try {
          return JSON.parse(line);
        } catch {
          throw new Error(`Invalid JSON on line ${index + 1}.`);
        }
      });
  } else if (extension === 'json') {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      throw new Error('JSON input must contain an array of objects.');
    }
    rows = parsed;
  } else {
    const parsed = Papa.parse<Record<string, unknown>>(content, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim()
    });
    if (parsed.errors.length > 0) {
      throw new Error(parsed.errors[0].message);
    }
    rows = parsed.data;
  }

  if (rows.length === 0) {
    throw new Error('The selected file contains no records.');
  }

  const normalized = rows.map((row, index) => {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(`Record ${index + 1} is not an object.`);
    }
    return Object.fromEntries(
      Object.entries(row).map(([key, value]) => [key, value === null || value === undefined ? '' : String(value)])
    );
  });

  const headers = Object.keys(normalized[0] ?? {});
  if (headers.length === 0) {
    throw new Error('The file has no usable columns.');
  }

  return normalized;
}

export function suggestTextColumn(rows: DatasetRow[]): string {
  const keys = Object.keys(rows[0] ?? {});
  const preferred = ['text', 'prompt', 'question', 'input', 'content', 'query', 'instruction', 'problem'];
  const preferredMatch = preferred.find((candidate) => keys.some((key) => key.toLowerCase() === candidate));
  if (preferredMatch) {
    return keys.find((key) => key.toLowerCase() === preferredMatch) ?? keys[0];
  }

  return keys
    .map((key) => ({
      key,
      average: rows.reduce((sum, row) => sum + (row[key]?.length ?? 0), 0) / rows.length
    }))
    .sort((left, right) => right.average - left.average)[0]?.key ?? keys[0];
}

export function suggestLabelColumn(rows: DatasetRow[]): string {
  const keys = Object.keys(rows[0] ?? {});
  const preferred = ['label', 'target', 'class', 'answer', 'category'];
  return keys.find((key) => preferred.includes(key.toLowerCase())) ?? '';
}
