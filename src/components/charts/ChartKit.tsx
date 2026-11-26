import { useEffect, useState } from "react";
import type { TooltipProps } from "recharts";

export const chartAxis = {
  tick: { fill: "#94A3B8", fontSize: 11 },
  axisLine: false,
  tickLine: false,
} as const;

export const chartGrid = "rgba(100, 116, 139, 0.16)";

export function useChartReady(delay = 420): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay]);
  return ready;
}

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid var(--line)",
  background: "var(--surface)",
  boxShadow: "0 16px 40px -20px rgba(17,24,39,0.35)",
  fontSize: 12,
  padding: "8px 10px",
  color: "var(--ink-900)",
} as const;

const labelStyle = {
  color: "var(--ink-500)",
  fontSize: 11,
  fontWeight: 600,
  marginBottom: 4,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
} as const;

const cursorStyle = { fill: "rgba(79, 70, 229, 0.06)" };

export function ChartTooltip(props: TooltipProps<number, string> & { unit?: string }) {
  const { active, payload, label, unit = "" } = props;
  if (!active || !payload?.length) return null;
  return (
    <div style={tooltipStyle}>
      <p style={labelStyle}>{label}</p>
      {payload.map((entry) => (
        <div key={`${entry.dataKey}`} className="flex items-center gap-2 py-0.5">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: entry.color ?? entry.payload?.color ?? "#4F46E5" }}
          />
          <span style={{ color: "var(--ink-500)" }}>{entry.name}</span>
          <span className="ml-auto font-semibold tabular-nums" style={{ color: "var(--ink-900)" }}>
            {typeof entry.value === "number" ? entry.value.toLocaleString() : entry.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

export const tooltipProps = {
  cursor: cursorStyle,
  content: <ChartTooltip />,
};

export const lineTooltipProps = {
  cursor: { stroke: "rgba(100,116,139,0.35)", strokeDasharray: "4 4" },
  content: <ChartTooltip />,
};
