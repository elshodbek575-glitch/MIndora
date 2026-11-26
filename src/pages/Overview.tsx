import { format } from "date-fns";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { StudyActivityChart, SubjectPerformanceChart } from "@/components/charts/Charts";
import { TaskModal } from "@/components/shared/TaskModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DemoBadge, EmptyState, PageHeader, StatTile } from "@/components/ui/Misc";
import { Progress } from "@/components/ui/Progress";
import { TaskRow } from "@/components/shared/TaskRow";
import { AssessmentStatusBadge, SubjectLabel } from "@/components/shared/StatusBadges";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { cn } from "@/utils/cn";
import { formatDate, greeting, relativeDue } from "@/utils/format";

const nextStepIcons = {
  target: Target,
  clock: Clock,
  trend: TrendingUp,
  goal: Target,
} as const;

export function OverviewPage() {
  const {
    tasks,
    goals,
    profile,
    subjects,
    assessments,
    activities,
    achievements,
    analytics,
    recommendations,
    subjectById,
    todaySchedule,
    mode,
  } = useStudentOs();
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  if (!profile) return null;

  const pendingTasks = tasks.filter((task) => !task.completed).slice(0, 4);
  const upcoming = assessments
    .filter((assessment) => assessment.status !== "graded")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);
  const activeGoals = goals.filter((goal) => goal.status === "active").slice(0, 3);
  const totalActivityHours = Math.round(activities.reduce((total, activity) => total + activity.hours, 0));
  const studyHoursThisWeek = analytics.totals.studyHoursWeek;
  const completedToday = tasks.filter((task) => task.completed).length;
  const nextStep = recommendations[0];

  return (
    <>
      <PageHeader
        eyebrow={format(new Date(), "EEEE, d MMMM yyyy")}
        title={`${greeting()}, ${profile.firstName}`}
        description="Here is your academic picture for today — assessments, study plan and the next actions that matter most."
        actions={
          <>
            <Link
              to="/planner"
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink-700 transition hover:border-line-strong hover:bg-surface-muted"
            >
              <CalendarClock className="h-4 w-4" /> Open planner
            </Link>
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setTaskModalOpen(true)}>
              Add task
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="relative overflow-hidden border-navy-800/60 bg-navy-900 text-white xl:col-span-2">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
              maskImage: "radial-gradient(ellipse at 85% 10%, black, transparent 72%)",
              WebkitMaskImage: "radial-gradient(ellipse at 85% 10%, black, transparent 72%)",
            }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6 p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-slate-300">
                <Flame className="h-3.5 w-3.5 text-amber-300" />{" "}
                {analytics.totals.streakDays > 0
                  ? `Day ${analytics.totals.streakDays} of your study streak`
                  : "Start your study streak today"}
              </span>
              <h2 className="mt-3 text-[20px] font-semibold tracking-[-0.02em] text-white sm:text-[22px]">
                {studyHoursThisWeek > 0
                  ? `${studyHoursThisWeek.toFixed(1)} focused hours logged this week.`
                  : "Your workspace is ready for the first study session."}
              </h2>
              <p className="mt-1.5 max-w-md text-[13px] leading-6 text-slate-400">
                {nextStep
                  ? nextStep.detail
                  : "Add a subject, then plan your first task to start building real analytics."}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link
                  to="/exams"
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3.5 text-[13px] font-semibold text-navy-900 transition hover:bg-slate-100 active:scale-[0.985]"
                >
                  <BookOpenCheck className="h-4 w-4" /> Start revision
                </Link>
                <Link
                  to="/insights"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 px-3.5 text-[13px] font-medium text-slate-200 transition hover:bg-white/[0.07]"
                >
                  View insights <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-3 gap-3 lg:gap-2">
              {[
                { label: "Average", value: profile.academicAverage ? `${profile.academicAverage}%` : "—" },
                { label: "GPA", value: profile.gpa ? profile.gpa.toFixed(2) : "—" },
                { label: "Consistency", value: `${analytics.insights.consistency}%` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-3 text-center lg:min-w-[88px]"
                >
                  <p className="text-[18px] font-semibold tabular-nums leading-none text-white">{stat.value}</p>
                  <p className="mt-1.5 text-[10.5px] uppercase tracking-[0.08em] text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
              Student profile
            </p>
            {mode === "demo" ? <DemoBadge label="Demo profile" /> : null}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #4F46E5 0%, #1e293b 135%)" }}
              aria-hidden="true"
            >
              AM
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-ink-900">{profile.name}</p>
              <p className="truncate text-[12px] text-ink-500">{profile.program || "Programme not set"}</p>
              <p className="truncate text-[11.5px] text-ink-400">{profile.school || "School not set"}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-[12px]">
            <div>
              <p className="text-ink-400">Student ID</p>
              <p className="mt-0.5 truncate font-semibold text-ink-900">{profile.studentId || "—"}</p>
            </div>
            <div>
              <p className="text-ink-400">Member since</p>
              <p className="mt-0.5 truncate font-medium text-ink-900">{profile.joined || "—"}</p>
            </div>
            <div>
              <p className="text-ink-400">Subjects</p>
              <p className="mt-0.5 font-semibold text-ink-900">{subjects.length} enrolled</p>
            </div>
            <div>
              <p className="text-ink-400">Completed today</p>
              <p className="mt-0.5 font-semibold text-ink-900">
                {completedToday} task{completedToday === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <Link
            to="/settings"
            className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600 transition hover:text-brand-700 dark:text-brand-300"
          >
            View full profile <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Academic average"
          value={profile.academicAverage}
          suffix="%"
          icon={GraduationCap}
          hint={`Across ${subjects.length} subject${subjects.length === 1 ? "" : "s"}`}
        />
        <StatTile
          label="Upcoming assessments"
          value={upcoming.length}
          icon={CalendarClock}
          tone="warning"
          hint={upcoming[0] ? `Next: ${relativeDue(upcoming[0].dueDate)}` : "Nothing scheduled"}
        />
        <StatTile
          label="Pending assignments"
          value={tasks.filter((task) => !task.completed).length}
          icon={BookOpenCheck}
          tone="info"
          hint={`${tasks.filter((task) => task.priority === "high" && !task.completed).length} high priority`}
        />
        <StatTile
          label="Study this week"
          value={studyHoursThisWeek.toFixed(1)}
          suffix="h"
          icon={Clock}
          tone="success"
          hint="Focused session time this week"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Weekly study activity"
            description="Hours of focused study compared with your weekly target."
            action={
              <Badge tone="brand" className="normal-case tracking-normal">
                {studyHoursThisWeek.toFixed(1)}h logged
              </Badge>
            }
          />
          <div className="px-3 pb-3 pt-2 sm:px-4">
            <StudyActivityChart data={analytics.weeklyStudy} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Today's schedule"
            description={format(new Date(), "EEEE, d MMM")}
            action={
              <Link to="/planner" className="text-[12px] font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
                Planner
              </Link>
            }
          />
          <div className="px-5 py-4">
            {todaySchedule.length === 0 ? (
              <p className="mb-3 rounded-lg border border-dashed border-line px-3 py-6 text-center text-[12px] text-ink-400">
                No sessions scheduled for today. Study sessions you log will appear here.
              </p>
            ) : null}
            <ol className="relative space-y-4 border-l border-line pl-4">
              {todaySchedule.slice(0, 5).map((session) => {
                const subject = subjectById(session.subjectId);
                return (
                  <li key={session.id} className="relative">
                    <span
                      className="absolute -left-[21px] top-1 h-2 w-2 rounded-full ring-2 ring-surface"
                      style={{ background: subject.color }}
                      aria-hidden="true"
                    />
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12.5px] font-semibold text-ink-900">{session.title}</p>
                      <span className="shrink-0 text-[11px] font-medium tabular-nums text-ink-400">
                        {session.start}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-ink-400">
                      {session.start} – {session.end} · {session.type}
                    </p>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-2 text-[11.5px] text-ink-500">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-500" />
              Best focus window: {analytics.insights.bestStudyWindow}
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Pending assignments"
            description="Homework and study tasks that still need attention."
            action={
              <Button variant="ghost" size="sm" onClick={() => setTaskModalOpen(true)} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                Add
              </Button>
            }
          />
          {pendingTasks.length ? (
            <div>
              {pendingTasks.map((task) => (
                <TaskRow key={task.id} task={task} compact />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="Everything is done"
              description="No pending tasks. Add a new one to keep your week moving."
              action={<Button size="sm" onClick={() => setTaskModalOpen(true)}>Add task</Button>}
            />
          )}
          <div className="border-t border-line px-5 py-3">
            <Link to="/planner" className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600 dark:text-brand-300">
              View all tasks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Upcoming assessments"
            description="Weighted tasks and exams in the next three weeks."
            action={
              <Link to="/academics" className="text-[12px] font-semibold text-brand-600 dark:text-brand-300">
                All assessments
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {upcoming.map((assessment) => {
              const subject = subjectById(assessment.subjectId);
              return (
                <li key={assessment.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-surface-muted">
                    <span className="text-[13px] font-bold leading-none text-ink-900">
                      {formatDate(assessment.dueDate, "d")}
                    </span>
                    <span className="mt-0.5 text-[9px] font-semibold uppercase leading-none tracking-wide text-ink-400">
                      {formatDate(assessment.dueDate, "MMM")}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-ink-900">{assessment.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-400">
                      <SubjectLabel color={subject.color} name={subject.name} />
                      <span>· {assessment.type}</span>
                      <span>· {assessment.weighting}% weight</span>
                    </div>
                  </div>
                  <AssessmentStatusBadge status={assessment.status} />
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <section className="mt-6" aria-labelledby="next-steps-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="next-steps-heading" className="text-[16px] font-semibold tracking-[-0.01em] text-ink-900">
              Your next steps
            </h2>
            <p className="mt-0.5 text-[12.5px] text-ink-500">
              Recommended actions based on your deadlines, grades and goals.
            </p>
          </div>
          <Badge tone="outline" className="normal-case tracking-normal text-ink-400">
            Based on your records
          </Badge>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {recommendations.map((recommendation) => {
            const Icon = nextStepIcons[recommendation.icon as keyof typeof nextStepIcons] ?? Target;
            return (
              <Link
                key={recommendation.id}
                to={recommendation.to}
                className="group flex flex-col rounded-xl2 border border-line bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift dark:hover:border-brand-500/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <Badge tone={recommendation.priority === "High impact" ? "brand" : "neutral"} className="normal-case tracking-normal">
                    {recommendation.priority}
                  </Badge>
                </div>
                <p className="mt-3 text-[13px] font-semibold leading-5 text-ink-900">{recommendation.title}</p>
                <p className="mt-1 flex-1 text-[12px] leading-5 text-ink-500">{recommendation.detail}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600 dark:text-brand-300">
                  {recommendation.action}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Subject performance"
            description="Current average against your 90% target."
            action={
              <Link to="/academics" className="text-[12px] font-semibold text-brand-600 dark:text-brand-300">
                Academics
              </Link>
            }
          />
                        <div className="px-2 py-3 sm:px-4">
            <SubjectPerformanceChart data={analytics.subjectPerformance} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Active goals"
            description={`${activeGoals.length} goals in progress`}
            action={
              <Link to="/goals" className="text-[12px] font-semibold text-brand-600 dark:text-brand-300">
                Manage
              </Link>
            }
          />
          <div className="space-y-4 p-5">
            {activeGoals.map((goal) => (
              <div key={goal.id}>
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <p className="text-[12.5px] font-medium leading-5 text-ink-900">{goal.title}</p>
                  <span className="shrink-0 text-[11.5px] font-semibold tabular-nums text-ink-500">
                    {goal.progress}%
                  </span>
                </div>
                <Progress value={goal.progress} size="sm" tone={goal.progress > 60 ? "brand" : "warning"} label={goal.title} />
                <p className="mt-1.5 text-[11px] text-ink-400">
                  {goal.milestones.filter((milestone) => milestone.done).length} of {goal.milestones.length} milestones ·{" "}
                  {formatDate(goal.targetDate, "MMM yyyy")}
                </p>
              </div>
            ))}
            <Link
              to="/goals"
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-600 dark:text-brand-300"
            >
              <Plus className="h-3.5 w-3.5" /> Set a new goal
            </Link>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Extracurriculars"
            description={`${activities.length} activities · ${totalActivityHours} logged hours`}
            icon={<Trophy className="h-4 w-4" />}
            action={
              <Link to="/extracurriculars" className="text-[12px] font-semibold text-brand-600 dark:text-brand-300">
                View all
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {activities.slice(0, 3).map((activity) => (
              <li key={activity.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold uppercase",
                    activity.category === "Sport" && "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
                    activity.category === "Club" && "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300",
                    activity.category === "Competition" && "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
                    activity.category === "Volunteering" && "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
                  )}
                >
                  {activity.name.slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-ink-900">{activity.name}</p>
                  <p className="truncate text-[11.5px] text-ink-400">
                    {activity.role} · {activity.hours}h logged
                  </p>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-ink-500">{activity.nextMeeting}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Recent achievements"
            description="Awards and recognitions this term."
            icon={<Award className="h-4 w-4" />}
            action={
              <Link to="/portfolio" className="text-[12px] font-semibold text-brand-600 dark:text-brand-300">
                Portfolio
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {achievements.slice(0, 3).map((achievement) => (
              <li key={achievement.id} className="flex items-center gap-3 px-5 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                  <Award className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-ink-900">{achievement.title}</p>
                  <p className="truncate text-[11.5px] text-ink-400">
                    {achievement.issuer} · {formatDate(achievement.date, "d MMM")}
                  </p>
                </div>
                <Badge tone="neutral" className="normal-case tracking-normal">
                  {achievement.type}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <TaskModal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} />
    </>
  );
}
