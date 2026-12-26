/**
 * Pure Web Audio API synthesized UI sound effects (₹0, zero external audio assets)
 * + shared AudioContext & MediaStreamAudioDestinationNode mixer.
 *
 * Audio routing graph:
 *   master <audio> element ─▶ MediaElementAudioSourceNode (created ONCE) ─▶ narrationGain (1.0) ─┬─▶ ctx.destination
 *                                                                                                 └─▶ mediaStreamDest
 *   synthesized uiSfx voices ─▶ sfxMasterGain (~0.22, subordinate to narration) ─────────────────┬─▶ ctx.destination
 *                                                                                                 └─▶ mediaStreamDest
 */

export type UiSfxKind =
  | 'click'
  | 'swap'
  | 'push'
  | 'wash'
  | 'highlight_sweep'
  | 'stamp'
  | 'sonar_ping'
  | 'radar_lock'
  | 'riser'
  | 'calendar_flip'
  | 'chat_in'
  | 'chat_send'
  | 'typing_tick'
  | 'dial_wipe'
  | 'odometer_tick'
  | 'roll_tick'
  | 'key_click'
  | 'mouse_click'
  | 'paper_rustle'
  | 'distant_boom';

export const DEFAULT_UI_SFX_GAIN = 0.38;
export const MAX_UI_SFX_GAIN = 0.65;
const MAX_CONCURRENT_VOICES = 6;

const MIN_INTERVAL_MS: Record<UiSfxKind, number> = {
  click: 50,
  swap: 85,
  push: 110,
  wash: 250,
  highlight_sweep: 165,
  stamp: 135,
  sonar_ping: 190,
  radar_lock: 260,
  riser: 650,
  calendar_flip: 135,
  chat_in: 115,
  chat_send: 115,
  typing_tick: 175,
  dial_wipe: 210,
  odometer_tick: 65,
  roll_tick: 105,
  key_click: 60,
  mouse_click: 110,
  paper_rustle: 150,
  distant_boom: 360,
};

const CLICK_VARIANTS = [1380, 1540, 1720] as const;
let clickVariantCursor = 0;

/** Random ±6–12% pitch/filter variation so repeated cues never sound robotic. */
function vary(base: number, maxPct = 0.095): number {
  return base * (1 + (Math.random() * 2 - 1) * maxPct);
}

let sharedCtx: AudioContext | null = null;
let mediaStreamDest: MediaStreamAudioDestinationNode | null = null;
let narrationGain: GainNode | null = null;
let sfxMasterGain: GainNode | null = null;
let masterLimiter: DynamicsCompressorNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let sfxMuted = false;
let sfxMasterLevel = DEFAULT_UI_SFX_GAIN;
let activeVoices = 0;

const connectedAudioElements = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();
const lastPlayMs: Partial<Record<UiSfxKind, number>> = {};

function buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * 1.0));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Warm pink-tinted noise so paper flips, swooshes, and clicks never sound harsh
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.25) * 0.72));
  }
  return buffer;
}

function ensureAudioGraph(): {
  ctx: AudioContext;
  narrationGain: GainNode;
  sfxGain: GainNode;
  streamDest: MediaStreamAudioDestinationNode | null;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedCtx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      sharedCtx = new AudioCtor();

      narrationGain = sharedCtx.createGain();
      narrationGain.gain.value = 1.0;

      sfxMasterGain = sharedCtx.createGain();
      sfxMasterGain.gain.value = sfxMuted ? 0 : sfxMasterLevel;

      // Lightweight limiter before destination + recorder mix so punchy transients never clip narration
      masterLimiter = sharedCtx.createDynamicsCompressor();
      masterLimiter.threshold.value = -8;
      masterLimiter.knee.value = 6;
      masterLimiter.ratio.value = 10;
      masterLimiter.attack.value = 0.003;
      masterLimiter.release.value = 0.14;

      narrationGain.connect(masterLimiter);
      sfxMasterGain.connect(masterLimiter);

      if (typeof sharedCtx.createMediaStreamDestination === 'function') {
        mediaStreamDest = sharedCtx.createMediaStreamDestination();
        masterLimiter.connect(mediaStreamDest);
      }

      masterLimiter.connect(sharedCtx.destination);

      noiseBuffer = buildNoiseBuffer(sharedCtx);
    }

    if (!narrationGain || !sfxMasterGain) return null;
    return {
      ctx: sharedCtx,
      narrationGain,
      sfxGain: sfxMasterGain,
      streamDest: mediaStreamDest,
    };
  } catch {
    return null;
  }
}

