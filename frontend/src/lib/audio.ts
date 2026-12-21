"use client";

export interface AudioRecordingHandle {
  stop: () => Promise<Blob>;
  cancel: () => void;
  getLevels: () => number[];
  mimeType: string;
}

export function pickSupportedMimeType(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return "audio/webm";
  }
  const preferred = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of preferred) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "audio/webm";
}

/**
 * Starts a low-bitrate microphone recording suitable for Vercel's 4.5 MB request cap
 * (~0.5–1 MB for 3 minutes) along with a 24-bar AnalyserNode frequency meter.
 */
export async function startAudioRecording(bars = 24): Promise<AudioRecordingHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickSupportedMimeType();
  const chunks: BlobPart[] = [];

  const recorder = new MediaRecorder(stream, {
    mimeType,
    audioBitsPerSecond: 32_000,
  });

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64;
  source.connect(analyser);
  const freqData = new Uint8Array(analyser.frequencyBinCount);

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.start(250);

  const cleanup = () => {
    stream.getTracks().forEach((t) => t.stop());
    void audioCtx.close().catch(() => {});
  };

  return {
    mimeType,
    getLevels: () => {
      analyser.getByteFrequencyData(freqData);
      const out: number[] = [];
      const step = Math.max(1, Math.floor(freqData.length / bars));
      for (let i = 0; i < bars; i++) {
        const val = freqData[Math.min(i * step, freqData.length - 1)] || 0;
        out.push(Math.max(0.08, Math.min(1, val / 220)));
      }
      return out;
    },
    stop: () =>
      new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          cleanup();
          resolve(new Blob(chunks, { type: mimeType }));
        };
        if (recorder.state !== "inactive") {
          recorder.stop();
        } else {
          cleanup();
          resolve(new Blob(chunks, { type: mimeType }));
        }
      }),
    cancel: () => {
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      cleanup();
    },
  };
}
