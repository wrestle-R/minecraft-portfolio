export default function SkyClock({ sky }) {
  const solar = sky.sun.altitude >= 0 || sky.period === "dawn" || sky.period === "dusk";
  const body = solar ? sky.sun : sky.moon;
  const kind = solar ? "sun" : body.altitude >= 0 ? "moon" : "star";
  const reading = kind === "star" ? "Night sky" : `${solar ? "Sun" : "Moon"} · ${body.bearing}`;
  return (
    <div className="mc-sky-clock" data-period={sky.period} title="Bengaluru sky · India Standard Time. East is left and west is right from spawn.">
      <span className="mc-sky-icon" data-body={kind} aria-hidden="true" />
      <div>
        <span className="mc-sky-reading">{reading}</span>
        <time dateTime={sky.date.toISOString()}>{sky.time} IST</time>
      </div>
    </div>
  );
}
