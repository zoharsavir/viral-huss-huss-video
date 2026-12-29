// Renders every frame and packs it with the soundtrack into an MP4, without uploading anything.
import {
  Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Quality,
  getFirstEncodableVideoCodec, canEncodeAudio,
} from 'mediabunny';

export async function exportVideo({ canvas, drawFrame, duration, fps = 30, audio, onProgress = () => {} }) {
  const videoCodec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], {
    width: canvas.width,
    height: canvas.height,
  });
  if (!videoCodec) throw new Error('This browser cannot save video. Use a recent Chrome or Edge.');
  if (!(await canEncodeAudio('aac'))) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
    registerAacEncoder();
  }

  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: videoCodec, quality: new Quality('high') });
  const sound = new AudioBufferSource({ codec: 'aac', quality: new Quality('high') });
  output.addVideoTrack(video, { frameRate: fps });
  output.addAudioTrack(sound);
  await output.start();

  const soundDone = sound.add(audio).then(() => sound.close());
  const frames = Math.ceil(duration * fps);
  for (let i = 0; i < frames; i++) {
    drawFrame(i / fps);
    await video.add(i / fps, 1 / fps);
    if (i % 10 === 0) onProgress(i / frames);
  }
  video.close();
  await soundDone;
  await output.finalize();
  onProgress(1);
  return new Blob([output.target.buffer], { type: 'video/mp4' });
}
