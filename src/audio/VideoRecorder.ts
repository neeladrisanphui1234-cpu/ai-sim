export type RecordModeTarget = 'era' | 'script';

export interface ShotEventLogEntry {
  shotIndex: number;
  tStart: number;
  tEnd: number;
  textIn?: number;
  textOut?: number;
  era: string;
  mode: string;
  focus: string;
  speaker?: string;
  cam: string;
  headline: string;
  spotlightMetric?: string;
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

function pickSupportedVideoFormat(): { mimeType: string; ext: 'webm' } {
  const candidates = [
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];

  if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
    for (const mimeType of candidates) {
      if (MediaRecorder.isTypeSupported(mimeType)) {
        return { mimeType, ext: 'webm' };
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
      ...(s.textIn !== undefined ? { textIn: Number(s.textIn.toFixed(3)) } : {}),
      ...(s.textOut !== undefined ? { textOut: Number(s.textOut.toFixed(3)) } : {}),
      era: s.era.slice(0, 24),
      mode: s.mode.slice(0, 24),
      focus: s.focus.slice(0, 20),
      ...(s.speaker ? { speaker: s.speaker.slice(0, 24) } : {}),
      cam: s.cam.slice(0, 24),
      headline: s.headline.slice(0, 84),
      ...(s.spotlightMetric ? { spotlightMetric: s.spotlightMetric.slice(0, 20) } : {}),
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

export interface DisplayMediaRecorderOptions extends MediaRecorderOptions {
  preferCurrentTab?: boolean;
}

export class CanvasVideoRecorder {
  private mediaRecorder: MediaRecorder;
  private displayStream: MediaStream;
  private combinedStream: MediaStream;
  private ownsAudioTracks = true;
  private chunks: Blob[] = [];
  private startPerfMs: number;
  private recordedAtIso: string;
  private mimeType: string;
  private ext: 'mp4' | 'webm';
  private metadata: VideoRecorderMetadata;
  private stopped = false;

  /**
   * Captures the current tab (HTML overlays + 3D WebGL canvas + audio) via getDisplayMedia.
   * Uses `preferCurrentTab: true` when supported so Chrome pre-selects the active app tab.
   */
  public static async start(
    audioStream: MediaStream | null,
    metadata: VideoRecorderMetadata,
    onStreamEnded?: () => void,
  ): Promise<CanvasVideoRecorder> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getDisplayMedia !== 'function'
    ) {
      throw new Error('getDisplayMedia is not supported in this browser.');
    }
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('MediaRecorder is not supported in this browser.');
    }

    const constraints: DisplayMediaStreamOptions & { preferCurrentTab?: boolean } = {
      video: true,
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
      preferCurrentTab: true,
    };

    let displayStream: MediaStream;
    try {
      displayStream = await navigator.mediaDevices.getDisplayMedia(constraints);
    } catch (firstErr) {
      // Fallback without preferCurrentTab for browsers that reject unknown constraints
      const fallbackConstraints: DisplayMediaStreamOptions = {
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      };
      try {
        displayStream = await navigator.mediaDevices.getDisplayMedia(fallbackConstraints);
      } catch {
        throw firstErr;
      }
    }

    // Strictly require tab audio track — never record silently without voice + SFX
    if (displayStream.getAudioTracks().length === 0) {
      displayStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track stop failure
        }
      });
      const err = new Error(
        'No tab audio detected — select This Tab and turn Also share tab audio ON.',
      );
      err.name = 'NoTabAudioError';
      throw err;
    }

    return new CanvasVideoRecorder(displayStream, audioStream, metadata, onStreamEnded);
  }

  constructor(
    displayStream: MediaStream,
    audioStream: MediaStream | null,
    metadata: VideoRecorderMetadata,
    onStreamEnded?: () => void,
  ) {
    this.displayStream = displayStream;
    const mixedAudioTracks = audioStream ? audioStream.getAudioTracks() : [];
    const hasMixedAudio = mixedAudioTracks.length > 0;
    this.ownsAudioTracks = !hasMixedAudio;

    // Record displayStream video + the shared MediaStreamDestination mixed audio track (<audio> + uiSfx),
    // falling back to displayStream's captured tab audio if no mixed stream is attached.
    const tracks: MediaStreamTrack[] = hasMixedAudio
      ? [...displayStream.getVideoTracks(), ...mixedAudioTracks]
      : [...displayStream.getTracks()];

    const primaryVideoTrack = displayStream.getVideoTracks()[0];
    if (primaryVideoTrack && onStreamEnded) {
      primaryVideoTrack.onended = () => {
        if (!this.stopped) {
          onStreamEnded();
        }
      };
    }

    this.combinedStream = new MediaStream(tracks);
    const picked = pickSupportedVideoFormat();
    this.mimeType = picked.mimeType;
    this.ext = picked.ext;
    this.metadata = metadata;
    this.startPerfMs = performance.now();
    this.recordedAtIso = new Date().toISOString();

    const options: MediaRecorderOptions = {
      videoBitsPerSecond: 4_500_000,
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
      this.mediaRecorder.start(1000);
    } catch (err) {
      console.warn('[VideoRecorder] Failed to start MediaRecorder:', err);
      this.displayStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track stop failure
        }
      });
      throw err;
    }
  }

  public getStartPerfMs(): number {
    return this.startPerfMs;
  }

  public getState(): RecordingState {
    return this.mediaRecorder.state;
  }

  public hasLiveAudio(): boolean {
    const mixedLive = this.combinedStream
      .getAudioTracks()
      .some((t) => t.readyState === 'live' && t.enabled);
    const displayLive = this.displayStream
      .getAudioTracks()
      .some((t) => t.readyState === 'live' && t.enabled);
    return mixedLive || displayLive;
  }

  public getElapsedSec(): number {
    return Math.max(0, (performance.now() - this.startPerfMs) / 1000);
  }

  public async stopAndDownload(
    shots: ShotEventLogEntry[],
  ): Promise<{ saved: boolean; filename: string; bytes: number; blobUrl: string | null }> {
    if (this.stopped) {
      return { saved: false, filename: '', bytes: 0, blobUrl: null };
    }
    this.stopped = true;

    try {
      const durationSec = Number(this.getElapsedSec().toFixed(3));
      const stamp = this.recordedAtIso.replace(/[:.]/g, '-').slice(0, 19);
      const videoFilename = `ai_sim_${this.metadata.recordTarget}_${stamp}.${this.ext}`;

      const recStateBeforeStop = this.mediaRecorder.state;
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

      this.displayStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track stop failure
        }
      });
      if (this.ownsAudioTracks) {
        this.combinedStream.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {
            // Ignore track stop failure
          }
        });
      }

      const outputMime = this.mediaRecorder.mimeType || this.mimeType || 'video/webm';
      const videoBlob = new Blob(this.chunks, { type: outputMime });
      console.info(
        `[VideoRecorder] Finalized ${videoFilename}: state=${recStateBeforeStop}->${this.mediaRecorder.state}, chunks=${this.chunks.length}, bytes=${videoBlob.size}, mime=${outputMime}`,
      );
      let saved = false;
      let blobUrl: string | null = null;
      if (videoBlob.size > 0) {
        // Keep Blob URL alive until the user starts a NEW recording or closes the saved banner
        blobUrl = URL.createObjectURL(videoBlob);
        try {
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = videoFilename;
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          window.setTimeout(() => {
            try {
              document.body.removeChild(link);
            } catch {
              // Ignore already-removed node
            }
          }, 1500);
        } catch (dlErr) {
          console.warn('[VideoRecorder] Auto-download warning (manual button remains active):', dlErr);
        }
        saved = true;
      } else {
        console.warn(
          `[VideoRecorder] Recorded blob size is 0 bytes (state=${recStateBeforeStop}->${this.mediaRecorder.state}, chunks=${this.chunks.length}); skipping empty download.`,
        );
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

      return { saved, filename: videoFilename, bytes: videoBlob.size, blobUrl };
    } catch (err) {
      console.warn('[VideoRecorder] Export warning:', err);
      return { saved: false, filename: '', bytes: 0, blobUrl: null };
    }
  }
}
