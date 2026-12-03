import { useEffect, useState } from "react";
import { skyAt } from "../data/daylight";

function previewDate() {
  if (!import.meta.env.DEV) return null;
  const params = new URLSearchParams(window.location.search);
  const time = params.get("sky");
  if (time && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time)) {
    const date = new Date(time + "+05:30");
    if (Number.isFinite(date.getTime())) return date;
  }
  const presets = { morning: "07:00", afternoon: "13:00", evening: "18:00", night: "23:00" };
  const preset = params.get("time");
  if (Object.hasOwn(presets, preset)) {
    const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata", dateStyle: "short" }).format(new Date());
    return new Date(day + "T" + presets[preset] + "+05:30");
  }
  return null;
}

export default function useDaylight() {
  const [sky, setSky] = useState(() => skyAt(previewDate() ?? new Date()));
  useEffect(() => {
    if (previewDate()) return;
    const refresh = () => {
      if (!document.hidden) setSky(skyAt(new Date()));
    };
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return sky;
}
