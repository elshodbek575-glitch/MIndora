import {
  ArrowRight,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileType2,
  Layers,
  MoreHorizontal,
  Network,
  NotebookPen,
  Plus,
  Presentation,
  ScrollText,
  Send,
  Sparkles,
  StickyNote,
  Trash2,
  UploadCloud,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Dropdown } from "@/components/ui/Dropdown";
import { DemoBadge, EmptyState, PageHeader, Skeleton } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { ChatMessage } from "@/types";
import { cn } from "@/utils/cn";
import { formatDate, uid } from "@/utils/format";

const sourceIcons = {
  PDF: FileText,
  Document: FileType2,
  Slides: Presentation,
  Notes: StickyNote,
} as const;

const sourceTones = {
  PDF: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  Document: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
  Slides: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  Notes: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
} as const;

const notebookColors = ["#4F46E5", "#0D9488", "#0284C7", "#7C3AED", "#D97706", "#E11D48"];

const toolInfo = [
  { id: "summary", title: "Summary", description: "Condense sources into an exam-ready brief.", icon: ScrollText },
  { id: "flashcards", title: "Flashcards", description: "Active recall cards from this notebook.", icon: Layers },
  { id: "quiz", title: "Quiz", description: "Practice questions with instant feedback.", icon: Sparkles },
  { id: "mindmap", title: "Mind map", description: "See how concepts connect at a glance.", icon: Network },
] as const;

type ToolId = (typeof toolInfo)[number]["id"];

const flashcards = [
  { question: "What does integration by parts derive from?", answer: "The product rule for differentiation." },
  { question: "When is substitution the best first move?", answer: "When the integrand contains a function and its derivative." },
  { question: "What does a definite integral represent geometrically?", answer: "The signed area between the curve and the x-axis." },
  { question: "How do you handle improper integrals?", answer: "Replace the infinite limit with a variable and take a limit." },
];

const quizQuestions = [
  {
    question: "Which method solves ∫x·eˣ dx most directly?",
    options: ["Substitution", "Integration by parts", "Partial fractions", "Trigonometric identity"],
    answer: 1,
  },
  {
    question: "What is the derivative of sin(2x)?",
    options: ["cos(2x)", "2cos(2x)", "−2cos(2x)", "2sin(2x)"],
    answer: 1,
  },
  {
    question: "A graph traversal that uses a queue is called:",
    options: ["Depth-first search", "Breadth-first search", "Dijkstra's algorithm", "Topological sort"],
    answer: 1,
  },
];

