import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import {
  AlarmClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  ListChecks,
  Plus,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { TaskModal } from "@/components/shared/TaskModal";
import { TaskRow } from "@/components/shared/TaskRow";
import { AssessmentStatusBadge } from "@/components/shared/StatusBadges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader, StatTile } from "@/components/ui/Misc";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import type { Task } from "@/types";
import { cn } from "@/utils/cn";

type CalendarView = "day" | "week" | "month";

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function PlannerPage() {
  const { tasks, assessments, subjectById, todaySchedule, data } = useStudentOs();
  const sessions = data?.sessions ?? [];
  const weeklyRhythm = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    blocks: sessions
      .filter((session) => session.date && format(parseISO(session.date), "EEE") === day)
      .slice(0, 4)
      .map((session) => `${session.title} · ${session.start}`),
  }));
  const [view, setView] = useState<CalendarView>("month");
  const [anchor, setAnchor] = useState<Date>(new Date());
  const [selected, setSelected] = useState<Date>(new Date());
  const [taskFilter, setTaskFilter] = useState("open");
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const tasksForDay = (date: Date): Task[] =>
    tasks.filter((task) => isSameDay(parseISO(task.dueDate), date));

  const assessmentsForDay = (date: Date) =>
    assessments.filter((assessment) => isSameDay(parseISO(assessment.dueDate), date));

  const monthStart = startOfMonth(anchor);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 });
  const monthDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const weekStart = startOfWeek(anchor, { weekStartsOn: 1 });
  const weekDates = eachDayOfInterval({ start: weekStart, end: endOfWeek(anchor, { weekStartsOn: 1 }) });

  const now = new Date();
  const dueToday = tasks.filter((task) => !task.completed && isSameDay(parseISO(task.dueDate), now)).length;
  const overdue = tasks.filter((task) => !task.completed && parseISO(task.dueDate) < now && !isToday(parseISO(task.dueDate))).length;
  const highPriority = tasks.filter((task) => !task.completed && task.priority === "high").length;

  const filteredTasks = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    if (taskFilter === "today") {
      return sorted.filter((task) => isSameDay(parseISO(task.dueDate), new Date()));
    }
    if (taskFilter === "week") {
      return sorted.filter((task) =>
        isWithinInterval(parseISO(task.dueDate), {
          start: startOfWeek(new Date(), { weekStartsOn: 1 }),
          end: endOfWeek(new Date(), { weekStartsOn: 1 }),
        }),
      );
    }
    if (taskFilter === "done") return sorted.filter((task) => task.completed);
    if (taskFilter === "open") return sorted.filter((task) => !task.completed);
    return sorted;
  }, [taskFilter, tasks]);

  const move = (direction: number) => {
    if (view === "month") {
      const next = addMonths(anchor, direction);
      setAnchor(next);
      setSelected(next);
    } else if (view === "week") {
      const next = addWeeks(anchor, direction);
      setAnchor(next);
      setSelected(next);
    } else {
      const next = addDays(anchor, direction);
      setAnchor(next);
      setSelected(next);
    }
  };

  const goToToday = () => {
    const today = new Date();
    setAnchor(today);
    setSelected(today);
  };

  const headerLabel =
    view === "month"
      ? format(anchor, "MMMM yyyy")
      : view === "week"
        ? `${format(weekStart, "d MMM")} – ${format(addDays(weekStart, 6), "d MMM yyyy")}`
        : format(selected, "EEEE, d MMMM yyyy");

  const selectedTasks = tasksForDay(selected);
  const selectedAssessments = assessmentsForDay(selected);

  return (
    <>
      <PageHeader
        eyebrow="Study planner"
        title="Plan the work, then work the plan"
        description="Your classes, deadlines, priorities and study sessions across a daily, weekly or monthly view."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={goToToday} leftIcon={<CalendarDays className="h-4 w-4" />}>
              Today
            </Button>
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setTaskModalOpen(true)}>
              Add task
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Due today" value={dueToday} icon={AlarmClock} tone="warning" hint={`${tasks.filter((task) => !task.completed).length} open tasks`} />
        <StatTile label="Overdue" value={overdue} icon={CircleAlert} tone={overdue ? "warning" : "success"} hint={overdue ? "Reschedule these first" : "Nothing overdue"} />
        <StatTile label="High priority" value={highPriority} icon={ListChecks} tone="brand" hint="Next 7 days" />
        <StatTile
          label="Planned effort"
          value={(tasks.filter((task) => !task.completed).reduce((total, task) => total + task.estimatedMinutes, 0) / 60).toFixed(1)}
          suffix="h"
          icon={Clock}
          tone="info"
          hint="Across open tasks"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3 xl:items-start">
        <Card className="xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label="Previous period"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-500 transition hover:bg-surface-muted hover:text-ink-900"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                aria-label="Next period"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-500 transition hover:bg-surface-muted hover:text-ink-900"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <p className="ml-1 text-[14px] font-semibold text-ink-900">{headerLabel}</p>
            </div>
            <Tabs
              variant="pill"
              ariaLabel="Calendar view"
              value={view}
              onChange={(value) => setView(value as CalendarView)}
              items={[
                { id: "day", label: "Day" },
                { id: "week", label: "Week" },
                { id: "month", label: "Month" },
              ]}
            />
          </div>

          {view === "month" ? (
            <div className="p-3 sm:p-4">
              <div className="mb-1 grid grid-cols-7">
                {weekDays.map((day) => (
                  <div key={day} className="py-1.5 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                    <span className="hidden sm:inline">{day}</span>
                    <span className="sm:hidden">{day[0]}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((day) => {
                  const dayTaskCount = tasksForDay(day).filter((task) => !task.completed).length;
                  const dayAssessmentCount = assessmentsForDay(day).length;
                  const isSelected = isSameDay(day, selected);
                  const outside = !isSameMonth(day, anchor);
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => {
                        setSelected(day);
                        if (outside) setAnchor(day);
                      }}
                      aria-label={format(day, "EEEE d MMMM")}
                      aria-pressed={isSelected}
                      className={cn(
                        "group relative flex min-h-[54px] flex-col rounded-lg border p-1.5 text-left transition-all sm:min-h-[76px] sm:p-2",
                        isSelected
                          ? "border-brand-400 bg-brand-50/70 ring-1 ring-brand-400/40 dark:bg-brand-500/10"
                          : "border-transparent hover:border-line hover:bg-surface-muted",
                        outside && "opacity-40",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-semibold tabular-nums",
                          isToday(day)
                            ? "bg-brand-500 text-white"
                            : isSelected
                              ? "text-brand-700 dark:text-brand-200"
                              : "text-ink-700",
                        )}
                      >
                        {format(day, "d")}
                      </span>
                      <div className="mt-1 hidden flex-wrap gap-1 sm:flex">
                        {dayTaskCount > 0 ? (
                          <span className="rounded bg-brand-100 px-1 py-0.5 text-[9.5px] font-semibold leading-none text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">
                            {dayTaskCount} task{dayTaskCount > 1 ? "s" : ""}
                          </span>
                        ) : null}
                        {dayAssessmentCount > 0 ? (
                          <span className="rounded bg-amber-100 px-1 py-0.5 text-[9.5px] font-semibold leading-none text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">
                            {dayAssessmentCount} exam
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-auto flex gap-0.5 pt-1">
                        {Array.from({ length: Math.min(dayTaskCount + dayAssessmentCount, 3) }).map((_, index) => (
                          <span
                            key={index}
                            className={cn(
                              "h-1 w-1 rounded-full",
                              index < dayAssessmentCount ? "bg-amber-500" : "bg-brand-500",
                            )}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-line pt-3 text-[11px] text-ink-400">
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> Tasks</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Assessments</span>
                <span className="text-[11px] text-ink-400">{tasks.length} tasks · {assessments.length} assessments</span>
              </div>
            </div>
          ) : null}

          {view === "week" ? (
            <div className="overflow-x-auto p-3 sm:p-4">
              <div className="grid min-w-[680px] grid-cols-7 gap-2">
                {weekDates.map((day) => {
                  const dayTasks = tasksForDay(day);
                  const dayAssessments = assessmentsForDay(day);
                  const isSelected = isSameDay(day, selected);
                  return (
                    <div key={day.toISOString()} className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelected(day)}
                        className={cn(
                          "mb-2 w-full rounded-lg border px-2 py-1.5 text-center transition",
                          isSelected ? "border-brand-400 bg-brand-50 dark:bg-brand-500/10" : "border-line hover:bg-surface-muted",
                        )}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">{format(day, "EEE")}</p>
                        <p
                          className={cn(
                            "mt-0.5 text-[14px] font-semibold tabular-nums",
                            isToday(day) ? "text-brand-600 dark:text-brand-300" : "text-ink-900",
                          )}
                        >
                          {format(day, "d")}
                        </p>
                      </button>
                      <div className="space-y-1.5">
                        {dayAssessments.map((assessment) => (
                          <div key={assessment.id} className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-1 dark:border-amber-500/30 dark:bg-amber-500/10">
                            <p className="text-[10.5px] font-semibold leading-tight text-amber-800 dark:text-amber-200">
                              {assessment.type}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-tight text-amber-700 dark:text-amber-300">
                              {assessment.title}
                            </p>
                          </div>
                        ))}
                        {dayTasks.map((task) => (
                          <div
                            key={task.id}
                            className={cn(
                              "rounded-md border px-1.5 py-1",
                              task.completed
                                ? "border-line bg-surface-muted"
                                : "border-line bg-surface",
                            )}
                          >
                            <p
                              className={cn(
                                "line-clamp-2 text-[10.5px] font-medium leading-tight text-ink-700",
                                task.completed && "text-ink-400 line-through",
                              )}
                            >
                              {task.title}
                            </p>
                            <span className="mt-1 block h-0.5 w-5 rounded-full" style={{ background: subjectById(task.subjectId).color }} />
                          </div>
                        ))}
                        {dayTasks.length === 0 && dayAssessments.length === 0 ? (
                          <p className="rounded-md border border-dashed border-line px-1.5 py-3 text-center text-[10px] text-ink-400">
                            Free
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {view === "day" ? (
            <div className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-400">Schedule</p>
                <Badge tone="neutral" className="normal-case tracking-normal">
                  {isSameDay(selected, new Date()) ? "Today" : format(selected, "EEE d MMM")}
                </Badge>
              </div>
              {isSameDay(selected, new Date()) ? (
                <ol className="mt-3 space-y-2">
                  {todaySchedule.map((session) => {
                    const subject = subjectById(session.subjectId);
                    return (
                      <li
                        key={session.id}
                        className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 transition hover:border-line-strong"
                      >
                        <span className="w-20 shrink-0 text-[11.5px] font-semibold tabular-nums text-ink-500">
                          {session.start} – {session.end}
                        </span>
                        <span className="h-8 w-[3px] shrink-0 rounded-full" style={{ background: subject.color }} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium text-ink-900">{session.title}</p>
                          <p className="text-[11px] text-ink-400">{session.type}</p>
                        </div>
                        <Badge tone={session.type === "Study" || session.type === "Revision" ? "brand" : "neutral"} className="normal-case tracking-normal">
                          {session.type}
                        </Badge>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="mt-3 rounded-lg border border-dashed border-line px-4 py-8 text-center">
                  <p className="text-[13px] font-medium text-ink-700">No timetable blocks for this date</p>
                  <p className="mt-1 text-[12px] text-ink-400">
                    Recurring class schedules are demo-only until they are connected to a real calendar.
                  </p>
                </div>
              )}

              <p className="mt-5 text-[12px] font-semibold uppercase tracking-wide text-ink-400">Due this day</p>
              <div className="mt-2 space-y-2">
                {selectedAssessments.map((assessment) => (
                  <div key={assessment.id} className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2.5 dark:border-amber-500/25 dark:bg-amber-500/5">
                    <AlarmClock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-ink-900">{assessment.title}</p>
                      <p className="text-[11px] text-ink-500">
                        {assessment.type} · {assessment.weighting}% weight
                      </p>
                    </div>
                    <AssessmentStatusBadge status={assessment.status} />
                  </div>
                ))}
                {selectedTasks.length === 0 && selectedAssessments.length === 0 ? (
                  <p className="rounded-lg bg-surface-muted px-3 py-4 text-center text-[12px] text-ink-400">
                    Nothing due — a good day to get ahead.
                  </p>
                ) : (
                  selectedTasks.map((task) => <TaskRow key={task.id} task={task} />)
                )}
              </div>
            </div>
          ) : null}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title={format(selected, "EEEE d MMM")}
              description="Selected day"
              action={
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(true)}
                  className="rounded-md border border-line p-1.5 text-ink-500 transition hover:bg-surface-muted hover:text-ink-900"
                  aria-label="Add task for selected day"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              }
            />
            <div>
              {selectedTasks.length ? (
                selectedTasks.map((task) => <TaskRow key={task.id} task={task} compact />)
              ) : (
                <p className="px-5 py-6 text-center text-[12px] text-ink-400">No tasks due on this day.</p>
              )}
            </div>
            {selectedAssessments.length ? (
              <div className="border-t border-line px-5 py-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">Assessments</p>
                {selectedAssessments.map((assessment) => (
                  <div key={assessment.id} className="flex items-center justify-between gap-2 py-1 text-[12px]">
                    <span className="truncate text-ink-700">{assessment.title}</span>
                    <Badge tone="warning" className="normal-case tracking-normal">
                      {assessment.type}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : null}
          </Card>

          <Card>
            <CardHeader title="Weekly rhythm" description="Your recurring commitments." icon={<Sparkles className="h-4 w-4" />} />
            <ul className="divide-y divide-line">
              {weeklyRhythm.map((entry) => (
                <li key={entry.day} className="flex gap-3 px-5 py-2.5">
                  <span className="w-9 shrink-0 text-[11.5px] font-semibold uppercase text-ink-400">{entry.day}</span>
                  <div className="min-w-0 space-y-0.5">
                    {entry.blocks.length ? (
                      entry.blocks.map((block) => (
                        <p key={block} className="truncate text-[11.5px] text-ink-700">
                          {block}
                        </p>
                      ))
                    ) : (
                      <p className="text-[11.5px] text-ink-400">Nothing scheduled</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Tasks &amp; deadlines"
          description="Everything on your plate, ordered by due date."
          action={
            <Tabs
              variant="pill"
              ariaLabel="Filter tasks"
              value={taskFilter}
              onChange={setTaskFilter}
              items={[
                { id: "open", label: "Open", count: tasks.filter((task) => !task.completed).length },
                { id: "today", label: "Today", count: dueToday },
                { id: "week", label: "This week" },
                { id: "done", label: "Done", count: tasks.filter((task) => task.completed).length },
              ]}
            />
          }
        />
        {filteredTasks.length ? (
          <div>
            {filteredTasks.slice(0, 9).map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </div>
        ) : (
          <div className="px-5 py-10 text-center text-[13px] text-ink-500">
            No tasks match this filter yet.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
          <p className="text-[11.5px] text-ink-400">
            Deadlines sync to Overview, Insights and the calendar immediately.
          </p>
          <Button size="sm" variant="secondary" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setTaskModalOpen(true)}>
            New task
          </Button>
        </div>
      </Card>

      <TaskModal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} />
    </>
  );
}
