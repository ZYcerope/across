import { env, pipeline } from '@huggingface/transformers';
import { MODEL_ID } from './audit';

type FeatureExtractionOutput = { data: ArrayLike<number> };
type FeatureExtractor = (texts: string[], options: { pooling: 'mean'; normalize: true }) => Promise<FeatureExtractionOutput>;

let extractor: FeatureExtractor | null = null;
const workerScope = self as unknown as DedicatedWorkerGlobalScope;

async function getExtractor() {
  if (!extractor) {
    env.useBrowserCache = true;
    env.allowLocalModels = false;
    extractor = await pipeline('feature-extraction', MODEL_ID, { dtype: 'q8' }) as unknown as FeatureExtractor;
  }
  return extractor;
}

workerScope.addEventListener('message', async (event: MessageEvent<{ texts: string[] }>) => {
  try {
    const texts = event.data.texts;
    const engine = await getExtractor();
    const batchSize = 16;
    const dimensions = 384;
    const matrix = new Float32Array(texts.length * dimensions);

    for (let start = 0; start < texts.length; start += batchSize) {
      const batch = texts.slice(start, start + batchSize);
      const output = await engine(batch, { pooling: 'mean', normalize: true });
      matrix.set(output.data, start * dimensions);
      workerScope.postMessage({
        type: 'progress',
        stage: 'Embedding samples',
        completed: Math.min(start + batch.length, texts.length),
        total: texts.length
      });
    }

    workerScope.postMessage({
      type: 'complete',
      buffer: matrix.buffer,
      dimensions,
      count: texts.length
    }, [matrix.buffer]);
  } catch (error) {
    workerScope.postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : 'The embedding model could not be loaded.'
    });
  }
});
