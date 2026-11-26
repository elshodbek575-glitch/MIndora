import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarClock,
  Download,
  GraduationCap,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { SubjectPerformanceChart } from "@/components/charts/Charts";
import { AssessmentStatusBadge, SubjectLabel } from "@/components/shared/StatusBadges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input, Select } from "@/components/ui/Field";
import { DemoBadge, PageHeader, StatTile } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Progress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { Assessment, AssessmentType, Subject } from "@/types";
import { cn } from "@/utils/cn";
import { formatDate, relativeDue } from "@/utils/format";

const assessmentTypes: AssessmentType[] = ["Exam", "Quiz", "Assignment", "Project", "Presentation"];

export function AcademicsPage() {
  const { toast } = useToast();
  const {
    subjects,
    assessments,
    analytics,
    subjectById,
    addAssessment,
    addSubject,
    updateSubject,
    deleteSubject,
    profile,
    mode,
  } = useStudentOs();
  const list = assessments;
  const [filter, setFilter] = useState("all");
  const [subjectModal, setSubjectModal] = useState<Subject | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [subjectFormOpen, setSubjectFormOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjectDraft, setSubjectDraft] = useState({
    name: "",
    code: "",
    teacher: "",
    credits: "6",
    color: "#4F46E5",
    targetGrade: "90",
  });
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [type, setType] = useState<AssessmentType>("Assignment");
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [weighting, setWeighting] = useState("10");

  const filteredAssessments = useMemo(() => {
    if (filter === "upcoming") return list.filter((item) => item.status === "upcoming");
    if (filter === "graded") return list.filter((item) => item.status === "graded");
    if (filter === "submitted") return list.filter((item) => item.status === "submitted");
    return list;
  }, [filter, list]);

  const weakTopics = subjects.flatMap((subject) =>
    subject.weakTopics.map((topic) => ({
      id: `${subject.id}-${topic}`,
      topic,
      subject,
      severity: subject.grade < 90 ? "needs work" : "review",
    })),
  );

  const bestSubject = [...subjects].sort((a, b) => b.grade - a.grade)[0];
  const improving = [...subjects].sort((a, b) => b.trend - a.trend)[0];

  const columns: Column<Assessment>[] = [
    {
      key: "title",
      header: "Assessment",
      render: (row) => {
        const subject = subjectById(row.subjectId);
        return (
          <div className="min-w-[190px]">
            <p className="font-medium text-ink-900">{row.title}</p>
            <p className="mt-0.5 text-[11.5px] text-ink-400">
              <SubjectLabel color={subject.color} name={subject.name} />
            </p>
          </div>
        );
      },
    },
    {
      key: "type",
      header: "Type",
      render: (row) => <Badge tone="neutral">{row.type}</Badge>,
    },
    {
      key: "due",
      header: "Due",
      render: (row) => (
        <div>
          <p className="whitespace-nowrap font-medium text-ink-700">{formatDate(row.dueDate, "d MMM yyyy")}</p>
          <p className="text-[11.5px] text-ink-400">{relativeDue(row.dueDate)}</p>
        </div>
      ),
    },
    {
      key: "weight",
      header: "Weight",
      hideOnMobile: true,
      render: (row) => <span className="tabular-nums">{row.weighting}%</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div className="flex items-center gap-2">
          <AssessmentStatusBadge status={row.status} />
          {typeof row.score === "number" ? (
            <span className="text-[12px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {row.score}%
            </span>
          ) : null}
        </div>
      ),
    },
  ];

  const handleAddAssessment = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    const saved = await addAssessment({
      title: title.trim(),
      subjectId,
      type,
      dueDate,
      weighting: Number(weighting) || 10,
      status: "upcoming",
    });
    setBusy(false);
    if (!saved) return;
    toast("Assessment added to your tracker.");
    setTitle("");
    setAddOpen(false);
  };

  const openSubjectForm = (subject?: Subject) => {
    setEditingSubjectId(subject?.id ?? null);
    setSubjectDraft({
      name: subject?.name ?? "",
      code: subject?.code ?? "",
      teacher: subject?.teacher ?? "",
      credits: String(subject?.credits ?? 6),
      color: subject?.color ?? "#4F46E5",
      targetGrade: String(subject?.targetGrade ?? 90),
    });
    setSubjectFormOpen(true);
  };

  const submitSubject = async (event: FormEvent) => {
    event.preventDefault();
    if (!subjectDraft.name.trim()) return;
    setBusy(true);
    const payload = {
      name: subjectDraft.name.trim(),
      code: subjectDraft.code.trim(),
      teacher: subjectDraft.teacher.trim(),
      credits: Number(subjectDraft.credits) || 0,
      color: subjectDraft.color,
      description: "",
      targetGrade: Number(subjectDraft.targetGrade) || 90,
    };
    const saved = editingSubjectId
      ? await updateSubject(editingSubjectId, payload)
      : await addSubject(payload);
    setBusy(false);
    if (!saved) return;
    toast(editingSubjectId ? "Subject updated." : "Subject added.");
    setSubjectFormOpen(false);
    setSubjectModal(null);
  };

  const removeSubject = async (id: string) => {
    const removed = await deleteSubject(id);
    if (!removed) return;
    setSubjectModal(null);
    toast("Subject and its assessments were deleted.", "info");
  };

  return (
    <>
      <PageHeader
        eyebrow="Academics"
        title="Subjects, grades and assessments"
        description="Everything academic in one place — current averages, predicted grades, assessment deadlines and the topics that need another pass."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => toast("Transcript export is demo-only in Step 1.", "info")}
            >
              Export
            </Button>
            <Button variant="outline" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => openSubjectForm()}>
              Add subject
            </Button>
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)} disabled={!subjects.length}>
              Add assessment
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Overall average"
          value={profile?.academicAverage || 0}
          suffix="%"
          icon={GraduationCap}
          hint={`${subjects.length} subject${subjects.length === 1 ? "" : "s"}`}
        />
        <StatTile
          label="Highest subject"
          value={bestSubject ? `${bestSubject.grade}%` : "—"}
          icon={Award}
          tone="success"
          hint={bestSubject?.name ?? "No graded assessments yet"}
        />
        <StatTile
          label="Predicted grade"
          value={bestSubject?.predicted ?? "—"}
          icon={Target}
          tone="brand"
          hint="From current averages"
        />
        <StatTile
          label="Due this month"
          value={list.filter((item) => item.status === "upcoming").length}
          icon={CalendarClock}
          tone="warning"
          hint="Across all subjects"
        />
      </div>

      <section className="mt-6" aria-labelledby="subject-cards">
        <div className="mb-3 flex items-end justify-between gap-2">
          <div>
            <h2 id="subject-cards" className="text-[16px] font-semibold text-ink-900">
              Your subjects
            </h2>
            <p className="mt-0.5 text-[12.5px] text-ink-500">Current average, predicted grade and topic confidence.</p>
          </div>
          {mode === "demo" ? <DemoBadge label="Demo grades" /> : null}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {subjects.length === 0 ? (
            <div className="rounded-xl2 border border-dashed border-line bg-surface p-8 text-center sm:col-span-2 xl:col-span-3">
              <p className="text-[13px] font-medium text-ink-900">No subjects yet</p>
              <p className="mt-1 text-[12px] text-ink-500">
                Add a subject to start tracking grades, assessments and weak topics.
              </p>
              <Button size="sm" className="mt-3" onClick={() => openSubjectForm()} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                Add your first subject
              </Button>
            </div>
          ) : null}
          {subjects.map((subject) => (
            <button
              key={subject.id}
              type="button"
              onClick={() => setSubjectModal(subject)}
              className="group relative overflow-hidden rounded-xl2 border border-line bg-surface p-5 text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift"
            >
              <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: subject.color }} aria-hidden="true" />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">{subject.code}</p>
                  <p className="mt-1 truncate text-[14px] font-semibold text-ink-900">{subject.name}</p>
                  <p className="mt-0.5 truncate text-[11.5px] text-ink-400">{subject.teacher}</p>
                </div>
                <span className="rounded-md bg-surface-muted px-2 py-1 text-[10.5px] font-semibold text-ink-500">
                  {subject.credits} cr
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink-900">
                    {subject.grade}
                    <span className="text-sm font-medium text-ink-400">%</span>
                  </p>
                  <p className="mt-1 text-[11px] text-ink-400">Current average</p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-semibold text-ink-900">Grade {subject.predicted}</p>
                  <span
                    className={cn(
                      "mt-1 inline-flex items-center gap-1 text-[11px] font-semibold",
                      subject.trend >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400",
                    )}
                  >
                    {subject.trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {Math.abs(subject.trend).toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <Progress value={subject.grade} size="sm" label={`Progress to 90% target`} />
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[11.5px]">
                <span className="text-ink-400">
                  {subject.weakTopics.length} topic{subject.weakTopics.length === 1 ? "" : "s"} to review
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand-600 dark:text-brand-300">
                  Details <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Subject performance"
            description="Average score per subject compared with the 90% target."
            action={<Badge tone="brand" className="normal-case tracking-normal">Term 4</Badge>}
          />
          <div className="px-2 py-3 sm:px-4">
            <SubjectPerformanceChart data={analytics.subjectPerformance} height={260} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Grade tracker" description="Current versus target per subject." icon={<Target className="h-4 w-4" />} />
          <div className="space-y-3.5 p-5">
            {subjects.map((subject) => (
              <div key={subject.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate font-medium text-ink-700">{subject.name}</span>
                  <span className="shrink-0 tabular-nums text-ink-500">
                    {subject.grade}% <span className="text-ink-400">/ 90%</span>
                  </span>
                </div>
                <Progress value={subject.grade} tone={subject.grade >= 90 ? "success" : "warning"} size="sm" label={subject.name} />
              </div>
            ))}
            <div className="flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-2 text-[11.5px] text-ink-500">
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              {improving ? `${improving.name} is your strongest trend.` : "Add graded assessments to see trends."}
            </div>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Assessment tracker"
          description="Every graded and upcoming piece of work."
          action={
            <Tabs
              variant="pill"
              ariaLabel="Filter assessments"
              value={filter}
              onChange={setFilter}
              items={[
                { id: "all", label: "All", count: list.length },
                { id: "upcoming", label: "Upcoming", count: list.filter((item) => item.status === "upcoming").length },
                { id: "submitted", label: "Submitted", count: list.filter((item) => item.status === "submitted").length },
                { id: "graded", label: "Graded", count: list.filter((item) => item.status === "graded").length },
              ]}
            />
          }
        />
        <DataTable
          columns={columns}
          rows={filteredAssessments}
          rowKey={(row) => row.id}
          className="max-w-full"
          empty={
            <div className="px-5 py-10 text-center text-[13px] text-ink-500">No assessments in this filter.</div>
          }
        />
      </Card>

      <Card className="mt-4">
        <CardHeader
          title="Weak topics"
          description="Topics flagged by recent assessments and self-review."
          icon={<TrendingDown className="h-4 w-4" />}
          action={
            <Link to="/studyspace" className="text-[12px] font-semibold text-brand-600 dark:text-brand-300">
              Build a notebook
            </Link>
          }
        />
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {weakTopics.slice(0, 9).map((item) => (
            <div key={item.id} className="flex items-start gap-3 rounded-lg border border-line p-3.5">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full" style={{ background: item.subject.color }} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-ink-900">{item.topic}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-ink-400">{item.subject.name}</p>
              </div>
              <button
                type="button"
                onClick={() => toast(`Practice set for “${item.topic}” queued (demo).`, "info")}
                className="shrink-0 rounded-md border border-line px-2 py-1 text-[11px] font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-600 dark:text-ink-700"
              >
                Practice
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[11.5px] text-ink-400">
          <span>Practice sets are demonstrations. Real question banks arrive with the Step 2 backend.</span>
          <Link to="/exams" className="inline-flex items-center gap-1 font-semibold text-brand-600 dark:text-brand-300">
            <BookOpen className="h-3.5 w-3.5" /> Exam preparation
          </Link>
        </div>
      </Card>

      <Modal
        open={Boolean(subjectModal)}
        onClose={() => setSubjectModal(null)}
        title={subjectModal?.name ?? "Subject"}
        description={subjectModal ? `${subjectModal.code} · ${subjectModal.teacher}` : undefined}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400"
              onClick={() => subjectModal && void removeSubject(subjectModal.id)}
            >
              Delete subject
            </Button>
            <Button variant="outline" size="sm" onClick={() => subjectModal && openSubjectForm(subjectModal)}>
              Edit
            </Button>
            <Button size="sm" onClick={() => setSubjectModal(null)}>
              Close
            </Button>
          </>
        }
      >
        {subjectModal ? (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Average", value: `${subjectModal.grade}%` },
                { label: "Predicted", value: `Grade ${subjectModal.predicted}` },
                { label: "Credits", value: subjectModal.credits },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-line bg-surface-muted p-3">
                  <p className="text-[11px] uppercase tracking-wide text-ink-400">{stat.label}</p>
                  <p className="mt-1 text-[16px] font-semibold text-ink-900">{stat.value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink-400">
                Topics to strengthen
              </p>
              <ul className="space-y-2">
                {subjectModal.weakTopics.map((topic) => (
                  <li key={topic} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[13px]">
                    <span className="text-ink-700">{topic}</span>
                    <Badge tone={subjectModal.grade < 90 ? "warning" : "brand"} className="normal-case tracking-normal">
                      {subjectModal.grade < 90 ? "Needs work" : "Review"}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2.5 text-[12.5px]">
              <span className="text-ink-500">Next class</span>
              <span className="font-semibold text-ink-900">{subjectModal.nextClass}</span>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add an assessment"
        description="Stored in this session's demo state only."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" form="assessment-form" disabled={!title.trim()}>
              Add assessment
            </Button>
          </>
        }
      >
        <form id="assessment-form" onSubmit={handleAddAssessment} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="assessment-title" className="sm:col-span-2">
            <Input
              id="assessment-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Trigonometry unit test"
              required
            />
          </Field>
          <Field label="Subject" htmlFor="assessment-subject">
            <Select id="assessment-subject" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Type" htmlFor="assessment-type">
            <Select id="assessment-type" value={type} onChange={(event) => setType(event.target.value as AssessmentType)}>
              {assessmentTypes.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due date" htmlFor="assessment-due">
            <Input id="assessment-due" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          </Field>
          <Field label="Weighting (%)" htmlFor="assessment-weight">
            <Input
              id="assessment-weight"
              type="number"
              min={0}
              max={100}
              value={weighting}
              onChange={(event) => setWeighting(event.target.value)}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={subjectFormOpen}
        onClose={() => setSubjectFormOpen(false)}
        title={editingSubjectId ? "Edit subject" : "Add a subject"}
        description="Subjects organise assessments, grades, tasks and notebooks."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSubjectFormOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" form="subject-form" disabled={!subjectDraft.name.trim() || busy}>
              {busy ? "Saving…" : editingSubjectId ? "Save subject" : "Add subject"}
            </Button>
          </>
        }
      >
        <form id="subject-form" onSubmit={submitSubject} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Subject name" htmlFor="subject-name" className="sm:col-span-2">
            <Input
              id="subject-name"
              value={subjectDraft.name}
              onChange={(event) => setSubjectDraft((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. Mathematics AA"
              required
            />
          </Field>
          <Field label="Code" htmlFor="subject-code" hint="optional">
            <Input
              id="subject-code"
              value={subjectDraft.code}
              onChange={(event) => setSubjectDraft((current) => ({ ...current, code: event.target.value }))}
              placeholder="MATH-HL"
            />
          </Field>
          <Field label="Teacher" htmlFor="subject-teacher">
            <Input
              id="subject-teacher"
              value={subjectDraft.teacher}
              onChange={(event) => setSubjectDraft((current) => ({ ...current, teacher: event.target.value }))}
              placeholder="Dr. Osei"
            />
          </Field>
          <Field label="Credits" htmlFor="subject-credits">
            <Input
              id="subject-credits"
              type="number"
              min={0}
              max={20}
              value={subjectDraft.credits}
              onChange={(event) => setSubjectDraft((current) => ({ ...current, credits: event.target.value }))}
            />
          </Field>
          <Field label="Target grade (%)" htmlFor="subject-target">
            <Input
              id="subject-target"
              type="number"
              min={0}
              max={100}
              value={subjectDraft.targetGrade}
              onChange={(event) => setSubjectDraft((current) => ({ ...current, targetGrade: event.target.value }))}
            />
          </Field>
          <Field label="Colour" htmlFor="subject-color" className="sm:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              {["#4F46E5", "#0D9488", "#0284C7", "#7C3AED", "#D97706", "#E11D48"].map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Use colour ${swatch}`}
                  aria-pressed={subjectDraft.color === swatch}
                  onClick={() => setSubjectDraft((current) => ({ ...current, color: swatch }))}
                  className={cn(
                    "h-7 w-7 rounded-full transition",
                    subjectDraft.color === swatch && "ring-2 ring-brand-400 ring-offset-2 ring-offset-surface",
                  )}
                  style={{ background: swatch }}
                />
              ))}
            </div>
          </Field>
        </form>
      </Modal>
    </>
  );
}
