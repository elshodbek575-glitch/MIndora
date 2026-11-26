import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { Priority, TaskType } from "@/types";

const today = new Date().toISOString().slice(0, 10);

export function TaskModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { subjects, addTask } = useStudentOs();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dueDate, setDueDate] = useState(today);
  const [priority, setPriority] = useState<Priority>("medium");
  const [type, setType] = useState<TaskType>("homework");
  const [minutes, setMinutes] = useState("45");
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setTitle("");
    setSubjectId("");
    setDueDate(today);
    setPriority("medium");
    setType("homework");
    setMinutes("45");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    const saved = await addTask({
      title: title.trim(),
      subjectId,
      dueDate,
      priority,
      type,
      estimatedMinutes: Number(minutes) || 30,
    });
    setBusy(false);
    if (!saved) return;
    toast("Task added to your planner.");
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a task"
      description="Saved to your planner and counted in your workload."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button size="sm" form="task-form" type="submit" disabled={!title.trim() || busy}>
            {busy ? "Saving…" : "Add task"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Task name" htmlFor="task-title" className="sm:col-span-2">
          <Input
            id="task-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Finish calculus past paper, section B"
            autoFocus
            required
          />
        </Field>
        <Field label="Subject" htmlFor="task-subject" hint={subjects.length ? undefined : "no subjects yet"}>
          <Select
            id="task-subject"
            value={subjectId}
            onChange={(event) => setSubjectId(event.target.value)}
            disabled={!subjects.length}
          >
            <option value="">No subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Due date" htmlFor="task-due">
          <Input
            id="task-due"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </Field>
        <Field label="Priority" htmlFor="task-priority">
          <Select
            id="task-priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
        </Field>
        <Field label="Type" htmlFor="task-type">
          <Select id="task-type" value={type} onChange={(event) => setType(event.target.value as TaskType)}>
            <option value="homework">Homework</option>
            <option value="assignment">Assignment</option>
            <option value="study">Study session</option>
            <option value="personal">Personal</option>
          </Select>
        </Field>
        <Field label="Estimate (minutes)" htmlFor="task-minutes">
          <Input
            id="task-minutes"
            type="number"
            min={5}
            step={5}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
