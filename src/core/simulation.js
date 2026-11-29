// src/core/simulation.js
// Master controller orchestrating Audio, Neural, Cognitive, and Physics models.
// Phase 1: Strict Pipeline Architecture
// Stimulus -> Auditory -> Neural -> EEG -> Cognitive -> Visual -> Renderer

import { BinauralEngine } from '../audio.js';
import { AuditoryStateModel } from './auditory.js';
import { NeuralStateModel } from './neural.js';
import { CognitiveStateModel } from './cognitive.js';
import { EegInterface } from './eeg.js';
import { ScientificHUD } from '../ui/hud.js';
import { NeuralToVisualMapper } from './visual.js';
import { SimulationSeed, SimulationConfig, buildExperimentRecord, MODEL_VERSION } from './reproducibility.js';
import { evaluateAudioHealth } from './audio-health.js';

export class SimulationEngine {
  /**
   * @param {object} [cymaticsRenderer] CymaticsRenderer instance (optional).
   * @param {object} [opts]
   * @param {number} [opts.seed] Reproducibility seed for the stochastic models
   *   (Phase 12). Omit for non-deterministic sampling.
   */
  constructor(cymaticsRenderer, { seed = null } = {}) {
    this.audio = new BinauralEngine();
    this.auditory = new AuditoryStateModel();
    this.neural = new NeuralStateModel();
    this.cognitive = new CognitiveStateModel();
    this.eeg = new EegInterface({ seed });
    this.visualMapper = new NeuralToVisualMapper();
    this.hud = new ScientificHUD('scientific-hud');
    this.cymatics = cymaticsRenderer;

    // Phase 12: reproducibility bookkeeping
    this.seed = new SimulationSeed(seed ?? undefined);
    this.modelVersion = MODEL_VERSION;
    this.lastConfig = null;

    // Audio watchdog state: detects a session that is "playing but silent"
    // (OS-suspended context, dead gain) and recovers it automatically.
    this._audioHealth = 0;
    this._nextAudioCheck = 0;
    
    // Quick reference to ambient engine so auditory model can check its volume
    this.ambient = null; 
    
    this.currentProfile = null;
    this.isPlaying = false;
    this.lastTime = performance.now();
    this.animFrame = null;
    
    // Start simulation loop
    this.loop = this.loop.bind(this);
    this.loop();
  }

  setProfile(profile, baseFreq, beatFreq) {
    this.currentProfile = profile;
    // Route parameters to appropriate domains
    this.neural.setProfile(profile.modelParams);
    this.cognitive.setProfile(profile.modelParams);
    this.eeg.setTargetBands(profile.neuralHypothesis.targetBands);
    
    // We update the audio engine parameters if it is playing
    if (this.isPlaying) {
      this.audio.retune({
        base: baseFreq || profile.stimulus.carrierBase,
        beat: beatFreq ?? profile.stimulus.beat
      });
    }
  }

  /**
   * Phase 14: capture the current run as a JSON experiment record
   * (modelVersion + seed + canonical config + optional results).
   */
  recordExperiment(results = null) {
    const config = this.lastConfig || new SimulationConfig({
      carrier: this.currentProfile?.stimulus.carrierBase ?? 220,
      beat: this.currentProfile?.stimulus.beat ?? 10,
      waveform: this.currentProfile?.stimulus.modulation ?? 'sine',
      modelParams: this.currentProfile?.modelParams ?? null,
    });
    return buildExperimentRecord({ config, seed: this.seed, results });
  }

  toggleScientificMode() {
    if (!this.cymatics) return;
    const currentMode = this.cymatics.getRenderMode();
    const newMode = currentMode === 'cinematic' ? 'scientific' : 'cinematic';
    this.cymatics.setRenderMode(newMode);
    
    // Optional: flash a UI notice or something if available
    console.log(`[SimulationEngine] Switched render mode to ${newMode}`);
  }

  start(baseFreq, { beat, wave, volume } = {}) {
    if (!this.currentProfile) return;
    
    const params = {
      base: baseFreq || this.currentProfile.stimulus.carrierBase,
      beat: beat ?? this.currentProfile.stimulus.beat,
      wave: wave ?? this.currentProfile.stimulus.modulation,
      volume: volume ?? 0.6,
      condition: this.audio._condition || 'binaural', // condición experimental real
    };
    
    // Phase 12: record the canonical config of this run (for experiment export)
    const config = new SimulationConfig({
      carrier: params.base,
      beat: params.beat,
      waveform: params.wave,
      condition: params.condition,
      durationSec: 0,
      volume: params.volume,
      modelParams: this.currentProfile?.modelParams ?? null,
    });
    this.audio.start(params);
    this.lastConfig = config;
    this.isPlaying = true;
    this._audioHealth = 0;
    
    // Link audio beat pulse to cymatics energy (perturbation model)
    this.audio.onBeatPulse = () => {
      if (this.cymatics) {
        // High arousal = strong pulses. Relaxation = smooth, subdued pulses.
        const state = this.cognitive.getState();
        const pulseStrength = 0.5 + (state.arousal.value * 0.5);
        this.cymatics.pulse(pulseStrength);
      }
    };
  }

