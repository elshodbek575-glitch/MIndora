import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { navItems } from "@/data/navigation";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { cn } from "@/utils/cn";

interface Result {
  id: string;
  label: string;
  detail: string;
  to: string;
  kind: "Page" | "Subject" | "Task" | "Notebook" | "Next step";
}

const quickActions: Result[] = [
  {
    id: "qa1",
    label: "Add a task",
    detail: "Open the study planner",
    to: "/planner",
    kind: "Next step",
  },
  {
    id: "qa2",
    label: "Create a notebook",
    detail: "Open StudySpace",
    to: "/studyspace",
    kind: "Next step",
  },
  {
    id: "qa3",
    label: "Review exam plan",
    detail: "Open exam preparation",
    to: "/exams",
    kind: "Next step",
  },
];

export function GlobalSearch({
  autoFocus = false,
  onNavigate,
  className,
}: {
  autoFocus?: boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  const navigate = useNavigate();
  const { subjects, tasks, notebooks } = useStudentOs();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (!typing && event.key === "/") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const results = useMemo<Result[]>(() => {
    const term = query.trim().toLowerCase();
    const pages = navItems.map<Result>((item) => ({
      id: `page-${item.to}`,
      label: item.label,
      detail: item.description,
      to: item.to,
      kind: "Page",
    }));
    const subjectResults = subjects.map<Result>((subject) => ({
      id: `subject-${subject.id}`,
      label: subject.name,
      detail: `${subject.teacher || "No teacher set"} · ${subject.grade ? `${subject.grade}% average` : "no grades yet"}`,
      to: "/academics",
      kind: "Subject",
    }));
    const taskResults = tasks.slice(0, 12).map<Result>((task) => ({
      id: `task-${task.id}`,
      label: task.title,
      detail: `Task · due ${task.dueDate}${task.completed ? " · completed" : ""}`,
      to: "/planner",
      kind: "Task",
    }));
    const notebookResults = notebooks.map<Result>((notebook) => ({
      id: `notebook-${notebook.id}`,
      label: notebook.title,
      detail: `Notebook · ${notebook.subject}`,
      to: "/studyspace",
      kind: "Notebook",
    }));
    const pool = [...pages, ...subjectResults, ...taskResults, ...notebookResults, ...quickActions];
    if (!term) {
      return [
        ...pages.filter((page) => ["/", "/academics", "/planner", "/studyspace"].includes(page.to)),
        ...quickActions.slice(0, 2),
      ];
    }
    return pool
      .filter((item) => `${item.label} ${item.detail} ${item.kind}`.toLowerCase().includes(term))
      .slice(0, 7);
  }, [query, subjects, tasks, notebooks]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const select = (result: Result) => {
    navigate(result.to);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
    onNavigate?.();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      select(results[activeIndex]);
    } else if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search subjects, pages, actions…"
          aria-label="Search StudentOS"
          role="combobox"
          aria-expanded={open}
          aria-controls="global-search-results"
          className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-14 text-[13px] text-ink-900 placeholder:text-ink-400 transition focus:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-500/12 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-ink-400 transition hover:bg-surface-muted hover:text-ink-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-ink-400 sm:block">
            ⌘K
          </kbd>
        )}
      </div>

      {open ? (
        <div
          id="global-search-results"
          className="absolute left-0 top-[calc(100%+8px)] z-50 w-full min-w-[320px] overflow-hidden rounded-xl border border-line bg-surface shadow-pop animate-scale-in"
        >
          <div className="max-h-[340px] overflow-y-auto p-1.5 scrollbar-thin">
            {results.length === 0 ? (
              <p className="px-3 py-6 text-center text-[13px] text-ink-500">
                No matches for “{query}”. Try a subject or page name.
              </p>
            ) : (
              results.map((result, index) => (
                <button
                  key={result.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => select(result)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                    index === activeIndex ? "bg-surface-muted" : "hover:bg-surface-muted/70",
                  )}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-[10px] font-semibold uppercase text-ink-400">
                    {result.kind === "Subject" ? "Sb" : result.kind === "Page" ? "Pg" : result.kind === "Task" ? "Tk" : result.kind === "Notebook" ? "Nb" : "Go"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-ink-900">
                      {result.label}
                    </span>
                    <span className="block truncate text-[11.5px] text-ink-400">{result.detail}</span>
                  </span>
                  {index === activeIndex ? (
                    <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-transparent" />
                  )}
                </button>
              ))
            )}
          </div>
          <div className="border-t border-line bg-surface-muted px-3 py-2 text-[11px] text-ink-400">
            Searching your workspace · ↑↓ to navigate · Enter to open
          </div>
        </div>
      ) : null}
    </div>
  );
}
