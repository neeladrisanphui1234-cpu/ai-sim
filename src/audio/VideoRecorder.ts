export type RecordModeTarget = 'era' | 'script';

export interface ShotEventLogEntry {
  shotIndex: number;
  tStart: number;
  tEnd: number;
  era: string;
  mode: string;
  focus: string;
  cam: string;
  headline: string;
  sfxCue: string;
}

export interface EventLogSessionPayload {
  episodeTitle: string;
  recordedAt: string;
  source: 'script' | 'record_script' | 'record_era';
  videoFile?: string;
  mimeType?: string;
  durationSec: number;
  voiceoverFile?: string | null;
  shots: ShotEventLogEntry[];
}

export interface VideoRecorderMetadata {
  episodeTitle: string;
  recordTarget: RecordModeTarget;
  voiceoverFile: string | null;
}

function pickSupportedVideoFormat(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];

  if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c.mimeType)) {
        return c;
      }
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    try {
      document.body.removeChild(link);
    } catch {
      // Ignore already-removed node
    }
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Serializes and downloads a compact <10 KB event_log.json for frame-accurate DaVinci/CapCut sync.
 */
export function downloadCompactEventLog(payload: EventLogSessionPayload): void {
  try {
    const sanitizedShots: ShotEventLogEntry[] = payload.shots.map((s) => ({
      shotIndex: s.shotIndex,
      tStart: Number(s.tStart.toFixed(3)),
      tEnd: Number(s.tEnd.toFixed(3)),
      era: s.era.slice(0, 24),
      mode: s.mode.slice(0, 24),
      focus: s.focus.slice(0, 20),
      cam: s.cam.slice(0, 24),
      headline: s.headline.slice(0, 84),
      sfxCue: s.sfxCue.slice(0, 40),
    }));

    const out: EventLogSessionPayload = {
      ...payload,
      durationSec: Number(payload.durationSec.toFixed(3)),
      shots: sanitizedShots,
    };

    let json = JSON.stringify(out, null, 2);
    // Guarantee output stays strictly under 10 KB
    if (json.length > 9800) {
      json = JSON.stringify(out);
    }
    if (json.length > 9800) {
      const trimmed: EventLogSessionPayload = {
        ...out,
        shots: sanitizedShots.map((s) => ({
          ...s,
          headline: s.headline.slice(0, 42),
        })),
      };
      json = JSON.stringify(trimmed);
    }

    const jsonBlob = new Blob([json], { type: 'application/json' });
    triggerBlobDownload(jsonBlob, 'event_log.json');
  } catch (err) {
    console.warn('[EventLog] Download warning:', err);
  }
}

export class CanvasVideoRecorder {
  private mediaRecorder: MediaRecorder;
  private combinedStream: MediaStream;
  private chunks: Blob[] = [];
  private startPerfMs: number;
  private recordedAtIso: string;
  private mimeType: string;
  private ext: 'mp4' | 'webm';
  private metadata: VideoRecorderMetadata;
  private stopped = false;

  constructor(
    canvas: HTMLCanvasElement,
    audioStream: MediaStream | null,
    metadata: VideoRecorderMetadata,
  ) {
    if (typeof canvas.captureStream !== 'function') {
      throw new Error('Canvas captureStream(60) is not supported in this browser.');
    }
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('MediaRecorder is not supported in this browser.');
    }

    const canvasStream = canvas.captureStream(60);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
    if (audioStream) {
      audioStream.getAudioTracks().forEach((t) => tracks.push(t));
    }

    this.combinedStream = new MediaStream(tracks);
    const picked = pickSupportedVideoFormat();
    this.mimeType = picked.mimeType;
    this.ext = picked.ext;
    this.metadata = metadata;
    this.startPerfMs = performance.now();
    this.recordedAtIso = new Date().toISOString();

    const options: MediaRecorderOptions = {
      videoBitsPerSecond: 8_000_000,
    };
    if (this.mimeType) {
      options.mimeType = this.mimeType;
    }

    this.mediaRecorder = new MediaRecorder(this.combinedStream, options);
    this.mediaRecorder.ondataavailable = (ev) => {
      try {
        if (ev.data && ev.data.size > 0) {
          this.chunks.push(ev.data);
        }
      } catch (err) {
        console.warn('[VideoRecorder] Frame chunk warning:', err);
      }
    };
    this.mediaRecorder.onerror = (ev) => {
      console.warn('[VideoRecorder] MediaRecorder warning:', ev);
    };

    try {
      this.mediaRecorder.start(250);
    } catch (err) {
      console.warn('[VideoRecorder] Failed to start MediaRecorder:', err);
      throw err;
    }
  }

  public getStartPerfMs(): number {
    return this.startPerfMs;
  }

  public getElapsedSec(): number {
    return Math.max(0, (performance.now() - this.startPerfMs) / 1000);
  }

  public async stopAndDownload(shots: ShotEventLogEntry[]): Promise<void> {
    if (this.stopped) return;
    this.stopped = true;

    try {
      const durationSec = Number(this.getElapsedSec().toFixed(3));
      const stamp = this.recordedAtIso.replace(/[:.]/g, '-').slice(0, 19);
      const videoFilename = `ai_sim_${this.metadata.recordTarget}_${stamp}.${this.ext}`;

      const finalizePromise = new Promise<void>((resolve) => {
        if (this.mediaRecorder.state === 'inactive') {
          resolve();
          return;
        }
        this.mediaRecorder.onstop = () => resolve();
        try {
          this.mediaRecorder.stop();
        } catch (err) {
          console.warn('[VideoRecorder] MediaRecorder stop warning:', err);
          resolve();
        }
      });

      await finalizePromise;

      this.combinedStream.getVideoTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track stop failure
        }
      });

      const outputMime =
        this.mediaRecorder.mimeType ||
        this.mimeType ||
        (this.ext === 'mp4' ? 'video/mp4' : 'video/webm');
      const videoBlob = new Blob(this.chunks, { type: outputMime });
      if (videoBlob.size > 0) {
        triggerBlobDownload(videoBlob, videoFilename);
      }

      const eventLogPayload: EventLogSessionPayload = {
        episodeTitle: this.metadata.episodeTitle,
        recordedAt: this.recordedAtIso,
        source: this.metadata.recordTarget === 'script' ? 'record_script' : 'record_era',
        videoFile: videoFilename,
        mimeType: outputMime,
        durationSec,
        voiceoverFile: this.metadata.voiceoverFile,
        shots,
      };

      window.setTimeout(() => {
        downloadCompactEventLog(eventLogPayload);
      }, 320);
    } catch (err) {
      console.warn('[VideoRecorder] Export warning:', err);
    }
  }
}
