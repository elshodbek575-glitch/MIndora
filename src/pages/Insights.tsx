import { ArrowUpRight, Brain, ChartLine, Clock, Lightbulb, Target, TrendingUp } from "lucide-react";
import { useState } from "react";
import { FocusHourChart, StudyActivityChart, SubjectPerformanceChart, CategoryDonut, TermTrendChart } from "@/components/charts/Charts";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader, StatTile } from "@/components/ui/Misc";
import { Progress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { formatDate } from "@/utils/format";

export function InsightsPage() {
  const { goals, subjects, analytics, profile, mode } = useStudentOs();
  const [studyRange, setStudyRange] = useState("week");
  const insights = analytics.insights;
  const studySplit = analytics.studySplit;
  const totalStudy = Math.round(studySplit.reduce((total, entry) => total + entry.value, 0) * 10) / 10;
  const averageGoal = goals.length ? Math.round(goals.reduce((total, goal) => total + goal.progress, 0) / goals.length) : 0;
  const studyData =
    studyRange === "week"
      ? analytics.weeklyStudy
      : analytics.monthlyStudy.map((entry) => ({ day: entry.week, hours: entry.hours, target: 18 }));

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="What your data is telling you"
        description="Patterns across your grades, study habits and goals — with recommendations you can act on this week."
        actions={<Badge tone="outline" className="normal-case tracking-normal text-ink-400">Calculated from your records</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Academic average" value={profile?.academicAverage || 0} suffix="%" icon={ChartLine} hint={`${subjects.length} subject${subjects.length === 1 ? "" : "s"}`} />
        <StatTile label="Study efficiency" value={insights.studyEfficiency} suffix="%" icon={TrendingUp} tone="success" hint="From session focus ratings" />
        <StatTile label="Consistency" value={insights.consistency} suffix="%" icon={Clock} tone="info" hint="Days with a study block this week" />
        <StatTile label="Goal progress" value={averageGoal} suffix="%" icon={Target} tone="brand" hint={`${goals.filter((goal) => goal.status !== "completed").length} active goals`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Academic performance"
            description="Term-by-term average against your target trajectory."
            icon={<ChartLine className="h-4 w-4" />}
            action={
              <Badge tone="brand" className="normal-case tracking-normal">
                {analytics.termTrend.length ? `${analytics.termTrend.length} term${analytics.termTrend.length === 1 ? "" : "s"} tracked` : "No graded terms yet"}
              </Badge>
            }
          />
          <div className="px-2 py-3 sm:px-4">
            {analytics.termTrend.length ? (
              <TermTrendChart data={analytics.termTrend} height={240} />
            ) : (
              <p className="px-4 py-16 text-center text-[12.5px] text-ink-400">
                Grade an assessment to start the term trend.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Study activity"
            description="Time invested in focused study."
            action={
              <Tabs
                variant="pill"
                ariaLabel="Study range"
                value={studyRange}
                onChange={setStudyRange}
                items={[
                  { id: "week", label: "Week" },
                  { id: "month", label: "Month" },
                ]}
              />
            }
          />
          <div className="px-4 py-3">
            <StudyActivityChart data={studyData} height={240} />
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Focus by time of day" description="When your concentration peaks." icon={<Brain className="h-4 w-4" />} />
          <div className="px-3 py-3">
            {insights.focusByHour.length ? (
              <FocusHourChart data={insights.focusByHour} />
            ) : (
              <p className="px-3 py-16 text-center text-[12px] text-ink-400">
                Add focus ratings to your study sessions to see this chart.
              </p>
            )}
          </div>
          <div className="border-t border-line px-5 py-3 text-[11.5px] text-ink-500">
            Best window: <span className="font-semibold text-ink-900">{insights.bestStudyWindow}</span> · avg session{" "}
            {insights.averageSessionLength} min
          </div>
        </Card>

        <Card>
          <CardHeader title="Study split" description={`${totalStudy.toFixed(1)}h across subjects.`} />
          <div className="px-3 pt-2">
            {studySplit.length ? (
            <CategoryDonut data={studySplit} height={200} />
            ) : (
              <p className="px-3 py-16 text-center text-[12px] text-ink-400">
                Log study sessions with a subject to see where your time goes.
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line px-5 py-3">
            {studySplit.map((entry) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-[11px] text-ink-500">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
                <span className="truncate">{entry.name}</span>
                <span className="ml-auto tabular-nums text-ink-700">{entry.value}h</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Goal progress" description="Measured from completed milestones." icon={<Target className="h-4 w-4" />} />
          <div className="space-y-3.5 p-5">
            {goals.slice(0, 4).map((goal) => (
              <div key={goal.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="truncate text-ink-600">{goal.title}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-ink-900">{goal.progress}%</span>
                </div>
                <Progress value={goal.progress} size="sm" tone={goal.progress >= 75 ? "success" : "brand"} label={goal.title} />
                <p className="mt-1 text-[10.5px] text-ink-400">Target {formatDate(goal.targetDate, "MMM yyyy")}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Subject performance"
            description="Where the average is strong, and where the grade risk sits."
            action={<Badge tone="warning" className="normal-case tracking-normal">Physics below target</Badge>}
          />
          <div className="px-2 py-3 sm:px-4">
            <SubjectPerformanceChart data={analytics.subjectPerformance} height={250} horizontal />
          </div>
        </Card>

        <Card>
          <CardHeader title="Recommendations" description="Highest-leverage changes." icon={<Lightbulb className="h-4 w-4" />} />
          <ul className="divide-y divide-line">
            {insights.improvementNotes.map((note, index) => (
              <li key={note.id} className="flex gap-3 px-5 py-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-50 text-[11px] font-bold text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-ink-900">{note.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-5 text-ink-500">{note.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-line px-5 py-3">
            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-600 dark:text-brand-300">
              Recommendations are demo heuristics <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="How this works" description="Transparency about the numbers on this page." />
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          {[
                            { title: mode === "firebase" ? "Live records" : "Demo dataset", detail: mode === "firebase" ? "Charts are calculated from your Firebase records: subjects, assessments, study sessions and milestones." : "Charts read from the local sample dataset because Firebase is not configured." },
            { title: "Goal progress", detail: "Progress is recalculated from completed milestones by a database trigger, not typed in by hand." },
            { title: "Empty states", detail: "Missing data shows an explanation instead of a fabricated percentage." },
          ].map((entry) => (
            <div key={entry.title} className="rounded-lg border border-line p-3.5">
              <p className="text-[12px] font-semibold text-ink-900">{entry.title}</p>
              <p className="mt-1 text-[11.5px] leading-5 text-ink-500">{entry.detail}</p>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
