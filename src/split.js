// Cuts one recording of the whole script into one piece per line, at the longest pauses.
export function splitAtPauses(samples, rate, count) {
  const hop = Math.round(rate * 0.02);
  const loud = [];
  for (let i = 0; i < samples.length; i += hop) {
    const end = Math.min(i + hop, samples.length);
    let sum = 0;
    for (let j = i; j < end; j++) sum += samples[j] * samples[j];
    loud.push(Math.sqrt(sum / (end - i)));
  }
  const threshold = loud.reduce((a, b) => Math.max(a, b), 0) * 0.06;
  const first = loud.findIndex((v) => v > threshold);
  const last = loud.findLastIndex((v) => v > threshold);
  if (first < 0) return null;

  const pauses = [];
  let quietFrom = -1;
  for (let i = first; i <= last; i++) {
    if (loud[i] <= threshold) {
      if (quietFrom < 0) quietFrom = i;
    } else if (quietFrom >= 0) {
      if (i - quietFrom >= 6) pauses.push({ from: quietFrom, to: i });   // 0.12s or longer
      quietFrom = -1;
    }
  }
  if (pauses.length < count - 1) return null;

  const cuts = pauses
    .sort((a, b) => (b.to - b.from) - (a.to - a.from))
    .slice(0, count - 1)
    .sort((a, b) => a.from - b.from);
  const edges = [first, ...cuts.flatMap((c) => [c.from, c.to]), last + 1];
  return Array.from({ length: count }, (_, i) => samples.slice(edges[2 * i] * hop, edges[2 * i + 1] * hop));
}
