import { CalendarClock, Clock, Pencil, Plus, Trash2, Trophy, Users } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { DemoBadge, EmptyState, PageHeader, StatTile } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { ActivityCategory } from "@/types";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";

const categories: ActivityCategory[] = ["Club", "Sport", "Competition", "Volunteering"];

const categoryTone: Record<ActivityCategory, { chip: string; dot: string }> = {
  Club: { chip: "badge", dot: "#4F46E5" },
  Sport: { chip: "badge", dot: "#0EA5E9" },
  Competition: { chip: "badge", dot: "#D97706" },
  Volunteering: { chip: "badge", dot: "#059669" },
};

const categoryBadgeTone = {
  Club: "brand",
  Sport: "info",
  Competition: "warning",
  Volunteering: "success",
} as const;

export function ExtracurricularsPage() {
  const { toast } = useToast();
  const { activities, addActivity, updateActivity, deleteActivity, mode } = useStudentOs();
  const items = activities;
  const [filter, setFilter] = useState<"all" | ActivityCategory>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ActivityCategory>("Club");
  const [role, setRole] = useState("");
  const [hours, setHours] = useState("10");
  const [description, setDescription] = useState("");

  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.category === filter)),
    [filter, items],
  );

  const totalHours = items.reduce((total, item) => total + item.hours, 0);
  const volunteerHours = items
    .filter((item) => item.category === "Volunteering")
    .reduce((total, item) => total + item.hours, 0);
  const competitionWins = items.filter((item) => item.category === "Competition").length;

  const hoursByCategory = categories.map((entry) => ({
    category: entry,
    hours: items.filter((item) => item.category === entry).reduce((total, item) => total + item.hours, 0),
  }));
  const maxHours = Math.max(...hoursByCategory.map((entry) => entry.hours), 1);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      category,
      role: role.trim() || "Member",
      hours: Number(hours) || 0,
      description: description.trim() || "No description added yet.",
    };
    const saved = editingId
      ? await updateActivity(editingId, payload)
      : await addActivity(payload);
    if (!saved) return;
    toast(editingId ? "Activity updated." : "Activity added to your profile.");
    setName("");
    setRole("");
    setDescription("");
    setEditingId(null);
    setModalOpen(false);
  };

  const startEdit = (activity: (typeof activities)[number]) => {
    setEditingId(activity.id);
    setName(activity.name);
    setCategory(activity.category);
    setRole(activity.role);
    setHours(String(activity.hours));
    setDescription(activity.description);
    setModalOpen(true);
  };

  const history = [...activities]
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, 8)
    .map((activity) => ({
      id: activity.id,
      title: activity.name,
      detail: `${activity.role} · ${activity.hours}h logged`,
      date: activity.date ?? "",
      category: activity.category,
    }));

  return (
    <>
      <PageHeader
        eyebrow="Extracurriculars"
        title="Clubs, sport, competitions and service"
        description="Track your commitments beyond the classroom — the roles you hold, the hours you give and the results you earn."
        actions={
          <Button
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingId(null);
              setName("");
              setRole("");
              setDescription("");
              setModalOpen(true);
            }}
          >
            Log activity
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Active activities" value={items.length} icon={Users} hint={`${filtered.length} shown`} />
        <StatTile label="Total hours logged" value={totalHours} suffix="h" icon={Clock} tone="success" hint="This academic year" />
        <StatTile label="Volunteering" value={volunteerHours} suffix="h" icon={Trophy} tone="info" hint="Goal: 100 hours" />
        <StatTile label="Competitions" value={competitionWins} icon={Trophy} tone="warning" hint="2 medal finishes" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-4">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Your activities"
            description="Filter by category to review roles and commitments."
            action={
              <Tabs
                variant="pill"
                ariaLabel="Filter activities"
                value={filter}
                onChange={(value) => setFilter(value as "all" | ActivityCategory)}
                items={[
                  { id: "all", label: "All", count: items.length },
                  ...categories.map((entry) => ({
                    id: entry,
                    label: entry === "Competition" ? "Competitions" : `${entry}s`,
                    count: items.filter((item) => item.category === entry).length,
                  })),
                ]}
              />
            }
          />
          {filtered.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No activities in this category"
              description="Log a new activity to start building this part of your profile."
              action={<Button size="sm" onClick={() => setModalOpen(true)}>Log activity</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              {filtered.map((activity) => (
                <article
                  key={activity.id}
                  className="flex flex-col rounded-lg border border-line p-4 transition-colors hover:border-line-strong"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-ink-900">{activity.name}</p>
                      <p className="mt-0.5 text-[11.5px] text-ink-400">{activity.role}</p>
                    </div>
                    <Badge tone={categoryBadgeTone[activity.category]} className="normal-case tracking-normal">
                      {activity.category}
                    </Badge>
                  </div>
                  <p className="mt-2 flex-1 text-[12px] leading-5 text-ink-500">{activity.description}</p>
                  {activity.highlight ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-700">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: categoryTone[activity.category].dot }}
                        aria-hidden="true"
                      />
                      {activity.highlight}
                    </p>
                  ) : null}
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-ink-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {activity.hours}h
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" /> {activity.nextMeeting ?? "No date"}
                    </span>
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(activity)}
                        aria-label={`Edit ${activity.name}`}
                        className="rounded p-1 text-ink-400 transition hover:bg-surface-muted hover:text-ink-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const removed = await deleteActivity(activity.id);
                          if (removed) toast("Activity removed.", "info");
                        }}
                        aria-label={`Delete ${activity.name}`}
                        className="rounded p-1 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Hours by category" description="Where your time goes." />
            <div className="space-y-3.5 p-5">
              {hoursByCategory.map((entry) => (
                <div key={entry.category}>
                  <div className="mb-1 flex items-center justify-between text-[12px]">
                    <span className="text-ink-500">{entry.category}</span>
                    <span className="font-semibold tabular-nums text-ink-900">{entry.hours}h</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                    <div
                      className="h-full rounded-full transition-[width] duration-700"
                      style={{
                        width: `${(entry.hours / maxHours) * 100}%`,
                        background: categoryTone[entry.category].dot,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-surface-muted">
            <div className="p-5">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-400">Portfolio tip</p>
              <p className="mt-2 text-[13px] leading-6 text-ink-700">
                Strong applications show sustained commitment, not just membership. You have 4+ terms in
                Debate Society and Track — highlight the leadership angle.
              </p>
              <div className="mt-3">
                {mode === "demo" ? <DemoBadge label="Advisor note · demo" /> : null}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Activity history"
          description="Recent sessions, results and contributions."
          action={<Badge tone="neutral" className="normal-case tracking-normal">Last 30 days</Badge>}
        />
        <ol className="relative space-y-0 px-5 py-3">
          {history.length === 0 ? (
            <li className="rounded-lg bg-surface-muted px-3 py-6 text-center text-[12px] text-ink-400">
              No activity history yet. Log an activity to start the timeline.
            </li>
          ) : null}
          {history.map((entry, index) => (
            <li key={entry.id} className="relative flex gap-4 pb-5 last:pb-2">
              {index < history.length - 1 ? (
                <span className="absolute left-[7px] top-4 h-full w-px bg-line" aria-hidden="true" />
              ) : null}
              <span
                className={cn(
                  "relative z-10 mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-surface",
                  entry.category === "Competition" && "bg-amber-500",
                  entry.category === "Sport" && "bg-sky-500",
                  entry.category === "Volunteering" && "bg-emerald-500",
                  entry.category === "Club" && "bg-brand-500",
                )}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-medium text-ink-900">{entry.title}</p>
                  <span className="text-[11.5px] tabular-nums text-ink-400">
                    {entry.date ? formatDate(entry.date, "d MMM yyyy") : "No date"}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-ink-500">{entry.detail}</p>
              </div>
              <Badge tone="neutral" className="hidden shrink-0 sm:inline-flex">
                {entry.category}
              </Badge>
            </li>
          ))}
        </ol>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit activity" : "Log an activity"}
        description="Clubs, sport, competitions and volunteering are saved to your profile."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" form="activity-form" disabled={!name.trim()}>
              {editingId ? "Save changes" : "Add activity"}
            </Button>
          </>
        }
      >
        <form id="activity-form" onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Activity name" htmlFor="activity-name" className="sm:col-span-2">
            <Input
              id="activity-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Robotics Club"
              required
            />
          </Field>
          <Field label="Category" htmlFor="activity-category">
            <Select
              id="activity-category"
              value={category}
              onChange={(event) => setCategory(event.target.value as ActivityCategory)}
            >
              {categories.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Your role" htmlFor="activity-role">
            <Input
              id="activity-role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              placeholder="e.g. Secretary"
            />
          </Field>
          <Field label="Hours to log" htmlFor="activity-hours">
            <Input
              id="activity-hours"
              type="number"
              min={0}
              value={hours}
              onChange={(event) => setHours(event.target.value)}
            />
          </Field>
          <Field label="Description" htmlFor="activity-description" className="sm:col-span-2">
            <Textarea
              id="activity-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What do you do, and what have you achieved?"
            />
          </Field>
        </form>
      </Modal>
    </>
  );
}
