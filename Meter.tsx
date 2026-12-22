import type { CSSProperties } from "react";
export default function Meter({
  value,
  max,
  label,
  countdown = false,
  paused = false,
}: {
  value: number;
  max: number;
  label: string;
  countdown?: boolean;
  paused?: boolean;
}) {
  const fraction = Math.min(1, Math.max(0, value / Math.max(1, max)));
  return (
    <div
      className={"smoothMeter" + (countdown ? " countdown" : "")}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      style={
        {
          "--duration": max + "s",
          "--offset": (fraction - 1) * 100 + "%",
        } as CSSProperties
      }
    >
      <div
        className="meterFill"
        style={{ animationPlayState: paused ? "paused" : "running" }}
      />
    </div>
  );
}
