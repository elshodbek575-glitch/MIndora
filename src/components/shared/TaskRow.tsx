import { Check, Clock, Trash2 } from "lucide-react";
import { PriorityBadge, SubjectLabel } from "@/components/shared/StatusBadges";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { Task } from "@/types";
import { cn } from "@/utils/cn";
import { relativeDue } from "@/utils/format";

export function TaskRow({ task, compact = false }: { task: Task; compact?: boolean }) {
  const { toggleTask, deleteTask, subjectById } = useStudentOs();
  const { toast } = useToast();
  const subject = subjectById(task.subjectId);

  return (
    <div className="group flex items-start gap-3 border-b border-line/70 px-4 py-3 last:border-0 sm:px-5">
      <button
        type="button"
        onClick={async () => {
          const updated = await toggleTask(task.id);
          if (updated && !task.completed) toast(`Completed: ${task.title}`);
        }}
        aria-label={task.completed ? `Mark "${task.title}" as not complete` : `Complete "${task.title}"`}
        aria-pressed={task.completed}
        className={cn(
          "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-all",
          task.completed
            ? "border-emerald-500 bg-emerald-500 text-white"
            : "border-line-strong bg-surface text-transparent hover:border-brand-400 hover:text-brand-200",
        )}
      >
        <Check className="h-3 w-3" strokeWidth={3} />
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-[13px] font-medium leading-5 text-ink-900 transition",
            task.completed && "text-ink-400 line-through",
          )}
        >
          {task.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-400">
          <SubjectLabel color={subject.color} name={subject.name} />
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {relativeDue(task.dueDate)}
          </span>
          {!compact ? <span className="tabular-nums">{task.estimatedMinutes} min</span> : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <PriorityBadge priority={task.priority} />
        <button
          type="button"
          onClick={async () => {
            const removed = await deleteTask(task.id);
            if (removed) toast("Task removed from your planner.", "info");
          }}
          aria-label={`Delete "${task.title}"`}
          className="rounded p-1 text-ink-400 opacity-100 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 dark:hover:bg-rose-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
