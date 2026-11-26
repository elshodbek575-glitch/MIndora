import { CalendarClock, CheckCircle2, Flag, MoreHorizontal, Plus, Target, Trash2, TrendingUp } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { DemoBadge, EmptyState, PageHeader, StatTile } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Progress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/utils/cn";
import { formatDate, uid } from "@/utils/format";

const categories = ["Academic", "Project", "Service", "Wellbeing", "Personal"];

const categoryTone = {
  Academic: "brand",
  Project: "info",
  Service: "success",
  Wellbeing: "warning",
  Personal: "neutral",
} as const;

export function GoalsPage() {
  const { goals, addGoal, deleteGoal, toggleMilestone, mode } = useStudentOs();
  const { toast } = useToast();
  const [filter, setFilter] = useState<"active" | "completed" | "all">("active");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Academic");
  const [targetDate, setTargetDate] = useState("2027-04-01");
  const [milestoneText, setMilestoneText] = useState("");

  const filtered = useMemo(() => {
    if (filter === "active") return goals.filter((goal) => goal.status !== "completed");
    if (filter === "completed") return goals.filter((goal) => goal.status === "completed");
    return goals;
  }, [filter, goals]);

  const activeGoals = goals.filter((goal) => goal.status !== "completed");
  const completedGoals = goals.filter((goal) => goal.status === "completed");
  const averageProgress = goals.length
    ? Math.round(goals.reduce((total, goal) => total + goal.progress, 0) / goals.length)
    : 0;
  const milestonesDone = goals.reduce(
    (total, goal) => total + goal.milestones.filter((milestone) => milestone.done).length,
    0,
  );
  const milestonesTotal = goals.reduce((total, goal) => total + goal.milestones.length, 0);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const milestones = milestoneText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({ id: uid("ms"), title: line, done: false }));
    const saved = await addGoal({
      title: title.trim(),
      description: description.trim() || "No description yet.",
      category,
      targetDate,
      milestones,
    });
    if (!saved) return;
    toast("Goal created. Break it into milestones to track progress.");
    setTitle("");
    setDescription("");
    setMilestoneText("");
    setCreateOpen(false);
  };

  const ringStyle = {
    background: `conic-gradient(#4F46E5 ${averageProgress}%, var(--line) ${averageProgress}% 100%)`,
  };

  return (
    <>
      <PageHeader
        eyebrow="Goals"
        title="What you are working towards"
        description="Long-term goals broken into milestones you can actually finish — with progress calculated from what you complete, not what you claim."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New goal
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Active goals" value={activeGoals.length} icon={Target} hint={`${completedGoals.length} completed`} />
        <StatTile label="Average progress" value={averageProgress} suffix="%" icon={TrendingUp} tone="success" trend={{ value: 8.5 }} hint="Across all goals" />
        <StatTile label="Milestones done" value={`${milestonesDone}/${milestonesTotal}`} icon={CheckCircle2} tone="brand" hint="This year" />
        <StatTile label="Next deadline" value={formatDate(activeGoals[0]?.targetDate ?? "2027-01-01", "d MMM")} icon={CalendarClock} tone="warning" hint={activeGoals[0]?.title.slice(0, 28) ?? "No active goals"} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-4">
        <Card className="xl:col-span-1">
          <CardHeader title="Overall progress" description="Combined goal completion." />
          <div className="flex flex-col items-center px-5 py-6">
            <div className="relative flex h-32 w-32 items-center justify-center rounded-full" style={ringStyle}>
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-surface">
                <span className="text-[24px] font-semibold tabular-nums text-ink-900">{averageProgress}%</span>
                <span className="text-[10.5px] uppercase tracking-wide text-ink-400">complete</span>
              </div>
            </div>
            <div className="mt-5 w-full space-y-2.5">
              {goals.slice(0, 4).map((goal) => (
                <div key={goal.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="truncate text-ink-500">{goal.title}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-ink-700">{goal.progress}%</span>
                  </div>
                  <Progress value={goal.progress} size="sm" label={goal.title} />
                </div>
              ))}
            </div>
            {mode === "demo" ? <DemoBadge label="Demo progress" /> : null}
          </div>
        </Card>

        <div className="xl:col-span-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Tabs
              variant="pill"
              ariaLabel="Filter goals"
              value={filter}
              onChange={(value) => setFilter(value as typeof filter)}
              items={[
                { id: "active", label: "Active", count: activeGoals.length },
                { id: "completed", label: "Completed", count: completedGoals.length },
                { id: "all", label: "All", count: goals.length },
              ]}
            />
            <p className="text-[11.5px] text-ink-400">Checking a milestone updates progress instantly.</p>
          </div>

          {filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon={Flag}
                title={filter === "completed" ? "No completed goals yet" : "No goals here"}
                description={
                  filter === "completed"
                    ? "Complete every milestone on a goal and it will move here."
                    : "Set a goal and break it into concrete milestones."
                }
                action={<Button size="sm" onClick={() => setCreateOpen(true)}>Create a goal</Button>}
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filtered.map((goal) => {
                const doneCount = goal.milestones.filter((milestone) => milestone.done).length;
                return (
                  <Card key={goal.id} className="flex flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone={categoryTone[goal.category as keyof typeof categoryTone] ?? "neutral"} className="normal-case tracking-normal">
                        {goal.category}
                      </Badge>
                      <Dropdown
                        label={`Goal actions for ${goal.title}`}
                        trigger={({ toggle }) => (
                          <button
                            type="button"
                            onClick={toggle}
                            aria-label={`Goal actions for ${goal.title}`}
                            className="rounded p-1 text-ink-400 transition hover:bg-surface-muted hover:text-ink-700"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        )}
                        options={[
                          {
                            id: "delete",
                            label: "Delete goal",
                            icon: <Trash2 className="h-3.5 w-3.5" />,
                            tone: "danger",
                            onSelect: () => setDeleteId(goal.id),
                          },
                        ]}
                      />
                    </div>
                    <h3 className="mt-2.5 text-[14px] font-semibold leading-5 text-ink-900">{goal.title}</h3>
                    <p className="mt-1 text-[12px] leading-5 text-ink-500">{goal.description}</p>

                    <div className="mt-3.5">
                      <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                        <span className="text-ink-400">{doneCount} of {goal.milestones.length} milestones</span>
                        <span className="font-semibold tabular-nums text-ink-800">{goal.progress}%</span>
                      </div>
                      <Progress value={goal.progress} tone={goal.progress === 100 ? "success" : "brand"} size="sm" label={goal.title} />
                    </div>

                    <ul className="mt-3.5 flex-1 space-y-1.5">
                      {goal.milestones.map((milestone) => (
                        <li key={milestone.id}>
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = await toggleMilestone(goal.id, milestone.id);
                              if (updated && !milestone.done) toast("Milestone completed.");
                            }}
                            className="group flex w-full items-start gap-2 rounded-md px-1 py-1 text-left transition hover:bg-surface-muted"
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                                milestone.done
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-line-strong bg-surface text-transparent group-hover:border-brand-400",
                              )}
                            >
                              <CheckCircle2 className="h-3 w-3" strokeWidth={3} />
                            </span>
                            <span
                              className={cn(
                                "text-[12px] leading-5 text-ink-700",
                                milestone.done && "text-ink-400 line-through",
                              )}
                            >
                              {milestone.title}
                            </span>
                          </button>
                        </li>
                      ))}
                      {goal.milestones.length === 0 ? (
                        <li className="text-[11.5px] text-ink-400">No milestones yet.</li>
                      ) : null}
                    </ul>

                    <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3 text-[11.5px] text-ink-400">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5" /> {formatDate(goal.targetDate, "d MMM yyyy")}
                      </span>
                      {goal.status === "completed" ? (
                        <Badge tone="success">Completed</Badge>
                      ) : (
                        <span>{goal.progress}% complete</span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a goal"
        description="Add milestones so progress can be calculated automatically."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="goal-form" disabled={!title.trim()}>Create goal</Button>
          </>
        }
      >
        <form id="goal-form" onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Goal title" htmlFor="goal-title" className="sm:col-span-2">
            <Input
              id="goal-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Complete a research project on renewable energy"
              required
            />
          </Field>
          <Field label="Description" htmlFor="goal-description" className="sm:col-span-2">
            <Textarea
              id="goal-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Why does this matter, and what does success look like?"
            />
          </Field>
          <Field label="Category" htmlFor="goal-category">
            <Select id="goal-category" value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((entry) => (
                <option key={entry} value={entry}>{entry}</option>
              ))}
            </Select>
          </Field>
          <Field label="Target date" htmlFor="goal-date">
            <Input id="goal-date" type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
          </Field>
          <Field label="Milestones" hint="one per line" htmlFor="goal-milestones" className="sm:col-span-2">
            <Textarea
              id="goal-milestones"
              value={milestoneText}
              onChange={(event) => setMilestoneText(event.target.value)}
              placeholder={"Draft the proposal\nRun the experiment\nWrite the report"}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete this goal?"
        description="This removes the goal and its milestones. This cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button
              variant="danger"
              size="sm"
              onClick={async () => {
                if (deleteId) {
                  const removed = await deleteGoal(deleteId);
                  if (!removed) return;
                  toast("Goal deleted.", "info");
                }
                setDeleteId(null);
              }}
            >
              Delete goal
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-6 text-ink-500">
          Completed milestones will be removed with the goal.
        </p>
      </Modal>
    </>
  );
}
