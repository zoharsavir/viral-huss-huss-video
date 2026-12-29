// Lets the user pick the part of their own recording that holds the "huss".
// The file is only read in the browser: nothing is uploaded or added to the project.
export function createTrimmer({ input, box, canvas, button, onStatus }) {
  const g = canvas.getContext('2d');
  let sound = null;        // { samples, rate }
  let from = 0, to = 1;    // the chosen part, as fractions of the recording
  let anchor = null;

  function draw() {
    const { width, height } = canvas;
    const { samples } = sound;
    const step = samples.length / width;
    let top = 0.001;
    for (let i = 0; i < samples.length; i++) top = Math.max(top, Math.abs(samples[i]));
    g.clearRect(0, 0, width, height);
    for (let x = 0; x < width; x++) {
      let loud = 0;
      for (let i = Math.floor(x * step); i < (x + 1) * step; i++) loud = Math.max(loud, Math.abs(samples[i] || 0));
      const tall = Math.max(1, (loud / top) * height);
      g.fillStyle = x >= from * width && x <= to * width ? '#ffe033' : '#565a75';
      g.fillRect(x, (height - tall) / 2, 1, tall);
    }
  }

  const selection = () => sound && {
    samples: sound.samples.slice(Math.floor(from * sound.samples.length), Math.ceil(to * sound.samples.length)),
    rate: sound.rate,
  };

  const describe = () => {
    const seconds = ((to - from) * sound.samples.length) / sound.rate;
    onStatus(`Using ${seconds.toFixed(2)} seconds of your recording for the "huss".`);
  };

  input.addEventListener('change', async () => {
    sound = null;
    box.hidden = true;
    const file = input.files[0];
    if (!file) return;
    const context = new AudioContext();
    try {
      const audio = await context.decodeAudioData(await file.arrayBuffer());
      sound = { samples: audio.getChannelData(0).slice(), rate: audio.sampleRate };
      from = 0;
      to = 1;
      box.hidden = false;
      draw();
      describe();
    } catch {
      input.value = '';
      onStatus('That file has no sound this browser can read.');
    } finally {
      context.close();
    }
  });

  const at = (event) => {
    const { left, width } = canvas.getBoundingClientRect();
    return Math.min(1, Math.max(0, (event.clientX - left) / width));
  };
  const drag = (event) => {
    if (anchor === null) return;
    const now = at(event);
    from = Math.min(anchor, now);
    to = Math.max(anchor, now);
    draw();
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (input.disabled) return;
    anchor = at(event);
    canvas.setPointerCapture(event.pointerId);
    drag(event);
  });
  canvas.addEventListener('pointermove', drag);
  canvas.addEventListener('pointerup', (event) => {
    if (anchor === null) return;
    drag(event);
    anchor = null;
    // A plain click, without dragging, goes back to the whole recording.
    if (to - from < 0.01) { from = 0; to = 1; draw(); }
    describe();
  });

  button.addEventListener('click', () => {
    if (!sound) return;
    const part = selection();
    const context = new AudioContext();
    const buffer = context.createBuffer(1, Math.max(1, part.samples.length), part.rate);
    buffer.getChannelData(0).set(part.samples);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => context.close();
    source.start();
  });

  return { selection };
}
