import { describe, expect, it } from 'vitest';
import { cosineSimilarity, findExactOverlaps, normalizeText } from '../src/audit';

 describe('normalizeText', () => {
  it('normalizes case, unicode compatibility, and whitespace', () => {
    expect(normalizeText('  Ａ  QUICK\nTest  ')).toBe('a quick test');
  });
});

describe('cosineSimilarity', () => {
  it('returns one for identical normalized vectors', () => {
    expect(cosineSimilarity(new Float32Array([1, 0]), new Float32Array([1, 0]))).toBe(1);
  });

  it('returns zero for a zero vector', () => {
    expect(cosineSimilarity(new Float32Array([0, 0]), new Float32Array([1, 0]))).toBe(0);
  });
});

describe('findExactOverlaps', () => {
  it('finds exact cross-split matches and label conflicts', () => {
    const train = [{ text: 'What is AI?', label: 'A' }];
    const evaluation = [{ text: ' what is ai? ', label: 'B' }];
    const findings = findExactOverlaps(train, evaluation, 'text', 'text', 'label', 'label');
    expect(findings).toHaveLength(1);
    expect(findings[0].labelConflict).toBe(true);
    expect(findings[0].similarity).toBe(1);
  });
});
