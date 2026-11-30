import { pipeline, env } from '@huggingface/transformers';

env.allowLocalModels = false;
env.allowRemoteModels = true;
env.localModelPath = '/models/';

let extractor = null;

self.addEventListener('message', async (event) => {
  const { type, text } = event.data;

  if (type === 'INIT') {
    try {
      // Must match the Xenova/all-MiniLM-L6-v2 embedding space used in api/jobsData.js
      extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
        dtype: 'q8',
      });
      self.postMessage({ status: 'READY' });
    } catch (error) {
      self.postMessage({ status: 'INIT_ERROR', error: error?.message || 'Model unavailable offline' });
    }
  }

  if (type === 'EMBED') {
    try {
      if (!extractor) {
        self.postMessage({ status: 'FALLBACK_EMBED', text });
        return;
      }
      const output = await extractor(text, { pooling: 'mean', normalize: true });
      self.postMessage({ status: 'SUCCESS', text, embedding: Array.from(output.data) });
    } catch (error) {
      self.postMessage({ status: 'ERROR', error: error?.message || 'Embedding failed' });
    }
  }
});
