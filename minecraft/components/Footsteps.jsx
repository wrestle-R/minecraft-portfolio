import { useCallback, useEffect, useRef, useState } from "react";

const preferenceKey = "minecraft-music-muted";

function savedMuted() {
  try {
    return localStorage.getItem(preferenceKey) === "true";
  } catch {
    return false;
  }
}

// Original one-shot sounds: a heel impact, then a quieter toe or snow crunch.
function makeStep(context, surface) {
  const snow = surface === "snow";
  const wood = surface === "wood";
  const duration = snow ? 0.2 : 0.16;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const data = buffer.getChannelData(0);
  let lowNoise = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / context.sampleRate;
    const noise = Math.random() * 2 - 1;
    lowNoise += (snow ? 0.24 : 0.1) * (noise - lowNoise);
    const heel = Math.exp(-t * (snow ? 27 : 43));
    const toe = t < 0.045 ? 0 : Math.exp(-(t - 0.045) * 50);
    const knock = Math.sin(2 * Math.PI * (wood ? 164 : 89) * t) * heel;
    const texture = snow ? lowNoise * (heel + toe) : lowNoise * heel + noise * toe * 0.12;
    const fade = Math.min(1, t * 500, (duration - t) * 160);
    data[i] = fade * (texture * 0.42 + knock * (snow ? 0.028 : wood ? 0.14 : 0.09));
  }
  return buffer;
}

export default function Footsteps({ controller }) {
  const [muted, setMuted] = useState(savedMuted);
  const audio = useRef(null);
  const buffers = useRef(new Map());
  const unlock = useCallback(() => {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || document.hidden) return;
    try {
      audio.current ??= new Context();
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
    controller.playStep = (x, z) => {
      const context = audio.current;
      if (document.hidden || context?.state !== "running") return;
      const surface = z >= 16 ? "snow" : z < 1 && Math.abs(x) < 1 ? "wood" : "stone";
      if (!buffers.current.has(surface)) buffers.current.set(surface, makeStep(context, surface));
      const source = context.createBufferSource();
      source.buffer = buffers.current.get(surface);
      source.playbackRate.value = 0.90 + Math.random() * 0.2;
      source.connect(context.destination);
      source.onended = () => source.disconnect();
      source.start();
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