/**
 * Resumes the shared AudioContext inside user-gesture handlers
 * (Load & Ready, Play, Record Video, audio play).
 */
export async function resumeUiAudioContext(): Promise<void> {
  const graph = ensureAudioGraph();
  if (!graph) return;
  if (graph.ctx.state === 'suspended') {
    try {
      await graph.ctx.resume();
    } catch {
      // Non-fatal autoplay policy safeguard
    }
  }
}

/**
 * Connects the single `<audio>` narration element into the shared Web Audio mixer ONCE.
 * Strictly guarded by WeakMap so repeated calls or React re-renders never throw InvalidStateError.
 */
export function connectMasterAudioElement(
  audioEl: HTMLAudioElement | null,
): MediaElementAudioSourceNode | null {
  if (!audioEl) return null;
  const existing = connectedAudioElements.get(audioEl);
  if (existing) return existing;

  const graph = ensureAudioGraph();
  if (!graph) return null;

  try {
    const sourceNode = graph.ctx.createMediaElementSource(audioEl);
    sourceNode.connect(graph.narrationGain);
    connectedAudioElements.set(audioEl, sourceNode);
    return sourceNode;
  } catch (err) {
    console.warn('[uiSfx] Single-init MediaElementAudioSourceNode guard warning:', err);
    return connectedAudioElements.get(audioEl) ?? null;
  }
}

/**
 * Returns the mixed recording audio stream (narration <audio> + subordinate uiSfx)
 * from the shared MediaStreamAudioDestinationNode.
 */
export function getMixedRecordingAudioStream(): MediaStream | null {
  const graph = ensureAudioGraph();
  return graph?.streamDest?.stream ?? null;
}

export function setUiSfxGain(gain: number): void {
  const clamped = Number.isFinite(gain)
    ? Math.max(0, Math.min(MAX_UI_SFX_GAIN, gain))
    : DEFAULT_UI_SFX_GAIN;
  sfxMasterLevel = clamped;
  if (sfxMasterGain && sharedCtx) {
    const target = sfxMuted ? 0 : sfxMasterLevel;
    try {
      sfxMasterGain.gain.setTargetAtTime(target, sharedCtx.currentTime, 0.015);
    } catch {
      sfxMasterGain.gain.value = target;
    }
  }
}

export function getUiSfxGain(): number {
  return sfxMasterLevel;
}

export function setUiSfxMuted(muted: boolean): void {
  sfxMuted = muted;
  if (sfxMasterGain && sharedCtx) {
    const target = muted ? 0 : sfxMasterLevel;
    try {
      sfxMasterGain.gain.setTargetAtTime(target, sharedCtx.currentTime, 0.015);
    } catch {
      sfxMasterGain.gain.value = target;
    }
  }
}

function acquireVoice(node: AudioScheduledSourceNode, fallbackMs: number): void {
  activeVoices += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    activeVoices = Math.max(0, activeVoices - 1);
  };
  node.onended = release;
  window.setTimeout(release, Math.max(60, fallbackMs + 40));
}

function getReadySfxBus(): { ctx: AudioContext; sfxGain: GainNode } | null {
  if (sfxMuted) return null;
  if (activeVoices >= MAX_CONCURRENT_VOICES) return null;
  const graph = ensureAudioGraph();
  if (!graph) return null;
  if (graph.ctx.state === 'suspended') {
    graph.ctx.resume().catch(() => {});
  }
  return { ctx: graph.ctx, sfxGain: graph.sfxGain };
}

