export default function SkyClock({ sky }) {
  return (
    <time className="mc-sky-clock" data-period={sky.period} dateTime={sky.date.toISOString()} title="Bengaluru time (IST)">
      {sky.time}
    </time>
  );
}
