import { ArrowUpRight, Plus, Sparkles, Target, TrendingUp, Zap } from "lucide-react";
import { useState, type FormEvent } from "react";
import { SkillRadarChart } from "@/components/charts/Charts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { DemoBadge, PageHeader, StatTile } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Progress } from "@/components/ui/Progress";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { Skill } from "@/types";
import { formatDate } from "@/utils/format";

const categoryTone: Record<string, "brand" | "info" | "success" | "warning" | "neutral"> = {
  Technical: "brand",
  Communication: "info",
  Academic: "success",
  Creative: "warning",
  Leadership: "neutral",
  Languages: "info",
};

export function SkillsPage() {
  const { toast } = useToast();
  const { skills, skillLogs: history, updateSkill, addSkillLog, addSkill, mode } = useStudentOs();
  const [editing, setEditing] = useState<Skill | null>(null);
  const [level, setLevel] = useState(0);
  const [target, setTarget] = useState(0);
  const [logOpen, setLogOpen] = useState(false);
  const [addSkillOpen, setAddSkillOpen] = useState(false);
  const [newSkill, setNewSkill] = useState({ name: "", category: "Technical", level: "40", target: "80", note: "" });
  const [entryTitle, setEntryTitle] = useState("");
  const [entryDetail, setEntryDetail] = useState("");

  const average = skills.length
    ? Math.round(skills.reduce((total, skill) => total + skill.level, 0) / skills.length)
    : 0;
  const gaps = skills.reduce((total, skill) => total + Math.max(0, skill.target - skill.level), 0);
  const growing = [...skills].sort((a, b) => b.level - b.target - (a.level - a.target))[0];
  const skillRadar = Array.from(new Set(skills.map((skill) => skill.category))).map((area) => {
    const entries = skills.filter((skill) => skill.category === area);
    return {
      area,
      score: Math.round(entries.reduce((total, skill) => total + skill.level, 0) / entries.length),
      target: Math.round(entries.reduce((total, skill) => total + skill.target, 0) / entries.length),
    };
  });

  const openEdit = (skill: Skill) => {
    setEditing(skill);
    setLevel(skill.level);
    setTarget(skill.target);
  };

  const saveSkill = async () => {
    if (!editing) return;
    const saved = await updateSkill(editing.id, { level, target });
    if (!saved) return;
    toast(`${editing.name} updated to ${level}%.`);
    setEditing(null);
  };

  const handleLog = async (event: FormEvent) => {
    event.preventDefault();
    if (!entryTitle.trim()) return;
    const saved = await addSkillLog({
      skillId: null,
      description: entryDetail.trim() ? `${entryTitle.trim()} — ${entryDetail.trim()}` : entryTitle.trim(),
      progressChange: 0,
    });
    if (!saved) return;
    toast("Development entry added.");
    setEntryTitle("");
    setEntryDetail("");
    setLogOpen(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="Skills & Development"
        title="Build the skills that compound"
        description="Track technical, academic and personal skills against the level you are aiming for — and log the moments that moved them."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setLogOpen(true)}>
            Log development
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Skills tracked" value={skills.length} icon={Sparkles} hint="Across 6 categories" />
        <StatTile label="Average proficiency" value={average} suffix="%" icon={TrendingUp} tone="success" trend={{ value: 4.2 }} hint="Last 30 days" />
        <StatTile
          label="Fastest growing"
          value={growing?.name ?? "—"}
          icon={Zap}
          tone="brand"
          hint={growing ? `${growing.level}% toward ${growing.target}%` : "Add a skill to compare"}
        />
        <StatTile label="Target gap" value={gaps} suffix="pts" icon={Target} tone="warning" hint="Combined across skills" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Skill development"
            description="Current level in each area against your target."
            icon={<Target className="h-4 w-4" />}
            action={mode === "demo" ? <DemoBadge label="Self-assessed" /> : null}
          />
          <div className="px-4 py-3">
            <SkillRadarChart data={skillRadar} height={280} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Development history" description="Recent learning moments." action={<Badge tone="neutral" className="normal-case tracking-normal">{history.length} entries</Badge>} />
          <ol className="max-h-[340px] space-y-0 overflow-y-auto px-5 py-3 scrollbar-thin">
            {history.slice(0, 5).map((entry, index) => (
              <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-2">
                {index < Math.min(history.length, 5) - 1 ? (
                  <span className="absolute left-[5px] top-3.5 h-full w-px bg-line" aria-hidden="true" />
                ) : null}
                <span className="relative z-10 mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-surface bg-brand-500" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium leading-5 text-ink-900">{entry.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-4 text-ink-400">{entry.detail}</p>
                  <p className="mt-1 text-[10.5px] uppercase tracking-wide text-ink-400">{formatDate(entry.date, "d MMM yyyy")}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <div className="mt-4">
        <div className="mb-3 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-ink-900">Skill cards</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-500">Update a skill to keep your profile honest and current.</p>
          </div>
          <Button size="sm" variant="outline" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setAddSkillOpen(true)}>
            Add skill
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {skills.map((skill) => (
            <Card key={skill.id} className="group p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-ink-900">{skill.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-400">Updated {formatDate(skill.lastUpdated, "d MMM")}</p>
                </div>
                <Badge tone={categoryTone[skill.category] ?? "neutral"} className="normal-case tracking-normal">
                  {skill.category}
                </Badge>
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[24px] font-semibold leading-none tabular-nums text-ink-900">
                    {skill.level}
                    <span className="text-[13px] font-medium text-ink-400">%</span>
                  </p>
                  <p className="mt-1 text-[11px] text-ink-400">Target {skill.target}%</p>
                </div>
                <Badge tone={skill.target - skill.level <= 8 ? "success" : "neutral"} className="normal-case tracking-normal">
                  {skill.target - skill.level <= 0 ? "Target met" : `${skill.target - skill.level} pts to go`}
                </Badge>
              </div>
              <div className="mt-3">
                <Progress value={skill.level} size="sm" tone={skill.level >= skill.target ? "success" : "brand"} label={skill.name} />
              </div>
              <p className="mt-3 line-clamp-2 text-[11.5px] leading-5 text-ink-500">{skill.note}</p>
              <button
                type="button"
                onClick={() => openEdit(skill)}
                className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600 transition hover:text-brand-700 dark:text-brand-300"
              >
                Update progress <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </Card>
          ))}
        </div>
      </div>

      <Modal
        open={addSkillOpen}
        onClose={() => setAddSkillOpen(false)}
        title="Add a skill"
        description="Track a skill you are deliberately developing."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddSkillOpen(false)}>Cancel</Button>
            <Button
              size="sm"
              disabled={!newSkill.name.trim()}
              onClick={async () => {
                const saved = await addSkill({
                  name: newSkill.name,
                  category: newSkill.category,
                  level: Number(newSkill.level) || 0,
                  target: Number(newSkill.target) || 80,
                  note: newSkill.note,
                });
                if (!saved) return;
                toast("Skill added.");
                setNewSkill({ name: "", category: "Technical", level: "40", target: "80", note: "" });
                setAddSkillOpen(false);
              }}
            >
              Add skill
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Skill name" htmlFor="new-skill-name">
            <Input
              id="new-skill-name"
              value={newSkill.name}
              onChange={(event) => setNewSkill((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. Data Structures"
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Category" htmlFor="new-skill-category">
              <Input
                id="new-skill-category"
                value={newSkill.category}
                onChange={(event) => setNewSkill((current) => ({ ...current, category: event.target.value }))}
              />
            </Field>
            <Field label="Level %" htmlFor="new-skill-level">
              <Input
                id="new-skill-level"
                type="number"
                min={0}
                max={100}
                value={newSkill.level}
                onChange={(event) => setNewSkill((current) => ({ ...current, level: event.target.value }))}
              />
            </Field>
            <Field label="Target %" htmlFor="new-skill-target">
              <Input
                id="new-skill-target"
                type="number"
                min={0}
                max={100}
                value={newSkill.target}
                onChange={(event) => setNewSkill((current) => ({ ...current, target: event.target.value }))}
              />
            </Field>
          </div>
          <Field label="Note" htmlFor="new-skill-note">
            <Input
              id="new-skill-note"
              value={newSkill.note}
              onChange={(event) => setNewSkill((current) => ({ ...current, note: event.target.value }))}
              placeholder="How are you developing it?"
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Update ${editing.name}` : "Update skill"}
        description="Saved to your profile and used to calculate target gaps."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
            <Button size="sm" onClick={saveSkill}>Save changes</Button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-ink-700">Current level</span>
              <span className="font-semibold tabular-nums text-ink-900">{level}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={level}
              onChange={(event) => setLevel(Number(event.target.value))}
              className="w-full accent-[#4F46E5]"
              aria-label="Current skill level"
            />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-ink-700">Target level</span>
              <span className="font-semibold tabular-nums text-ink-900">{target}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={target}
              onChange={(event) => setTarget(Number(event.target.value))}
              className="w-full accent-[#4F46E5]"
              aria-label="Target skill level"
            />
          </div>
          <Progress value={level} label="Preview" showValue />
        </div>
      </Modal>

      <Modal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        title="Log a development moment"
        description="Workshops, projects and practice worth remembering."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setLogOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="log-form" disabled={!entryTitle.trim()}>Add entry</Button>
          </>
        }
      >
        <form id="log-form" onSubmit={handleLog} className="space-y-4">
          <Field label="What did you do?" htmlFor="log-title">
            <Input
              id="log-title"
              value={entryTitle}
              onChange={(event) => setEntryTitle(event.target.value)}
              placeholder="e.g. Completed TypeScript generics module"
              required
            />
          </Field>
          <Field label="Details" htmlFor="log-detail">
            <Textarea
              id="log-detail"
              value={entryDetail}
              onChange={(event) => setEntryDetail(event.target.value)}
              placeholder="What changed, and what will you do next?"
            />
          </Field>
        </form>
      </Modal>
    </>
  );
}
