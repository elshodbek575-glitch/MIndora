import { differenceInCalendarDays, parseISO } from "date-fns";
import { AlarmClock, Brain, CheckCircle2, ClipboardCheck, Clock, Play, RotateCcw, Target, Timer } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { DemoBadge, PageHeader, StatTile } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Progress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";

const simulationQuestions = [
  {
    question: "Evaluate ∫ x·eˣ dx.",
    options: ["x·eˣ − eˣ + C", "x·eˣ + eˣ + C", "eˣ + C", "x²·eˣ/2 + C"],
    answer: 0,
  },
  {
    question: "A gas doubles its volume at constant temperature. Its pressure:",
    options: ["Doubles", "Halves", "Stays the same", "Quadruples"],
    answer: 1,
  },
  {
    question: "Binary search on a sorted array of n elements runs in:",
    options: ["O(n)", "O(n log n)", "O(log n)", "O(1)"],
    answer: 2,
  },
  {
    question: "Which is the derivative of ln(3x)?",
    options: ["1/(3x)", "3/x", "1/x", "ln(3)"],
    answer: 2,
  },
  {
    question: "The standard deviation of a data set measures:",
    options: ["The median", "Spread around the mean", "The most common value", "The range only"],
    answer: 1,
  },
];

export function ExamsPage() {
  const { toast } = useToast();
  const {
    revisionTopics: revision,
    toggleRevisionTopic,
    addRevisionTopic,
    setRevisionConfidence,
    savePracticeResult,
    subjects,
    subjectById,
    assessments,
  } = useStudentOs();
  const examAssessments = assessments.filter((assessment) =>
    ["Exam", "Quiz"].includes(assessment.type),
  );
  const [examId, setExamId] = useState(examAssessments[0]?.id ?? "");
  const [newTopic, setNewTopic] = useState("");
  const [simOpen, setSimOpen] = useState(false);
  const [simSubject, setSimSubject] = useState(subjects[0]?.id ?? "");
  const [simStarted, setSimStarted] = useState(false);
  const [simIndex, setSimIndex] = useState(0);
  const [simAnswers, setSimAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(600);

  const selectedExamId = examAssessments.some((exam) => exam.id === examId) ? examId : (examAssessments[0]?.id ?? "");
  const currentExam = examAssessments.find((exam) => exam.id === selectedExamId);
  const examTopics = revision.filter((topic) => topic.examId === selectedExamId);
  const doneTopics = examTopics.filter((topic) => topic.done).length;
  const allDone = revision.filter((topic) => topic.done).length;

  const nearest = useMemo(() => {
    const sorted = [...examAssessments].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return sorted[0];
  }, [examAssessments]);
  const daysToNearest = nearest
    ? Math.max(0, differenceInCalendarDays(parseISO(nearest.dueDate), new Date()))
    : 0;

  useEffect(() => {
    if (!simOpen || !simStarted) return;
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => setSecondsLeft((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [simOpen, simStarted, secondsLeft]);

  const startSimulation = () => {
    setSimStarted(true);
    setSimIndex(0);
    setSimAnswers({});
    setSecondsLeft(600);
  };

  const closeSimulation = () => {
    setSimOpen(false);
    setSimStarted(false);
    setSimIndex(0);
    setSimAnswers({});
    setSecondsLeft(600);
  };

  const toggleTopic = async (id: string) => {
    await toggleRevisionTopic(id);
  };

  const handleAddTopic = async (event: FormEvent) => {
    event.preventDefault();
    if (!newTopic.trim() || !selectedExamId) return;
    const saved = await addRevisionTopic({
      topic: newTopic.trim(),
      assessmentId: selectedExamId,
      confidence: "medium",
    });
    if (saved) setNewTopic("");
  };

  const confidenceCounts = {
    low: examTopics.filter((topic) => topic.confidence === "low").length,
    medium: examTopics.filter((topic) => topic.confidence === "medium").length,
    high: examTopics.filter((topic) => topic.confidence === "high").length,
  };

  const simScore = Object.entries(simAnswers).filter(
    ([index, answer]) => simulationQuestions[Number(index)].answer === answer,
  ).length;
  const finished = Object.keys(simAnswers).length === simulationQuestions.length;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  return (
    <>
      <PageHeader
        eyebrow="Exam preparation"
        title="Prepare with intent"
        description="Know what is coming, what you have revised and where your confidence is weakest — then practise under real conditions."
        actions={
          <Button size="sm" leftIcon={<Play className="h-4 w-4" />} onClick={() => setSimOpen(true)}>
            Open simulator
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Upcoming exams" value={examAssessments.filter((exam) => exam.status === "upcoming").length} icon={ClipboardCheck} hint="Next three weeks" />
        <StatTile
          label="Days to next exam"
          value={nearest ? daysToNearest : "—"}
          icon={AlarmClock}
          tone={daysToNearest <= 7 ? "warning" : "brand"}
          hint={nearest?.title ?? "No exams scheduled"}
        />
        <StatTile
          label="Revision complete"
          value={revision.length ? Math.round((allDone / revision.length) * 100) : 0}
          suffix="%"
          icon={CheckCircle2}
          tone="success"
          hint={`${allDone}/${revision.length} topics checked`}
        />
        <StatTile label="Low confidence" value={confidenceCounts.low} icon={Brain} tone="warning" hint="Prioritise these first" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Upcoming assessments" description="Exams and quizzes with countdowns." icon={<ClipboardCheck className="h-4 w-4" />} />
          <ul className="divide-y divide-line">
            {examAssessments
              .filter((exam) => exam.status !== "graded")
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
              .map((exam) => {
                const subject = subjectById(exam.subjectId);
                const days = Math.max(0, differenceInCalendarDays(parseISO(exam.dueDate), new Date()));
                return (
                  <li key={exam.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-surface-muted">
                      <span className="text-[14px] font-bold leading-none text-ink-900">{formatDate(exam.dueDate, "d")}</span>
                      <span className="mt-0.5 text-[9px] font-semibold uppercase leading-none text-ink-400">{formatDate(exam.dueDate, "MMM")}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ink-900">{exam.title}</p>
                      <p className="mt-0.5 text-[11.5px] text-ink-400">
                        {subject.name} · {exam.type} · {exam.weighting}% weight {exam.room ? `· ${exam.room}` : ""}
                      </p>
                    </div>
                    <Badge tone={days <= 3 ? "danger" : days <= 7 ? "warning" : "neutral"} className="normal-case tracking-normal">
                      {days === 0 ? "Today" : `${days} days`}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setExamId(exam.id);
                        document.getElementById("revision-plan")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      Revise
                    </Button>
                  </li>
                );
              })}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Confidence profile" description={`${examTopics.length} topics in this exam`} icon={<Target className="h-4 w-4" />} />
          <div className="space-y-4 p-5">
            {[
              { label: "High confidence", value: confidenceCounts.high, tone: "success" as const },
              { label: "Medium confidence", value: confidenceCounts.medium, tone: "warning" as const },
              { label: "Low confidence", value: confidenceCounts.low, tone: "danger" as const },
            ].map((entry) => (
              <div key={entry.label}>
                <div className="mb-1 flex items-center justify-between text-[12px]">
                  <span className="text-ink-500">{entry.label}</span>
                  <span className="font-semibold tabular-nums text-ink-900">{entry.value}</span>
                </div>
                <Progress value={examTopics.length ? (entry.value / examTopics.length) * 100 : 0} tone={entry.tone} size="sm" label={entry.label} />
              </div>
            ))}
            <div className="rounded-lg bg-surface-muted px-3 py-2.5 text-[11.5px] leading-5 text-ink-500">
              Focus first on low-confidence topics, then re-test with a timed section. Confidence is self-reported in this demo.
            </div>
          </div>
        </Card>
      </div>

      <div id="revision-plan" className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revision checklist"
            description={
              currentExam
                ? `${doneTopics} of ${examTopics.length} topics complete for ${currentExam.title}`
                : "Add an exam or quiz in Academics to build a revision plan"
            }
            action={
              <Tabs
                variant="pill"
                ariaLabel="Select exam"
                value={selectedExamId}
                onChange={setExamId}
                items={examAssessments
                  .filter((exam) => exam.status !== "graded")
                  .map((exam) => ({ id: exam.id, label: exam.type }))}
              />
            }
          />
          <div className="px-5 py-4">
            <Progress value={examTopics.length ? (doneTopics / examTopics.length) * 100 : 0} showValue label="Revision progress" />
            {selectedExamId ? (
              <form onSubmit={handleAddTopic} className="mt-4 flex flex-wrap items-center gap-2">
                <Input
                  value={newTopic}
                  onChange={(event) => setNewTopic(event.target.value)}
                  placeholder="Add a revision topic…"
                  aria-label="New revision topic"
                  className="h-8 min-w-[180px] flex-1 text-[12px]"
                />
                <Button size="sm" variant="outline" type="submit" disabled={!newTopic.trim()}>
                  Add topic
                </Button>
              </form>
            ) : null}
            <ul className="mt-4 space-y-2">
              {examTopics.map((topic) => (
                <li
                  key={topic.id}
                  className={cn(
                    "flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2.5 transition",
                    topic.done ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/[0.06]" : "border-line",
                  )}
                >
                  <Checkbox checked={topic.done} onChange={() => toggleTopic(topic.id)} label="" className="shrink-0" />
                  <span className={cn("min-w-0 flex-1 text-[12.5px]", topic.done ? "text-ink-400 line-through" : "text-ink-900")}>
                    {topic.topic}
                  </span>
                  <select
                    value={topic.confidence}
                    onChange={(event) =>
                      void setRevisionConfidence(
                        topic.id,
                        event.target.value as "low" | "medium" | "high",
                      )
                    }
                    aria-label={`Confidence for ${topic.topic}`}
                    className={cn(
                      "h-7 shrink-0 rounded-md border px-1.5 text-[11px] font-semibold capitalize",
                      topic.confidence === "low"
                        ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                        : topic.confidence === "medium"
                          ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
                    )}
                  >
                    <option value="low">low</option>
                    <option value="medium">medium</option>
                    <option value="high">high</option>
                  </select>
                </li>
              ))}
              {examTopics.length === 0 ? (
                <li className="rounded-lg bg-surface-muted px-3 py-6 text-center text-[12px] text-ink-400">
                  No checklist topics for this assessment yet.
                </li>
              ) : null}
            </ul>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Topics to study" description="Ordered by weakest confidence." icon={<Brain className="h-4 w-4" />} />
            <ul className="divide-y divide-line">
              {[...examTopics]
                .sort((a, b) => (a.confidence === "low" ? -1 : 1) - (b.confidence === "low" ? -1 : 1))
                .slice(0, 4)
                .map((topic) => (
                  <li key={topic.id} className="flex items-start gap-3 px-5 py-3">
                    <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", topic.confidence === "low" ? "bg-rose-500" : topic.confidence === "medium" ? "bg-amber-500" : "bg-emerald-500")} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-medium text-ink-900">{topic.topic}</p>
                      <p className="text-[11px] capitalize text-ink-400">{topic.confidence} confidence</p>
                    </div>
                    {topic.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : null}
                  </li>
                ))}
            </ul>
          </Card>

          <Card className="bg-navy-900 text-white">
            <div className="p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-brand-300">
                <Timer className="h-4 w-4" />
              </span>
              <p className="mt-3 text-[13.5px] font-semibold">Exam simulator</p>
              <p className="mt-1 text-[11.5px] leading-5 text-slate-400">
                10 minutes, 5 questions, no notes. A demo interface only — questions are fixed samples.
              </p>
              <Button
                size="sm"
                className="mt-3 w-full bg-white text-navy-900 hover:bg-slate-100"
                onClick={() => setSimOpen(true)}
                leftIcon={<Play className="h-3.5 w-3.5" />}
              >
                Start simulation
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={simOpen}
        onClose={closeSimulation}
        title="Exam simulator"
        description="Demo mode · fixed sample questions · 10 minute limit"
        footer={
          !simStarted ? (
            <>
              <DemoBadge label="Demo questions" />
              <Button size="sm" onClick={startSimulation}>
                Begin
              </Button>
            </>
          ) : finished || secondsLeft === 0 ? (
            <>
              <Button variant="outline" size="sm" onClick={startSimulation} leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>
                Retry
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  const saved = await savePracticeResult({
                    title: `Practice simulation${subjects.find((entry) => entry.id === simSubject) ? ` — ${subjects.find((entry) => entry.id === simSubject)?.name}` : ""}`,
                    score: simScore,
                    maximum: simulationQuestions.length,
                    durationSeconds: 600 - secondsLeft,
                    subjectId: simSubject || undefined,
                    assessmentId: selectedExamId || undefined,
                  });
                  if (saved) toast(`Simulation saved: ${simScore}/${simulationQuestions.length}.`);
                  closeSimulation();
                }}
              >
                Finish
              </Button>
            </>
          ) : (
            <>
              <span className="mr-auto inline-flex items-center gap-1.5 text-[12px] font-semibold tabular-nums text-ink-500">
                <Clock className="h-3.5 w-3.5" />
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </span>
              {simIndex < simulationQuestions.length - 1 ? (
                <Button size="sm" onClick={() => setSimIndex((index) => index + 1)}>Next question</Button>
              ) : (
                <Button size="sm" onClick={() => setSimIndex(simulationQuestions.length)}>Review</Button>
              )}
            </>
          )
        }
      >
        {!simStarted ? (
          <div className="space-y-4">
            <Field label="Practice subject" htmlFor="sim-subject">
              <Select id="sim-subject" value={simSubject} onChange={(event) => setSimSubject(event.target.value)}>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>{subject.name}</option>
                ))}
              </Select>
            </Field>
            <ul className="space-y-2 rounded-lg bg-surface-muted p-4 text-[12px] text-ink-600">
              <li>• 5 multiple-choice questions drawn from a fixed demo bank.</li>
              <li>• 10 minute countdown with no pause.</li>
              <li>• Answers and score are shown only at the end.</li>
              <li>• {subjectById(simSubject).name} practice · demo mode.</li>
            </ul>
          </div>
        ) : finished || simIndex >= simulationQuestions.length ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-surface-muted p-5 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Demo result</p>
              <p className="mt-2 text-[30px] font-semibold tabular-nums text-ink-900">
                {simScore}
                <span className="text-[16px] text-ink-400"> / {simulationQuestions.length}</span>
              </p>
              <p className="mt-1 text-[12px] text-ink-500">
                {simScore >= 4 ? "Strong pass — keep the momentum." : simScore >= 3 ? "A pass, but revisit weak topics." : "Review the topic list before the real exam."}
              </p>
            </div>
            <div className="space-y-3">
              {simulationQuestions.map((question, index) => {
                const chosen = simAnswers[index];
                const correct = chosen === question.answer;
                return (
                  <div key={question.question} className="rounded-lg border border-line p-3">
                    <p className="text-[12px] font-medium text-ink-900">{index + 1}. {question.question}</p>
                    <p className={cn("mt-1 text-[11.5px]", correct ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400")}>
                      {chosen === undefined ? "Not answered" : `Your answer: ${question.options[chosen]}`}
                    </p>
                    {!correct ? (
                      <p className="mt-0.5 text-[11.5px] text-ink-500">Correct: {question.options[question.answer]}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between text-[11.5px] text-ink-400">
              <span>Question {simIndex + 1} of {simulationQuestions.length}</span>
              <span>{simSubject ? subjectById(simSubject).name : ""}</span>
            </div>
            <Progress value={((simIndex + 1) / simulationQuestions.length) * 100} size="sm" label="Simulation progress" />
            {secondsLeft === 0 ? (
              <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                Time is up. Review your answers, then finish.
              </p>
            ) : null}
            <p className="mt-5 text-[14px] font-medium leading-6 text-ink-900">
              {simulationQuestions[simIndex].question}
            </p>
            <div className="mt-3 space-y-2">
              {simulationQuestions[simIndex].options.map((option, optionIndex) => (
                <button
                  key={option}
                  type="button"
                  disabled={secondsLeft === 0}
                  onClick={() =>
                    setSimAnswers((current) => ({ ...current, [simIndex]: optionIndex }))
                  }
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-[12.5px] transition disabled:opacity-60",
                    simAnswers[simIndex] === optionIndex
                      ? "border-brand-400 bg-brand-50 text-brand-800 dark:bg-brand-500/10 dark:text-brand-200"
                      : "border-line text-ink-700 hover:border-brand-300",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                      simAnswers[simIndex] === optionIndex
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-line-strong text-ink-400",
                    )}
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  {option}
                </button>
              ))}
            </div>
            <p className="mt-4 text-[10.5px] text-ink-400">
              Demo simulator — no question bank, grading logic or exam board integration is connected.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
