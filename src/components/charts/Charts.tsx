import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Skeleton } from "@/components/ui/Misc";
import { chartAxis, chartGrid, lineTooltipProps, tooltipProps, useChartReady } from "./ChartKit";

function ChartSkeleton({ height }: { height: number }) {
  return (
    <div className="flex w-full flex-col justify-end gap-2.5 px-1 pt-2" style={{ height }}>
      <div className="flex flex-1 items-end gap-2">
        {[42, 66, 52, 84, 60, 92, 72].map((value, index) => (
          <Skeleton key={index} className="w-full" style={{ height: `${value}%` }} />
        ))}
      </div>
      <Skeleton className="h-3 w-full" />
    </div>
  );
}

export function StudyActivityChart({
  data,
  height = 240,
}: {
  data: { day: string; hours: number; target: number }[];
  height?: number;
}) {
  const ready = useChartReady();
  if (!ready) return <ChartSkeleton height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="studyFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4F46E5" stopOpacity={0.24} />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 5" stroke={chartGrid} vertical={false} />
        <XAxis dataKey="day" {...chartAxis} dy={6} />
        <YAxis {...chartAxis} width={42} tickFormatter={(value: number) => `${value}h`} />
        <Tooltip {...lineTooltipProps} />
        <Area
          type="monotone"
          dataKey="target"
          name="Target"
          stroke="#94A3B8"
          strokeDasharray="4 4"
          strokeWidth={1.5}
          fill="transparent"
          animationDuration={650}
        />
        <Area
          type="monotone"
          dataKey="hours"
          name="Study hours"
          stroke="#4F46E5"
          strokeWidth={2.2}
          fill="url(#studyFill)"
          dot={{ r: 3, fill: "#fff", stroke: "#4F46E5", strokeWidth: 2 }}
          activeDot={{ r: 5 }}
          animationDuration={700}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SubjectPerformanceChart({
  data,
  height = 240,
  horizontal = false,
}: {
  data: { subject: string; score: number; target?: number; color?: string }[];
  height?: number;
  horizontal?: boolean;
}) {
  const ready = useChartReady(500);
  if (!ready) return <ChartSkeleton height={height} />;
  if (horizontal) {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 5" stroke={chartGrid} horizontal={false} />
          <XAxis type="number" domain={[0, 100]} {...chartAxis} tickFormatter={(v: number) => `${v}`} />
          <YAxis type="category" dataKey="subject" {...chartAxis} width={78} />
          <Tooltip {...tooltipProps} />
          <Bar dataKey="score" name="Score" radius={[0, 4, 4, 0]} barSize={14} animationDuration={650}>
            {data.map((entry) => (
              <Cell key={entry.subject} fill={entry.color ?? "#4F46E5"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barGap={4}>
        <CartesianGrid strokeDasharray="3 5" stroke={chartGrid} vertical={false} />
        <XAxis dataKey="subject" {...chartAxis} dy={6} interval={0} tick={{ fill: "#94A3B8", fontSize: 10.5 }} />
        <YAxis domain={[60, 100]} {...chartAxis} tickFormatter={(value: number) => `${value}%`} width={44} />
        <Tooltip {...tooltipProps} />
        <Bar dataKey="target" name="Target" fill="#E2E8F0" radius={[4, 4, 0, 0]} barSize={16} animationDuration={500} />
        <Bar dataKey="score" name="Average" radius={[4, 4, 0, 0]} barSize={16} animationDuration={650}>
          {data.map((entry) => (
            <Cell key={entry.subject} fill={entry.color ?? "#4F46E5"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TermTrendChart({
  data,
  height = 210,
}: {
  data: { term: string; average: number; target: number }[];
  height?: number;
}) {
  const ready = useChartReady(460);
  if (!ready) return <ChartSkeleton height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 5" stroke={chartGrid} vertical={false} />
        <XAxis dataKey="term" {...chartAxis} dy={6} />
        <YAxis domain={[80, 100]} {...chartAxis} width={42} tickFormatter={(v: number) => `${v}%`} />
        <Tooltip {...lineTooltipProps} />
        <Line
          type="monotone"
          dataKey="target"
          name="Target"
          stroke="#CBD5E1"
          strokeWidth={1.5}
          strokeDasharray="4 4"
          dot={false}
          animationDuration={600}
        />
        <Line
          type="monotone"
          dataKey="average"
          name="Average"
          stroke="#4F46E5"
          strokeWidth={2.2}
          dot={{ r: 3, fill: "#fff", stroke: "#4F46E5", strokeWidth: 2 }}
          activeDot={{ r: 5 }}
          animationDuration={700}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SkillRadarChart({
  data,
  height = 250,
}: {
  data: { area: string; score: number; target: number }[];
  height?: number;
}) {
  const ready = useChartReady(500);
  if (!ready) return <ChartSkeleton height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={chartGrid} />
        <PolarAngleAxis dataKey="area" tick={{ fill: "#94A3B8", fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip {...tooltipProps} />
        <Radar
          name="Target"
          dataKey="target"
          stroke="#CBD5E1"
          fill="#CBD5E1"
          fillOpacity={0.16}
          animationDuration={600}
        />
        <Radar
          name="Current"
          dataKey="score"
          stroke="#4F46E5"
          fill="#4F46E5"
          fillOpacity={0.22}
          animationDuration={700}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function CategoryDonut({
  data,
  height = 220,
}: {
  data: { name: string; value: number; color: string }[];
  height?: number;
}) {
  const ready = useChartReady(440);
  if (!ready) return <ChartSkeleton height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="62%"
          outerRadius="88%"
          paddingAngle={2}
          strokeWidth={2}
          stroke="var(--surface)"
          animationDuration={650}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip {...tooltipProps} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function FocusHourChart({
  data,
  height = 210,
}: {
  data: { hour: string; focus: number }[];
  height?: number;
}) {
  const ready = useChartReady(430);
  if (!ready) return <ChartSkeleton height={height} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 5" stroke={chartGrid} vertical={false} />
        <XAxis dataKey="hour" {...chartAxis} dy={6} tickFormatter={(v: string) => `${v}:00`} />
        <YAxis domain={[0, 100]} {...chartAxis} width={40} tickFormatter={(v: number) => `${v}%`} />
        <Tooltip {...tooltipProps} />
        <Bar dataKey="focus" name="Focus" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={22} animationDuration={650} />
      </BarChart>
    </ResponsiveContainer>
  );
}
