import { useCallback, useEffect, useRef, useState } from "react";
import { recordSource } from "../data/exhibitLayout";
import { records } from "../data/records";

function createDeckAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  const context = new Context();
  const player = new Audio();
  player.loop = true;
  const source = context.createMediaElementSource(player);
  const gain = context.createGain();
  const speaker = context.createPanner();
  speaker.panningModel = "HRTF";
  speaker.distanceModel = "linear";
  speaker.refDistance = 2.5;
  speaker.maxDistance = 13;
  speaker.positionX.value = recordSource[0];
  speaker.positionY.value = recordSource[1];
  speaker.positionZ.value = recordSource[2];
  source.connect(gain).connect(speaker).connect(context.destination);

  const listener = context.listener;
  function listen(position, forward, up) {
    listener.positionX.value = position.x;
    listener.positionY.value = position.y;
    listener.positionZ.value = position.z;
    listener.forwardX.value = forward.x;
    listener.forwardY.value = forward.y;
    listener.forwardZ.value = forward.z;
    listener.upX.value = up.x;
    listener.upY.value = up.y;
    listener.upZ.value = up.z;
  }
  function dispose() {
    player.pause();
    player.removeAttribute("src");
    player.load();
    context.close().catch(() => {});
  }
  return { player, context, gain: gain.gain, listen, dispose };
}

export default function useRecordPlayer(controller, exploring) {
  const audio = useRef(null);
  const selected = useRef(0);
  const request = useRef(0);
  const loaded = useRef(0);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState(false);
  const [error, setError] = useState(false);

  const select = useCallback(async (next) => {
    // Walking out of range disables the controls, never the music.
    if (!exploring || !near || !records[next]) return;
    const url = records[next].audio;
    if (!url) { setError(true); return; }
    const token = ++request.current;
    setError(false);
    try {
      // Start within the original key/click gesture. A new disc stays silent
      // until the animation puts it on the spindle.
      audio.current ??= createDeckAudio();
      controller.updateRecordListener = audio.current.listen;
      const { player, context, gain } = audio.current;
      if (next !== selected.current) {
        loaded.current = null;
        selected.current = next;
        setIndex(next);
      }
      gain.cancelScheduledValues(context.currentTime);
      gain.value = loaded.current === next ? 0.38 : 0;
      if (player.getAttribute("src") !== url) player.src = url;
      await Promise.all([context.resume(), player.play()]);
      if (request.current === token) setPlaying(true);
    } catch {
      if (request.current !== token) return;
      setPlaying(false);
      setError(true);
    }
  }, [controller, exploring, near]);

  const play = useCallback(() => select(selected.current), [select]);

  const land = useCallback((disc) => {
    if (disc !== selected.current || loaded.current === disc) return;
    loaded.current = disc;
    if (!audio.current) return;
    const { player, context, gain } = audio.current;
    if (player.readyState >= 1) player.currentTime = 0;
    gain.setTargetAtTime(0.38, context.currentTime, 0.018);
  }, []);

  useEffect(() => {
    controller.handleRecordKey = key => {
      if (key === "r") select((selected.current + 1) % records.length);
      else if (/^[1-4]$/.test(key)) select(Number(key) - 1);
    };
    return () => { controller.handleRecordKey = null; };
  }, [controller, select]);

  useEffect(() => {
    if (!exploring) {
      setPlaying(false);
      setError(false);
      return;
    }
    const visibility = () => {
      const context = audio.current?.context;
      if (context) (document.hidden ? context.suspend() : context.resume()).catch(() => {});
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      request.current++;
      controller.updateRecordListener = null;
      document.removeEventListener("visibilitychange", visibility);
      audio.current?.dispose();
      audio.current = null;
      loaded.current = selected.current;
    };
  }, [controller, exploring]);

  return { index, record: records[index], playing, near, setNear, error, select, play, land };
}
