import { useCallback, useEffect, useRef, useState } from "react";
import { records } from "../data/records";

export default function useRecordPlayer(controller, exploring) {
  const audio = useRef(null);
  const selected = useRef(0);
  const request = useRef(0);
  const loaded = useRef(0);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState(false);
  const [error, setError] = useState(false);

  const pause = useCallback(() => {
    request.current++;
    audio.current?.pause();
    setPlaying(false);
  }, []);

  const play = useCallback(() => {
    if (!near) return;
    const { audio: url } = records[selected.current];
    if (!url) return;
    if (!audio.current) {
      audio.current = new Audio();
      audio.current.loop = true;
    }
    const player = audio.current;
    player.volume = loaded.current === selected.current ? 0.38 : 0;
    if (player.getAttribute("src") !== url) player.src = url;
    const token = ++request.current;
    setError(false);
    player.play().then(
      () => {
        if (request.current === token) setPlaying(true);
      },
      () => {
        if (request.current !== token) return;
        setPlaying(false);
        setError(true);
      },
    );
  }, [near]);

  const select = useCallback(
    (next) => {
      if (!near || next === selected.current) return;
      const wasPlaying = audio.current && !audio.current.paused;
      pause();
      selected.current = next;
      loaded.current = null;
      setIndex(next);
      setError(false);
      if (wasPlaying) play();
    },
    [near, pause, play],
  );

  const land = useCallback((index) => {
    if (index !== selected.current || loaded.current === index) return;
    loaded.current = index;
    const player = audio.current;
    if (player && player.getAttribute("src") === records[index].audio) {
      if (player.readyState >= 1) player.currentTime = 0;
      player.volume = 0.38;
    }
  }, []);

  const toggle = useCallback(() => {
    if (audio.current && !audio.current.paused) pause();
    else play();
  }, [pause, play]);

  useEffect(() => {
    controller.handleRecordKey = (key) => {
      if (key === "e") toggle();
      else if (key === "r") select((selected.current + 1) % records.length);
      else select(Number(key) - 1);
    };
    return () => {
      controller.handleRecordKey = null;
    };
  }, [controller, select, toggle]);

  useEffect(() => {
    if (!exploring || !near) pause();
  }, [exploring, near, pause]);

  useEffect(() => {
    const hide = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      request.current++;
      audio.current?.pause();
      audio.current = null;
      document.removeEventListener("visibilitychange", hide);
    };
  }, [pause]);

  return { index, record: records[index], playing, near, setNear, error, select, toggle, land };
}
