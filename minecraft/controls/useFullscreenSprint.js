import { useEffect, useRef, useState } from "react";

export default function useFullscreenSprint(root, scene, controller, enabled) {
  const [status, setStatus] = useState("idle");
  const session = useRef(null);
  const supported = document.fullscreenEnabled && typeof navigator.keyboard?.lock === "function";

  useEffect(() => {
    if (!enabled || !supported) return;
    const current = { element: root.current, pending: false };
    session.current = current;
    setStatus("idle");

    function release() {
      if (!controller.fullscreenSprint) return;
      controller.fullscreenSprint = false;
      controller.keys.clear();
      navigator.keyboard.unlock();
    }

    function fullscreenChanged() {
      if (document.fullscreenElement === current.element) return;
      release();
      setStatus(previous => previous === "active" ? "idle" : previous);
    }

    document.addEventListener("fullscreenchange", fullscreenChanged);
    return () => {
      session.current = null;
      document.removeEventListener("fullscreenchange", fullscreenChanged);
      release();
      if (document.fullscreenElement === current.element) document.exitFullscreen().catch(() => {});
    };
  }, [controller, enabled, root, supported]);

  async function toggle() {
    const current = session.current;
    if (!current || current.pending) return;
    const { element } = current;
    if (document.fullscreenElement === element) {
      await document.exitFullscreen().catch(() => {});
      return;
    }

    current.pending = true;
    setStatus("starting");
    try {
      await element.requestFullscreen();
      if (session.current !== current) {
        if (document.fullscreenElement === element) await document.exitFullscreen();
        return;
      }
      // Capture the close-tab shortcut without taking over Escape or the other browser keys.
      await navigator.keyboard.lock(["KeyW"]);
      if (session.current !== current || document.fullscreenElement !== element) {
        navigator.keyboard.unlock();
        if (session.current === current) setStatus("idle");
        return;
      }
      controller.fullscreenSprint = true;
      controller.keys.clear();
      scene.current?.querySelector("canvas")?.focus({ preventScroll: true });
      setStatus("active");
    } catch {
      if (session.current !== current) return;
      if (document.fullscreenElement === element) await document.exitFullscreen().catch(() => {});
      if (session.current === current) setStatus("unavailable");
    } finally {
      current.pending = false;
    }
  }

  return { supported, status, toggle };
}