  pause() {
    this.audio.pause();
    this.isPlaying = false;
  }

  stop() {
    this.audio.stop(true);
    this.isPlaying = false;
  }
  
  setVolume(vol) {
    this.audio.setVolume(vol);
  }

  loop() {
    this.animFrame = requestAnimationFrame(this.loop);

    const now = performance.now();
    const dt = Math.min(0.25, (now - this.lastTime) / 1000.0);
    this.lastTime = now;

    // FIX (auditoría P7 2026-09-03): en segundo plano no hay nada que
    // mostrar (drawVisual, main.js, ya se congela solo con document.hidden)
    // ni nada real que "recuperar" audiblemente (_audioWatchdog más abajo ya
    // se auto-apaga con document.hidden — todo su cuerpo útil queda dentro de
    // ese guard) — así que correr el pipeline auditivo/neural/EEG/cognitivo
    // entero acá cuadro a cuadro solo quema batería sin ningún efecto
    // visible. _modelAcc se resetea (no se deja crecer sin límite) para que,
    // al volver a primer plano, el próximo tick arranque con un dt real
    // fresco en vez de un modelDt inflado por horas de acumulación oculta.
    if (document.hidden) {
      this._modelAcc = 0;
      return;
    }

    // ── Cadencia de la simulación científica ─────────────────────────────────
    // El pipeline (auditivo → neural → EEG → cognitivo → visual) es una
    // simulación continua basada en dt, pero sin sesión activa no hay nada
    // real que medir: ejecutarla a 60 fps solo quema main-thread (TBT de
    // Lighthouse, batería). Se actualiza a 30 Hz durante la sesión y a 10 Hz
    // en reposo, pasando SIEMPRE el dt acumulado real para que la simulación
    // avance en tiempo real y los modelos (integradores dt-lineales) sigan
    // siendo estables. El watchdog de audio se muestrea en cada frame aparte.
    this._modelAcc = (this._modelAcc || 0) + dt;
    const cadence = this.isPlaying ? 1 / 30 : 1 / 10;
    if (this._modelAcc < cadence) {
      this._audioWatchdog(now);
      return;
    }
    const modelDt = Math.min(0.25, this._modelAcc);
    this._modelAcc = 0;

    // 1. STIMULUS LAYER (Implicit in audio engine)
    const currentBase = this.audio._base || (this.currentProfile ? this.currentProfile.stimulus.carrierBase : 220);
    const currentBeat = this.audio.beat ?? this.currentProfile?.stimulus.beat ?? 0;
    
    // Get master volumes (assume max 1.0)
    // If we have an ambient reference, grab its master volume. Otherwise use 0.
    // FIX (auditoría 2026-09-06): en modo _platformMuted (APK) masterGain.gain
    // se fuerza a 0 A PROPÓSITO — el sonido real lo sostiene el servicio
    // nativo, no el AudioContext web (ver audio.js setPlatformMuted()). Leído
    // tal cual acá, perceptualStrength caía a 0 y con él pullForce en
    // neural.js: el pipeline entero quedaba congelado en la APK mientras el
    // usuario sí escuchaba audio real. this.audio._volume es el volumen
    // INTENCIONADO (el que setVolume() guarda) independiente de si el nodo
    // de ganancia está gateado a 0 por diseño.
    const binauralVol = this.audio._platformMuted
      ? (this.audio._volume ?? 0)
      : (this.audio.masterGain ? this.audio.masterGain.gain.value : 0);
    const ambientVol = (this.ambient && this.ambient.active) ? this.ambient.volume : 0;

    // 2. AUDITORY MODEL (Phase 5)
    this.auditory.update(modelDt, {
      baseFreq: currentBase,
      binauralVolume: binauralVol,
      ambientVolume: ambientVol
    });
    const auditoryState = this.auditory.getState();

    // 3. NEURAL MODEL
    // Modulate the neural entrainment effectiveness by the perceptual strength 
    // of the auditory stimulus (accounting for masking and Fletcher-Munson).
    this.neural.update(modelDt, this.isPlaying, auditoryState.perceptualStrength, currentBeat);
    const neuralState = this.neural.getState();

    // 4. EEG MODEL (Simulated Measurement)
    const eegState = this.eeg.update(modelDt, neuralState);

    // 5. COGNITIVE MODEL
    this.cognitive.update(modelDt, this.isPlaying, neuralState);
    const cognitiveState = this.cognitive.getState();

    // 6. VISUAL METAPHOR LAYER (Phase 9: explicit Neural → Visual mapping)
    let visualState = null;
    if (this.currentProfile) {
      // The ONLY Neural→Visual transformation in the system. Renderers never
      // read neural variables directly. All fields are provenance-tagged.
      visualState = this.visualMapper.map({
        neural: neuralState,
        cognitive: cognitiveState,
        baseFrequency: currentBase,
        visualMetaphor: this.currentProfile.visualMetaphor,
      });
      
      if (this.cymatics) {
        // Feed pure visual/physical state to the renderer
        this.cymatics.updatePhysicsState(visualState);
      }
    }

    // Update Scientific HUD (Phase 14: grouped domains, never mixed)
    if (this.currentProfile) {
      const dominantMode = this.cymatics ? this.cymatics.getDominantMode() : null;
      this.hud.update({
        stimulus: {
          base: currentBase,
          beat: currentBeat,
          waveform: this.currentProfile.stimulus.modulation,
          amplitude: binauralVol,
        },
        neural: neuralState,
        cognitive: cognitiveState,
        hypothesis: this.currentProfile.neuralHypothesis,
        eeg: eegState,
        dominantMode,
        visual: visualState,
      });
    }

    this._audioWatchdog(now);
  }

