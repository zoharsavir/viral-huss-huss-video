// Runs the Kokoro voice model off the main thread, so the page stays responsive while it talks.
import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let loading = null;

function load() {
  loading ??= KokoroTTS.from_pretrained(MODEL, {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (info) => {
      if (info.status === 'progress' && info.file?.endsWith('.onnx')) {
        self.postMessage({ type: 'progress', value: info.progress / 100 });
      }
    },
  }).catch((error) => { loading = null; throw error; });
  return loading;
}

self.onmessage = async ({ data: { id, text, voice } }) => {
  try {
    const tts = await load();
    const audio = await tts.generate(text, { voice, speed: 1.05 });
    const samples = new Float32Array(audio.audio);
    self.postMessage({ type: 'done', id, samples, rate: audio.sampling_rate }, [samples.buffer]);
  } catch (error) {
    self.postMessage({ type: 'error', id, message: String(error?.message ?? error) });
  }
};
