/**
 * Synthesizes a pleasant, gentle 3-note chime (C5 -> E5 -> G5) as a 16-bit PCM WAV byte buffer.
 * Playing through an HTMLAudioElement allows real setSinkId() output routing when supported.
 */
export function generateChimeWavBytes(sampleRate = 44100): Uint8Array {
  const durationSeconds = 1.65;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * 2; // 16-bit mono
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // RIFF header
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, 1, true); // NumChannels = 1
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  // Pleasant soft harmonic triad: C5 (523.25 Hz), E5 (659.25 Hz), G5 (783.99 Hz)
  const notes = [
    { freq: 523.25, start: 0.02, length: 0.75, gain: 0.24 },
    { freq: 659.25, start: 0.22, length: 0.85, gain: 0.22 },
    { freq: 783.99, start: 0.44, length: 1.15, gain: 0.2 },
  ];

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    let sample = 0;

    for (const note of notes) {
      const localT = t - note.start;
      if (localT >= 0 && localT <= note.length) {
        // Smooth exponential attack & gentle release envelope (no clicks)
        const attack = Math.min(1, localT / 0.035);
        const decay = Math.exp(-3.4 * localT);
        const tailFade = localT > note.length - 0.1 ? (note.length - localT) / 0.1 : 1;
        const env = attack * decay * Math.max(0, tailFade);

        // Fundamental + gentle 2nd harmonic warmth
        const fundamental = Math.sin(2 * Math.PI * note.freq * localT);
        const overtone = 0.18 * Math.sin(2 * Math.PI * (note.freq * 2) * localT);
        sample += note.gain * env * (fundamental + overtone);
      }
    }

    // Master fade-in and fade-out safety
    const masterIn = Math.min(1, t / 0.02);
    const masterOut = Math.min(1, Math.max(0, (durationSeconds - t) / 0.08));
    const clamped = Math.max(-0.92, Math.min(0.92, sample * masterIn * masterOut));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return new Uint8Array(buffer);
}

export function createChimeWavBlob(): Blob {
  const bytes = generateChimeWavBytes();
  const arrayBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(arrayBuffer).set(bytes);
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}