export function StudySpacePage() {
  const {
    notebooks,
    subjects,
    addNotebook,
    renameNotebook,
    deleteNotebook,
    uploadNotebookFile,
    deleteNotebookFile,
    mode,
  } = useStudentOs();
  const { toast } = useToast();

  const [category, setCategory] = useState("all");
  const [activeId, setActiveId] = useState(notebooks[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<{ id: string; title: string } | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [tool, setTool] = useState<ToolId | null>(null);
  const [toolLoading, setToolLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [flashIndex, setFlashIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(subjects[0]?.name ?? "");
  const [summary, setSummary] = useState("");
  const [color, setColor] = useState(notebookColors[0]);

  const categories = Array.from(new Set(notebooks.map((notebook) => notebook.subject)));
  const visibleNotebooks = category === "all" ? notebooks : notebooks.filter((notebook) => notebook.subject === category);
  const activeNotebook = notebooks.find((notebook) => notebook.id === activeId) ?? notebooks[0];

  useEffect(() => {
    if (!notebooks.find((notebook) => notebook.id === activeId) && notebooks[0]) {
      setActiveId(notebooks[0].id);
    }
  }, [notebooks, activeId]);

  useEffect(() => {
    if (!activeNotebook) return;
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: `I have ${activeNotebook.sources.length || 0} source${activeNotebook.sources.length === 1 ? "" : "s"} in “${activeNotebook.title}”. Ask me to summarise, explain a concept or suggest revision questions. This is a canned demo response — no AI model is connected.`,
        time: "just now",
      },
    ]);
    setDraft("");
    setThinking(false);
    setFlashIndex(0);
    setRevealed(false);
    setQuizAnswers({});
  }, [activeId, activeNotebook]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, thinking]);

  const openTool = (id: ToolId) => {
    setTool(id);
    setToolLoading(true);
    setFlashIndex(0);
    setRevealed(false);
    setQuizAnswers({});
    window.setTimeout(() => setToolLoading(false), 650);
  };

  const sources = activeNotebook ? activeNotebook.sources : [];

  const handleUpload = async (files: FileList | null) => {
    if (!files || !activeNotebook || !files.length) return;
    if (mode === "demo") {
      toast("Demo mode does not upload files. Connect Firebase in Setup to store documents.", "error");
      return;
    }
    setUploadPercent(0);
    let uploaded = 0;
    for (const file of Array.from(files)) {
      const ok = await uploadNotebookFile(activeNotebook.id, file, (percent) => setUploadPercent(percent));
      if (ok) uploaded += 1;
    }
    setUploadPercent(null);
    if (uploaded) {
      toast(`${uploaded} file${uploaded > 1 ? "s" : ""} uploaded to “${activeNotebook.title}”.`);
    }
  };

  const removeSource = async (sourceId: string) => {
    const removed = await deleteNotebookFile(sourceId);
    if (removed) toast("File removed.", "info");
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const saved = await addNotebook({
      title: title.trim(),
      subject: subject || "Unassigned",
      summary: summary.trim() || "No summary yet. Add sources to get started.",
      color,
    });
    if (!saved) return;
    toast("Notebook created.");
    setTitle("");
    setSummary("");
    setCreateOpen(false);
  };

  const handleRename = async (event: FormEvent) => {
    event.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    const saved = await renameNotebook(renameTarget.id, renameValue.trim());
    if (!saved) return;
    toast("Notebook renamed.");
    setRenameTarget(null);
  };

  const sendMessage = (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || thinking || !activeNotebook) return;
    const userMessage: ChatMessage = { id: uid("msg"), role: "user", content, time: "now" };
    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setThinking(true);

    const lower = content.toLowerCase();
    let reply = `This is a demo response. In “${activeNotebook.title}”, I would run retrieval over your sources and cite the exact pages. Real AI connects in a later step.`;
    if (lower.includes("summar") || lower.includes("summarize")) {
      reply = `Demo summary: this notebook covers ${activeNotebook.title.toLowerCase()}. Key threads are the worked examples, the two source documents and the practice patterns you flagged. A real summary would quote page-level evidence from ${sources.length} sources.`;
    } else if (lower.includes("quiz") || lower.includes("test")) {
      reply = "Demo suggestion: start with 5 recall questions on the definitions, then 3 applied problems, then one full past-paper question under timed conditions. Open the Quiz tool to see a sample.";
    } else if (lower.includes("flashcard")) {
      reply = "Demo suggestion: create one card per key definition and one per worked example. Keep answers under 15 words so recall stays active. Open the Flashcards tool to try four samples.";
    } else if (lower.includes("explain")) {
      reply = "In demo mode I can show the shape of an explanation: define the idea, give one concrete example, then state where it breaks down. Connect a model and your sources for real explanations with citations.";
    }

    window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        { id: uid("msg"), role: "assistant", content: reply, time: "now" },
      ]);
      setThinking(false);
    }, 900);
  };

  const quizScore = Object.entries(quizAnswers).filter(
    ([index, answer]) => quizQuestions[Number(index)].answer === answer,
  ).length;

  return (
    <>
      <PageHeader
        eyebrow="StudySpace"
        title="Your study workspace"
        description="Collect sources, organise notebooks by subject and turn material into summaries, cards and quizzes."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New notebook
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-start gap-3 rounded-xl2 border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-500/25 dark:bg-amber-500/[0.07]">
        <Bot className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold text-amber-900 dark:text-amber-200">
            AI study assistant and generated study tools are a demo
          </p>
          <p className="mt-0.5 text-[11.5px] leading-5 text-amber-800/80 dark:text-amber-200/70">
            Responses are hard-coded examples. No language model, embeddings or file processing are connected. Documents
            are stored privately in Cloud Storage for Firebase when the backend is configured.
          </p>
        </div>
        <Badge tone="warning" className="shrink-0">Demo mode</Badge>
      </div>

      <Tabs
        className="mb-3"
        ariaLabel="Filter notebooks by subject"
        value={category}
        onChange={setCategory}
        items={[
          { id: "all", label: "All notebooks", count: notebooks.length },
          ...categories.map((entry) => ({
            id: entry,
            label: entry,
            count: notebooks.filter((notebook) => notebook.subject === entry).length,
          })),
        ]}
      />

      {visibleNotebooks.length === 0 ? (
        <Card>
          <EmptyState
            icon={NotebookPen}
            title="No notebooks in this subject"
            description="Create a notebook to start collecting sources and study material."
            action={<Button size="sm" onClick={() => setCreateOpen(true)}>New notebook</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {visibleNotebooks.map((notebook) => {
            const active = notebook.id === activeNotebook?.id;
            const sourceCount = notebook.sources.length;
            return (
              <div
                key={notebook.id}
                className={cn(
                  "group relative flex flex-col rounded-xl2 border bg-surface shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift",
                  active ? "border-brand-400 ring-1 ring-brand-400/30" : "border-line hover:border-line-strong",
                )}
              >
                <span
                  className="h-[3px] w-full shrink-0 rounded-t-[13px]"
                  style={{ background: notebook.color }}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => setActiveId(notebook.id)}
                  className="flex flex-1 flex-col p-4 text-left"
                  aria-pressed={active}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                      {notebook.subject}
                    </span>
                    <Badge tone={active ? "brand" : "neutral"} className="normal-case tracking-normal">
                      {active ? "Open" : "Select"}
                    </Badge>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[13.5px] font-semibold leading-5 text-ink-900">
                    {notebook.title}
                  </p>
                  <p className="mt-1 line-clamp-2 flex-1 text-[11.5px] leading-5 text-ink-500">{notebook.summary}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-ink-400">
                    <span>{sourceCount} sources · {notebook.pages} pages</span>
                    <span>{formatDate(notebook.updated, "d MMM")}</span>
                  </div>
                </button>
                <div className="absolute right-2 top-3">
                  <Dropdown
                    label={`${notebook.title} actions`}
                    trigger={({ toggle }) => (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggle();
                        }}
                        aria-label={`Notebook actions for ${notebook.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-surface/90 text-ink-400 opacity-0 shadow-sm transition hover:bg-surface hover:text-ink-900 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    )}
                    options={[
                      {
                        id: "open",
                        label: "Open in workspace",
                        icon: <ArrowRight className="h-3.5 w-3.5" />,
                        onSelect: () => setActiveId(notebook.id),
                      },
                      {
                        id: "rename",
                        label: "Rename notebook",
                        onSelect: () => {
                          setRenameTarget({ id: notebook.id, title: notebook.title });
                          setRenameValue(notebook.title);
                        },
                      },
                      {
                        id: "delete",
                        label: "Delete notebook",
                        icon: <Trash2 className="h-3.5 w-3.5" />,
                        tone: "danger",
                        onSelect: () => setDeleteId(notebook.id),
                      },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeNotebook ? (
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="space-y-4 xl:col-span-2">
            <Card>
              <CardHeader
                title="Sources"
                description={`${sources.length} files in “${activeNotebook.title}”`}
                icon={<FileText className="h-4 w-4" />}
                action={<DemoBadge label="Sample files" />}
              />
              <div className="p-5">
                <div
                  className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-muted px-4 py-7 text-center transition hover:border-brand-300 hover:bg-brand-50/40 dark:hover:bg-brand-500/[0.06]"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleUpload(event.dataTransfer.files);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") fileInputRef.current?.click();
                  }}
                  aria-label="Upload files to this notebook"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-ink-400 transition group-hover:text-brand-500">
                    <UploadCloud className="h-5 w-5" />
                  </span>
                  <p className="mt-2.5 text-[13px] font-medium text-ink-900">
                    Drop files here or <span className="text-brand-600 dark:text-brand-300">browse</span>
                  </p>
                  <p className="mt-1 text-[11.5px] text-ink-400">
                    {uploadPercent !== null
                      ? `Uploading… ${uploadPercent}%`
                      : "PDF, DOC, DOCX, PPT, PPTX, TXT or MD · max 25 MB"}
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md"
                    disabled={uploadPercent !== null}
                    onChange={(event) => {
                      handleUpload(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {sources.map((source) => {
                    const Icon = sourceIcons[source.kind];
                    const removable = true;
                    return (
                      <div
                        key={source.id}
                        className="group flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 transition hover:border-line-strong"
                      >
                        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-md", sourceTones[source.kind])}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          {source.url ? (
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="block truncate text-[12px] font-medium text-ink-900 hover:text-brand-600"
                            >
                              {source.name}
                            </a>
                          ) : (
                            <p className="truncate text-[12px] font-medium text-ink-900">{source.name}</p>
                          )}
                          <p className="text-[11px] text-ink-400">{source.kind} · {source.size}</p>
                        </div>
                        {removable ? (
                          <button
                            type="button"
                            onClick={() => void removeSource(source.id)}
                            aria-label={`Remove ${source.name}`}
                            className="rounded p-1 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <Badge tone="neutral" className="hidden shrink-0 normal-case tracking-normal sm:inline-flex">Saved</Badge>
                        )}
                      </div>
                    );
                  })}
                  {sources.length === 0 ? (
                    <p className="rounded-lg border border-line bg-surface-muted px-3 py-6 text-center text-[12px] text-ink-400 sm:col-span-2">
                      No sources yet. Add a PDF or document to this notebook.
                    </p>
                  ) : null}
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Study tools"
                description="Turn this notebook into revision material."
                icon={<Sparkles className="h-4 w-4" />}
                action={<DemoBadge label="Generated demo" />}
              />
              <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
                {toolInfo.map((entry) => {
                  const Icon = entry.icon;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => openTool(entry.id)}
                      className="group flex flex-col items-start rounded-lg border border-line p-3.5 text-left transition hover:border-brand-300 hover:bg-brand-50/30 dark:hover:bg-brand-500/[0.06]"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-50 text-brand-500 transition group-hover:bg-brand-500 group-hover:text-white dark:bg-brand-500/15 dark:text-brand-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <p className="mt-2.5 text-[12.5px] font-semibold text-ink-900">{entry.title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-4 text-ink-400">{entry.description}</p>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          <Card className="flex h-[540px] flex-col xl:h-auto">
            <CardHeader
              title="Study assistant"
              description={activeNotebook.title}
              icon={<Bot className="h-4 w-4" />}
              action={<Badge tone="warning">Demo</Badge>}
            />
            <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn("flex gap-2.5", message.role === "user" ? "flex-row-reverse" : "flex-row")}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                      message.role === "user"
                        ? "bg-navy-900 text-white dark:bg-white dark:text-navy-900"
                        : "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300",
                    )}
                  >
                    {message.role === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                  </span>
                  <div
                    className={cn(
                      "max-w-[86%] rounded-xl px-3 py-2 text-[12px] leading-5",
                      message.role === "user"
                        ? "bg-brand-500 text-white"
                        : "border border-line bg-surface-muted text-ink-700",
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              {thinking ? (
                <div className="flex gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300">
                    <Bot className="h-3.5 w-3.5" />
                  </span>
                  <div className="flex items-center gap-1 rounded-xl border border-line bg-surface-muted px-3 py-3">
                    {[0, 150, 300].map((delay) => (
                      <span
                        key={delay}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-400"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
              <div ref={chatEndRef} />
            </div>
            <div className="border-t border-line px-4 py-3">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {["Summarise this notebook", "Make flashcards", "Suggest a quiz"].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDraft(prompt)}
                    className="rounded-full border border-line px-2.5 py-1 text-[10.5px] font-medium text-ink-500 transition hover:border-brand-300 hover:text-brand-600 dark:hover:text-brand-300"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              <form onSubmit={sendMessage} className="flex items-center gap-2">
                <Input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Ask about your sources…"
                  aria-label="Message the study assistant"
                  className="h-9 text-[12.5px]"
                />
                <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim() || thinking}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
              <p className="mt-2 text-[10.5px] leading-4 text-ink-400">
                Demo only — responses are canned. No AI provider is connected.
              </p>
            </div>
          </Card>
        </div>
      ) : null}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a notebook"
        description="Organise sources and study tools by subject."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="notebook-form" disabled={!title.trim()}>Create notebook</Button>
          </>
        }
      >
        <form id="notebook-form" onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Notebook title" htmlFor="notebook-title" className="sm:col-span-2">
            <Input
              id="notebook-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Organic chemistry — reaction mechanisms"
              required
            />
          </Field>
          <Field label="Subject" htmlFor="notebook-subject">
            <Select id="notebook-subject" value={subject} onChange={(event) => setSubject(event.target.value)}>
              {subjects.map((entry) => (
                <option key={entry.id} value={entry.name}>{entry.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Colour">
            <div className="flex h-9.5 items-center gap-2">
              {notebookColors.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  aria-label={`Use colour ${swatch}`}
                  aria-pressed={color === swatch}
                  className={cn(
                    "h-6 w-6 rounded-full transition-transform hover:scale-110",
                    color === swatch && "ring-2 ring-offset-2 ring-offset-surface",
                  )}
                  style={{ background: swatch, boxShadow: color === swatch ? `0 0 0 2px ${swatch}` : undefined }}
                >
                  {color === swatch ? <Check className="mx-auto h-3.5 w-3.5 text-white" /> : null}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Summary" htmlFor="notebook-summary" className="sm:col-span-2">
            <Textarea
              id="notebook-summary"
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              placeholder="What will this notebook hold?"
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete this notebook?"
        description="The notebook and its uploaded documents will be deleted."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button
              variant="danger"
              size="sm"
              onClick={async () => {
                if (deleteId) {
                  const removed = await deleteNotebook(deleteId);
                  if (!removed) return;
                  toast("Notebook deleted.", "info");
                }
                setDeleteId(null);
              }}
            >
              Delete notebook
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-6 text-ink-500">
          You can create a new notebook at any time. Uploaded files are removed from storage as well.
        </p>
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename notebook"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button size="sm" type="submit" form="rename-notebook" disabled={!renameValue.trim()}>Save name</Button>
          </>
        }
      >
        <form id="rename-notebook" onSubmit={handleRename}>
          <Field label="Notebook title" htmlFor="rename-title">
            <Input
              id="rename-title"
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              required
              autoFocus
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={tool !== null}
        onClose={() => setTool(null)}
        title={toolInfo.find((entry) => entry.id === tool)?.title ?? "Study tool"}
        description={activeNotebook ? `${activeNotebook.title} · generated demo output` : "Generated demo output"}
        size="md"
        footer={
          <>
            <DemoBadge label="Not real AI output" />
            <Button variant="outline" size="sm" onClick={() => setTool(null)}>Close</Button>
          </>
        }
      >
        {toolLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : null}

        {!toolLoading && tool === "summary" ? (
          <div className="space-y-4">
            <p className="text-[13px] leading-6 text-ink-700">
              <span className="font-semibold text-ink-900">Demo summary.</span> This notebook brings together{" "}
              {sources.length} sources on {activeNotebook?.subject.toLowerCase()}. The main threads are core
              definitions, worked examples and the exam patterns you have flagged for revision.
            </p>
            <ul className="space-y-2">
              {[
                "Core idea: apply the method only after checking the conditions in the source notes.",
                "Worked examples follow a consistent three-step structure: identify, transform, verify.",
                "Two topics recur in practice questions and are worth a dedicated review block.",
              ].map((line) => (
                <li key={line} className="flex gap-2 text-[12.5px] leading-5 text-ink-600">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  {line}
                </li>
              ))}
            </ul>
            <p className="rounded-lg bg-surface-muted px-3 py-2 text-[11.5px] leading-5 text-ink-400">
              Real source-grounded summaries will be generated server-side once AI and file storage are connected.
            </p>
          </div>
        ) : null}

        {!toolLoading && tool === "flashcards" ? (
          <div>
            <div className="flex min-h-[170px] items-center justify-center rounded-xl border border-line bg-surface-muted px-5 py-6 text-center">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  Card {flashIndex + 1} of {flashcards.length}
                </p>
                <p className="mt-3 text-[14px] font-medium leading-6 text-ink-900">
                  {revealed ? flashcards[flashIndex].answer : flashcards[flashIndex].question}
                </p>
                {!revealed ? (
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="mt-4 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink-700 transition hover:bg-surface-muted"
                  >
                    Reveal answer
                  </button>
                ) : (
                  <span className="mt-4 inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    Demo answer
                  </span>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                onClick={() => {
                  setFlashIndex((index) => (index - 1 + flashcards.length) % flashcards.length);
                  setRevealed(false);
                }}
              >
                Previous
              </Button>
              <span className="text-[11.5px] text-ink-400">Click a card to test recall</span>
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                onClick={() => {
                  setFlashIndex((index) => (index + 1) % flashcards.length);
                  setRevealed(false);
                }}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}

        {!toolLoading && tool === "quiz" ? (
          <div className="space-y-5">
            {quizQuestions.map((question, questionIndex) => {
              const chosen = quizAnswers[questionIndex];
              return (
                <div key={question.question}>
                  <p className="text-[12.5px] font-medium text-ink-900">
                    {questionIndex + 1}. {question.question}
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {question.options.map((option, optionIndex) => {
                      const isChosen = chosen === optionIndex;
                      const isCorrect = question.answer === optionIndex;
                      const answered = chosen !== undefined;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setQuizAnswers((current) => ({ ...current, [questionIndex]: optionIndex }))}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-left text-[12px] transition",
                            !answered && "border-line text-ink-700 hover:border-brand-300 hover:bg-brand-50/40 dark:hover:bg-brand-500/[0.06]",
                            answered && isCorrect && "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200",
                            answered && isChosen && !isCorrect && "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200",
                            answered && !isChosen && !isCorrect && "border-line text-ink-400",
                          )}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2.5">
              <span className="text-[12px] text-ink-500">
                Score: {quizScore} / {quizQuestions.length} (demo)
              </span>
              <button
                type="button"
                onClick={() => setQuizAnswers({})}
                className="text-[12px] font-semibold text-brand-600 dark:text-brand-300"
              >
                Reset
              </button>
            </div>
          </div>
        ) : null}

        {!toolLoading && tool === "mindmap" ? (
          <div className="rounded-xl border border-line bg-surface-muted p-4">
            <div className="mx-auto w-fit rounded-lg bg-brand-500 px-3 py-2 text-[12px] font-semibold text-white">
              {activeNotebook?.title ?? "Notebook"}
            </div>
            <div className="mx-auto mt-1 h-5 w-px bg-line-strong" aria-hidden="true" />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { title: "Core concepts", leaves: ["Definitions", "Conditions", "Key formulas"] },
                { title: "Worked examples", leaves: ["Steps", "Common traps", "Variants"] },
                { title: "Exam practice", leaves: ["Past questions", "Timing", "Weak topics"] },
              ].map((branch) => (
                <div key={branch.title} className="rounded-lg border border-line bg-surface p-3">
                  <p className="text-[12px] font-semibold text-ink-900">{branch.title}</p>
                  <ul className="mt-1.5 space-y-1">
                    {branch.leaves.map((leaf) => (
                      <li key={leaf} className="flex items-center gap-1.5 text-[11px] text-ink-500">
                        <span className="h-1 w-1 rounded-full bg-brand-400" />
                        {leaf}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-3 text-center text-[10.5px] text-ink-400">Demo structure — not generated from your files.</p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
