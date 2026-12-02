import { useCallback, useEffect, useRef, useState } from "react";

import { footstepSurface, stepSounds } from "../data/footsteps.js";

const preferenceKey = "minecraft-music-muted";

function savedMuted() {
  try {
    return localStorage.getItem(preferenceKey) === "true";
  } catch {
    return false;
  }
}

const recordings = new Set(Object.values(stepSounds).map(sound => sound.sample));

async function loadStep(context, name) {
  const response = await fetch(`${import.meta.env.BASE_URL}audio/steps/${name}.mp3`);
  if (!response.ok) throw new Error("Footstep unavailable");
  return context.decodeAudioData(await response.arrayBuffer());
}

function playSample(context, buffer, rate, volume, cutoff, delay = 0) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  filter.Q.value = 0.5;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  source.start(context.currentTime + delay);
}

export default function Footsteps({ controller }) {
  const [muted, setMuted] = useState(savedMuted);
  const audio = useRef(null);
  const buffers = useRef(new Map());
  const nextFoot = useRef(1);
  const unlock = useCallback(() => {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || document.hidden) return;
    try {
      audio.current ??= new Context();
      const context = audio.current;
      const cache = buffers.current;
      for (const surface of recordings) {
        for (const foot of [1, 2]) {
          const name = `${surface}-${foot}`;
          if (cache.has(name)) continue;
          cache.set(name, null);
          loadStep(context, name).then(buffer => cache.set(name, buffer))
            .catch(() => cache.delete(name));
        }
      }
      if (audio.current.state !== "running") audio.current.resume().catch(() => {});
    } catch { /* The tour also works without audio output. */ }
  }, []);

  useEffect(() => {
    if (muted) {
      audio.current?.suspend().catch(() => {});
      return;
    }
    const visibility = () => {
      if (document.hidden) audio.current?.suspend().catch(() => {});
    };
    const activate = (event) => {
      if (!event.target.closest?.(".mc-music")) unlock();
    };
    controller.playStep = (x, z, landing = false) => {
      const context = audio.current;
      if (document.hidden || context?.state !== "running") return;
      const { sample: recording, pitch, volume, cutoff } = stepSounds[footstepSurface(x, z)];
      const foot = nextFoot.current;
      const sample = buffers.current.get(`${recording}-${foot}`);
      if (!sample) return;
      nextFoot.current = 3 - foot;
      if (landing) {
        playSample(context, sample, pitch * 0.84, volume, cutoff * 0.4);
        const otherFoot = buffers.current.get(`${recording}-${3 - foot}`);
        if (otherFoot) playSample(context, otherFoot, pitch * 0.92, volume * 0.4, cutoff * 0.55, 0.045);
      } else {
        playSample(context, sample, pitch * (0.96 + Math.random() * 0.08), volume, cutoff);
      }
    };
    window.addEventListener("keydown", activate, true);
    window.addEventListener("pointerdown", activate, true);
    window.addEventListener("pointerup", activate, true);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      controller.playStep = null;
      window.removeEventListener("keydown", activate, true);
      window.removeEventListener("pointerdown", activate, true);
      window.removeEventListener("pointerup", activate, true);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [controller, muted, unlock]);

  useEffect(() => () => {
    audio.current?.close().catch(() => {});
    audio.current = null;
    buffers.current.clear();
  }, []);

  function toggle() {
    if (muted) unlock();
    setMuted(!muted);
    try { localStorage.setItem(preferenceKey, String(!muted)); } catch { /* Optional preference. */ }
  }

  const label = muted ? "Enable footsteps" : "Mute footsteps";
  return (
    <button className="mc-music" onClick={toggle} aria-label={label} aria-pressed={!muted} title={label}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        {!muted ? (
          <>
            <path d="M15 8a6 6 0 0 1 0 8" />
            <path d="M18 5a10 10 0 0 1 0 14" />
          </>
        ) : (
          <path d="m16 9 6 6m0-6-6 6" />
        )}
      </svg>
    </button>
  );
}