  // ── Audio watchdog ────────────────────────────────────────────────────────
  // Si la sesión está en play pero el sistema suspende el AudioContext sin
  // disparar visibilitychange (iOS al bloquear, pérdida de audio focus en
  // Android, entrada/salida de fullscreen en algunos dispositivos), el botón
  // se quedaría "en play" con la sesión muda. Cada ~0.5 s se muestrea el
  // estado real y se aplica la decisión de src/core/audio-health.js (pura y
  // testeada). Nunca actúa si el usuario puso el volumen en 0.
  // En segundo plano no hay nada que recuperar audiblemente: actuar ahí solo
  // consume batería y, si el SO vuelve a suspender, produce clics al volver.
  // Al reaparecer la pestaña, restoreFromBackground() de main.js reanuda.
  _audioWatchdog(now) {
    // P5.6 (H2) — frontera APK EXPLÍCITA: en modo plataforma-muteada (APK)
    // el watchdog no recupera NADA — la web es inaudible por diseño y el
    // sonido lo sostiene el servicio nativo. Guard explícito, no accidental:
    // si mañana alguien cambia recoverFade(), aquí no se vuelve a la ganancia.
    if (this.audio && this.audio._platformMuted) return;
    // La condición 'none' es silencio deliberado (control): el watchdog no
    // debe intentar "recuperar" una sesión que no tiene estímulo.
    if (this.isPlaying && this.audio && this.audio.ctx && this.audio._condition !== 'none' && !document.hidden) {
      // QA 2026-11-18 — confirmado en vivo (Honor/Magic OS): el contexto
      // puede quedar rebotando suspended/running durante ~20-30s tras un
      // play recién hecho (el OS revoca el audio focus repetidamente hasta
      // asentarse). Con el muestreo/umbral de reposo (500ms × 3 muestras =
      // 1.5s por ciclo) cada rebote deja ~1.5s de silencio antes de que
      // recoverFade() reaccione, y se repite seguido durante esa ventana —
      // se oye como "fade in y colapsa" en bucle. Una ventana corta tras el
      // play reacciona más rápido (150ms × 1 muestra) sin tocar la detección
      // en reposo, que debe seguir siendo conservadora para no pelear con
      // caídas de RMS momentáneas normales (ver evaluateAudioHealth).
      const sinceStart = this.audio._startedAt ? now - this.audio._startedAt : Infinity;
      const inStartupWindow = sinceStart < 30000;
      const checkInterval = inStartupWindow ? 150 : 500;
      if (now < this._nextAudioCheck) return;
      this._nextAudioCheck = now + checkInterval;
      // La restauración del primer plano ya se encarga de la recuperación.
      const rg = window.__restoreGate;
      if (rg) {
        const s = rg.summary();
        const justRestored =
          s.state === 'RESTORING' || (s.state === 'SETTLED' && s.settledAgoMs != null && s.settledAgoMs < rg.settleMs);
        if (justRestored) return;
      }
      const gain = this.audio.masterGain?.gain.value ?? 0;
      const rms = this.audio.getRms();
      const health = evaluateAudioHealth({
        isPlaying: this.isPlaying,
        ctxState: this.audio.ctx.state,
        gain,
        rms,
        prevHealth: this._audioHealth,
        threshold: inStartupWindow ? 1 : undefined,
      });
      // El analizador está antes del transporte. Señal presente con un
      // reloj MediaStream detenido requiere recuperar la salida, no el grafo.
      const hasSignal = this.audio.isPlaying && gain > 0.02 && rms > 0.003;
      if (this.audio.transport?.checkPlaybackProgress?.(hasSignal)) {
        console.warn('[SimulationEngine] Transporte MediaStream detenido: usando salida directa.');
      }
      this._audioHealth = health.health;
      if (health.action !== 'none') {
        window.__interferenceLogPush?.('recuperación', health.action + ' · contexto ' + this.audio.ctx.state);
        // recoverFade: baja la ganancia al piso, reanuda el contexto y sube
        // con rampa. Reanudar a plena ganancia en mitad de un ciclo sonaba
        // a clic/pop (la "interferencia" al volver al celular).
        console.warn(
          `[SimulationEngine] ${health.action === 'resume' ? 'AudioContext suspendido con sesión activa' : 'Sesión en play sin señal de audio'} — recuperando sin clics.`,
        );
        // La recuperación de la salida conserva la afinación en curso.
        this.audio.recoverFade(this.audio._volume ?? 0.6, 0.8);
      }
    }
  }
}