/**
 * Plays a lightweight synthesized UI sound effect on forward-playback state transitions.
 * Throttled per sound kind and voice-capped so dense ticks never distort or clip.
 */
export function playUiSfx(kind: UiSfxKind): void {
  if (sfxMuted) return;
  const nowPerf = performance.now();
  const minGap = MIN_INTERVAL_MS[kind] ?? 80;
  const prevMs = lastPlayMs[kind] ?? -Infinity;
  if (nowPerf - prevMs < minGap) return;

  const bus = getReadySfxBus();
  if (!bus) return;
  lastPlayMs[kind] = nowPerf;

  const { ctx, sfxGain } = bus;
  const now = ctx.currentTime;

  try {
    switch (kind) {
      case 'click': {
        // Crisp tactile mechanical snap (3 subtle pitch variants + random jitter)
        const baseFreq = CLICK_VARIANTS[clickVariantCursor % CLICK_VARIANTS.length];
        clickVariantCursor += 1;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(vary(baseFreq, 0.08), now);
        osc.frequency.exponentialRampToValueAtTime(vary(420, 0.08), now + 0.017);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.46, now + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
        osc.connect(g);
        g.connect(sfxGain);
        acquireVoice(osc, 32);
        osc.start(now);
        osc.stop(now + 0.026);
        break;
      }

      case 'swap': {
        // Snappy high-mid card flick/whoosh (office/speaker/era switches)
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(vary(1650, 0.1), now);
          bp.frequency.exponentialRampToValueAtTime(vary(580, 0.1), now + 0.082);
          bp.Q.value = 1.75;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.44, now + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.092);
          src.connect(bp);
          bp.connect(g);
          g.connect(sfxGain);
          acquireVoice(src, 105);
          src.start(now, Math.random() * 0.4, 0.1);
        }
        break;
      }

      case 'push': {
        // Punchy low-mid thud + short slide (cards popping in)
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(vary(215, 0.08), now);
        osc.frequency.exponentialRampToValueAtTime(vary(64, 0.08), now + 0.105);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.54, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);
        osc.connect(g);
        g.connect(sfxGain);
        acquireVoice(osc, 135);
        osc.start(now);
        osc.stop(now + 0.13);
        if (noiseBuffer && activeVoices < MAX_CONCURRENT_VOICES) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(vary(920, 0.1), now);
          bp.frequency.exponentialRampToValueAtTime(vary(420, 0.1), now + 0.065);
          bp.Q.value = 1.1;
          const ng = ctx.createGain();
          ng.gain.setValueAtTime(0.0001, now);
          ng.gain.linearRampToValueAtTime(0.24, now + 0.003);
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
          src.connect(bp);
          bp.connect(ng);
          ng.connect(sfxGain);
          acquireVoice(src, 80);
          src.start(now, Math.random() * 0.4, 0.078);
        }
        break;
      }

      case 'wash': {
        // Wider dramatic bandpass air swell (camera zooms, YearDial, DeskIntro fade)
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(vary(280, 0.09), now);
          bp.frequency.exponentialRampToValueAtTime(vary(1450, 0.1), now + 0.18);
          bp.frequency.exponentialRampToValueAtTime(vary(360, 0.09), now + 0.36);
          bp.Q.value = 0.8;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.38, now + 0.09);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
          src.connect(bp);
          bp.connect(g);
          g.connect(sfxGain);
          acquireVoice(src, 395);
          src.start(now, Math.random() * 0.25, 0.4);
        }
        break;
      }

      case 'highlight_sweep': {
        // Crisp brushed-marker swoosh (DeskIntro highlights)
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(vary(1750, 0.1), now);
          bp.frequency.exponentialRampToValueAtTime(vary(2950, 0.1), now + 0.065);
          bp.frequency.exponentialRampToValueAtTime(vary(1050, 0.1), now + 0.155);
          bp.Q.value = 2.2;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.34, now + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.165);
          src.connect(bp);
          bp.connect(g);
          g.connect(sfxGain);
          acquireVoice(src, 180);
          src.start(now, Math.random() * 0.4, 0.175);
        }
        break;
      }

      case 'stamp': {
        // Heavier cinematic slam + sub-thump (verdicts & BACKFIRE / PHOTO FINISH)
        const osc = ctx.createOscillator();
        const thudGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(vary(146, 0.07), now);
        osc.frequency.exponentialRampToValueAtTime(vary(36, 0.07), now + 0.145);
        thudGain.gain.setValueAtTime(0.0001, now);
        thudGain.gain.linearRampToValueAtTime(0.76, now + 0.004);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        osc.connect(thudGain);
        thudGain.connect(sfxGain);
        acquireVoice(osc, 200);
        osc.start(now);
        osc.stop(now + 0.2);

        // Crisp paper/ink transient
        if (noiseBuffer && activeVoices < MAX_CONCURRENT_VOICES) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(vary(1850, 0.1), now);
          filter.Q.value = 1.15;
          const slapGain = ctx.createGain();
          slapGain.gain.setValueAtTime(0.0001, now);
          slapGain.gain.linearRampToValueAtTime(0.52, now + 0.003);
          slapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.058);
          src.connect(filter);
          filter.connect(slapGain);
          slapGain.connect(sfxGain);
          acquireVoice(src, 70);
          src.start(now, Math.random() * 0.4, 0.065);
        }
        break;
      }

      case 'sonar_ping': {
        // Clean subtle ping for mapEvent pulse_ring / regionStates flip
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(vary(1040, 0.07), now);
        osc.frequency.exponentialRampToValueAtTime(vary(680, 0.07), now + 0.26);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        osc.connect(g);
        g.connect(sfxGain);
        acquireVoice(osc, 340);
        osc.start(now);
        osc.stop(now + 0.34);
        break;
      }

      case 'radar_lock': {
        // Quick dual-tone chirp for droneView / clash start
        const f1 = vary(1220, 0.06);
        const f2 = vary(1680, 0.06);
        [
          { t: 0, freq: f1 },
          { t: 0.075, freq: f2 },
        ].forEach(({ t, freq }) => {
          if (activeVoices >= MAX_CONCURRENT_VOICES) return;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + t);
          g.gain.setValueAtTime(0.0001, now + t);
          g.gain.linearRampToValueAtTime(0.34, now + t + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.06);
          osc.connect(g);
          g.connect(sfxGain);
          acquireVoice(osc, 90 + Math.round(t * 1000));
          osc.start(now + t);
          osc.stop(now + t + 0.066);
        });
        break;
      }

      case 'riser': {
        // Short subtle 0.75s tension sweep leading into major YearDial / Report Card reveals
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = 1.6;
          bp.frequency.setValueAtTime(vary(240, 0.08), now);
          bp.frequency.exponentialRampToValueAtTime(vary(2200, 0.09), now + 0.72);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(0.34, now + 0.68);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
          src.connect(bp);
          bp.connect(g);
          g.connect(sfxGain);
          acquireVoice(src, 800);
          src.start(now, Math.random() * 0.15, 0.8);
        }
        if (activeVoices < MAX_CONCURRENT_VOICES) {
          const osc = ctx.createOscillator();
          const og = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(vary(110, 0.06), now);
          osc.frequency.exponentialRampToValueAtTime(vary(320, 0.06), now + 0.72);
          og.gain.setValueAtTime(0.0001, now);
          og.gain.exponentialRampToValueAtTime(0.18, now + 0.66);
          og.gain.exponentialRampToValueAtTime(0.0001, now + 0.76);
          osc.connect(og);
          og.connect(sfxGain);
          acquireVoice(osc, 780);
          osc.start(now);
          osc.stop(now + 0.78);
        }
        break;
      }

      case 'calendar_flip': {
        // Quick paper flick noise burst
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(2200, now);
          filter.frequency.exponentialRampToValueAtTime(920, now + 0.068);
          filter.Q.value = 1.35;
          const flipGain = ctx.createGain();
          flipGain.gain.setValueAtTime(0.0001, now);
          flipGain.gain.linearRampToValueAtTime(0.36, now + 0.004);
          flipGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
          src.connect(filter);
          filter.connect(flipGain);
          flipGain.connect(sfxGain);
          acquireVoice(src, 85);
          src.start(now, Math.random() * 0.45, 0.08);
        }
        // Subtle flap settle tap
        if (activeVoices < MAX_CONCURRENT_VOICES) {
          const tap = ctx.createOscillator();
          const tapGain = ctx.createGain();
          tap.type = 'triangle';
          tap.frequency.setValueAtTime(220, now + 0.018);
          tap.frequency.exponentialRampToValueAtTime(92, now + 0.062);
          tapGain.gain.setValueAtTime(0.0001, now + 0.018);
          tapGain.gain.linearRampToValueAtTime(0.16, now + 0.022);
          tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
          tap.connect(tapGain);
          tapGain.connect(sfxGain);
          acquireVoice(tap, 80);
          tap.start(now + 0.018);
          tap.stop(now + 0.075);
        }
        break;
      }

      case 'chat_in': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(530, now + 0.065);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.007);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.088);
        osc.connect(gain);
        gain.connect(sfxGain);
        acquireVoice(osc, 95);
        osc.start(now);
        osc.stop(now + 0.095);
        break;
      }

      case 'chat_send': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(490, now);
        osc.frequency.exponentialRampToValueAtTime(790, now + 0.065);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.26, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        osc.connect(gain);
        gain.connect(sfxGain);
        acquireVoice(osc, 100);
        osc.start(now);
        osc.stop(now + 0.098);
        break;
      }

      case 'typing_tick': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.018);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.085, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
        osc.connect(gain);
        gain.connect(sfxGain);
        acquireVoice(osc, 30);
        osc.start(now);
        osc.stop(now + 0.026);
        break;
      }

      case 'dial_wipe': {
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.Q.value = 1.1;
          filter.frequency.setValueAtTime(280, now);
          filter.frequency.exponentialRampToValueAtTime(1250, now + 0.13);
          filter.frequency.exponentialRampToValueAtTime(460, now + 0.27);
          const wipeGain = ctx.createGain();
          wipeGain.gain.setValueAtTime(0.0001, now);
          wipeGain.gain.linearRampToValueAtTime(0.32, now + 0.06);
          wipeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
          src.connect(filter);
          filter.connect(wipeGain);
          wipeGain.connect(sfxGain);
          acquireVoice(src, 290);
          src.start(now, Math.random() * 0.35, 0.29);
        }
        break;
      }

      case 'odometer_tick': {
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(2350, now);
          filter.Q.value = 2.1;
          const tickGain = ctx.createGain();
          tickGain.gain.setValueAtTime(0.0001, now);
          tickGain.gain.linearRampToValueAtTime(0.15, now + 0.002);
          tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
          src.connect(filter);
          filter.connect(tickGain);
          tickGain.connect(sfxGain);
          acquireVoice(src, 30);
          src.start(now, Math.random() * 0.5, 0.022);
        } else {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1200, now);
          osc.frequency.exponentialRampToValueAtTime(680, now + 0.016);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.002);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
          osc.connect(gain);
          gain.connect(sfxGain);
          acquireVoice(osc, 30);
          osc.start(now);
          osc.stop(now + 0.024);
        }
        break;
      }

      case 'roll_tick': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(360, now + 0.024);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        osc.connect(gain);
        gain.connect(sfxGain);
        acquireVoice(osc, 40);
        osc.start(now);
        osc.stop(now + 0.036);
        break;
      }

      case 'key_click': {
        // Subtle tactile mechanical keycap thock
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1650 + Math.random() * 240, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.016);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
        osc.connect(gain);
        gain.connect(sfxGain);
        acquireVoice(osc, 28);
        osc.start(now);
        osc.stop(now + 0.024);
        break;
      }

      case 'mouse_click': {
        // Crisp switch down + micro release transient
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2200, now);
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.02);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
        osc.connect(gain);
        gain.connect(sfxGain);
        acquireVoice(osc, 35);
        osc.start(now);
        osc.stop(now + 0.03);

        if (noiseBuffer && activeVoices < MAX_CONCURRENT_VOICES) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2800, now);
          bp.Q.value = 1.6;
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.0001, now);
          nGain.gain.linearRampToValueAtTime(0.16, now + 0.002);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
          src.connect(bp);
          bp.connect(nGain);
          nGain.connect(sfxGain);
          acquireVoice(src, 30);
          src.start(now, Math.random() * 0.4, 0.025);
        }
        break;
      }

      case 'paper_rustle': {
        // Quiet filtered paper slide across dark desk
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = 0.9;
          bp.frequency.setValueAtTime(1150, now);
          bp.frequency.exponentialRampToValueAtTime(2350, now + 0.045);
          bp.frequency.exponentialRampToValueAtTime(880, now + 0.11);
          const rustleGain = ctx.createGain();
          rustleGain.gain.setValueAtTime(0.0001, now);
          rustleGain.gain.linearRampToValueAtTime(0.28, now + 0.015);
          rustleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);
          src.connect(bp);
          bp.connect(rustleGain);
          rustleGain.connect(sfxGain);
          acquireVoice(src, 135);
          src.start(now, Math.random() * 0.4, 0.13);
        }
        break;
      }

      case 'distant_boom': {
        // Quiet muffled distant artillery thump/boom (low sub pitch drop + lowpass rumble)
        const osc = ctx.createOscillator();
        const thumpGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(vary(96, 0.11), now);
        osc.frequency.exponentialRampToValueAtTime(vary(30, 0.1), now + 0.36);
        thumpGain.gain.setValueAtTime(0.0001, now);
        thumpGain.gain.linearRampToValueAtTime(0.46, now + 0.008);
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
        osc.connect(thumpGain);
        thumpGain.connect(sfxGain);
        acquireVoice(osc, 460);
        osc.start(now);
        osc.stop(now + 0.46);

        if (noiseBuffer && activeVoices < MAX_CONCURRENT_VOICES) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(vary(330, 0.12), now);
          lp.frequency.exponentialRampToValueAtTime(vary(88, 0.1), now + 0.5);
          lp.Q.value = 0.75;
          const rumbleGain = ctx.createGain();
          rumbleGain.gain.setValueAtTime(0.0001, now);
          rumbleGain.gain.linearRampToValueAtTime(0.32, now + 0.014);
          rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
          src.connect(lp);
          lp.connect(rumbleGain);
          rumbleGain.connect(sfxGain);
          acquireVoice(src, 560);
          src.start(now, Math.random() * 0.25, 0.56);
        }
        break;
      }
    }
  } catch {
    // Non-fatal audio safeguard
  }
}

/** Crisp, subtle sonar/crisis radar ping for pulse_ring / region_highlight events. */
export function playMapCrisisPing(): void {
  const bus = getReadySfxBus();
  if (!bus) return;
  const { ctx, sfxGain } = bus;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(sfxGain);
    acquireVoice(osc, 300);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch {
    // Non-fatal audio safeguard
  }
}

/** Subtle rising whoosh-blip for animated curved arrow_arc launches. */
export function playMapArrowLaunch(): void {
  const bus = getReadySfxBus();
  if (!bus) return;
  const { ctx, sfxGain } = bus;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(gain);
    gain.connect(sfxGain);
    acquireVoice(osc, 220);
    osc.start(now);
    osc.stop(now + 0.22);
  } catch {
    // Non-fatal audio safeguard
  }
}
