import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameState } from './game';

export type GameSound = 'place' | 'wave' | 'arrival' | 'stop' | 'between' | 'won' | 'lost';

const notes: Record<GameSound, readonly number[]> = {
  place: [440, 660],
  wave: [330, 440, 660],
  arrival: [180, 120],
  stop: [280],
  between: [440, 550],
  won: [440, 550, 660, 880],
  lost: [330, 260, 180],
};

export function gameSounds(previous: GameState, next: GameState): GameSound[] {
  if (previous.eventId !== next.eventId || previous.mode !== next.mode || next.wave < previous.wave
    || (next.phase === 'preparation' && previous.phase !== 'preparation')) return [];
  if (previous.phase !== next.phase) {
    if (next.phase === 'running') return ['wave'];
    if (next.phase === 'won') return ['won'];
    if (next.phase === 'lost') return ['lost'];
    if (next.phase === 'between-waves') return ['between'];
  }
  const sounds: GameSound[] = [];
  if (next.arrived > previous.arrived) sounds.push('arrival');
  if (next.stopped > previous.stopped) sounds.push('stop');
  return sounds;
}

export default function useGameAudio() {
  const context = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const playing = useRef(new Set<OscillatorNode>());
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.35);
  const [error, setError] = useState<string | null>(null);
  const stop = useCallback(() => {
    for (const oscillator of playing.current) oscillator.stop();
    playing.current.clear();
  }, []);

  useEffect(() => () => {
    const audio = context.current;
    if (audio && audio.state !== 'closed') {
      void audio.close().catch((cause: unknown) => console.error('No se pudo cerrar el audio.', cause));
    }
  }, []);

  const activate = async () => {
    try {
      if (typeof AudioContext === 'undefined') throw new Error('El navegador no admite Web Audio.');
      if (!context.current) {
        const audio = new AudioContext();
        const gain = audio.createGain();
        gain.gain.value = 0;
        gain.connect(audio.destination);
        context.current = audio;
        master.current = gain;
      }
      await context.current.resume();
      if (context.current.state !== 'running') throw new Error('El navegador no habilitó el audio.');
      master.current!.gain.setTargetAtTime(volume, context.current.currentTime, 0.015);
      setMuted(false);
      setError(null);
    } catch (cause) {
      console.error('No se pudo activar el sonido.', cause);
      setError('No se pudo activar el sonido. Podés continuar en silencio y volver a intentarlo desde el botón.');
    }
  };

  const silence = () => {
    stop();
    if (context.current && master.current) master.current.gain.setValueAtTime(0, context.current.currentTime);
    setMuted(true);
  };

  const changeVolume = (value: number) => {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      console.error('Volumen de audio inválido.', value);
      setError('El volumen debe estar entre 0 y 100%.');
      return;
    }
    setVolume(value);
    if (!muted && context.current && master.current) {
      master.current.gain.setTargetAtTime(value, context.current.currentTime, 0.015);
    }
  };

  const play = useCallback((sound: GameSound) => {
    const audio = context.current;
    const output = master.current;
    if (muted) return;
    if (!audio || !output || audio.state !== 'running') {
      console.error('La reproducción de audio fue interrumpida.', audio?.state);
      setMuted(true);
      setError('El sonido fue interrumpido. Volvé a activarlo desde el botón cuando el navegador esté disponible.');
      return;
    }
    const start = audio.currentTime;
    notes[sound].forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      const at = start + index * 0.075;
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(0.12, at + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
      oscillator.connect(envelope);
      envelope.connect(output);
      playing.current.add(oscillator);
      oscillator.start(at);
      oscillator.stop(at + 0.1);
      oscillator.onended = () => {
        playing.current.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
    });
  }, [muted]);

  return { muted, volume, error, activate, silence, changeVolume, play, stop };
}
