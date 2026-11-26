import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { AssessmentStatus, Priority } from "@/types";

const assessmentTones: Record<AssessmentStatus, BadgeTone> = {
  upcoming: "brand",
  submitted: "info",
  graded: "success",
  overdue: "danger",
};

const assessmentLabels: Record<AssessmentStatus, string> = {
  upcoming: "Upcoming",
  submitted: "Submitted",
  graded: "Graded",
  overdue: "Overdue",
};

export function AssessmentStatusBadge({ status }: { status: AssessmentStatus }) {
  return (
    <Badge tone={assessmentTones[status]} dot>
      {assessmentLabels[status]}
    </Badge>
  );
}

const priorityTones: Record<Priority, BadgeTone> = {
  high: "danger",
  medium: "warning",
  low: "neutral",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <Badge tone={priorityTones[priority]} className="capitalize">
      {priority}
    </Badge>
  );
}

export function ConfidenceBadge({ confidence }: { confidence: "low" | "medium" | "high" }) {
  const tones: Record<typeof confidence, BadgeTone> = {
    low: "danger",
    medium: "warning",
    high: "success",
  };
  return <Badge tone={tones[confidence]}>{confidence} confidence</Badge>;
}

export function SubjectLabel({ color, name }: { color: string; name: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
      <span className="truncate">{name}</span>
    </span>
  );
}
