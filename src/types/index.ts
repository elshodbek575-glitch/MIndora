import type { LucideIcon } from "lucide-react";

export type NavGroup = "Workspace" | "Growth" | "System";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  group: NavGroup;
  description: string;
  badge?: string;
}

export type Priority = "high" | "medium" | "low";

export interface Subject {
  id: string;
  name: string;
  code: string;
  teacher: string;
  color: string;
  grade: number;
  predicted: string;
  trend: number;
  credits: number;
  weakTopics: string[];
  nextClass: string;
  description?: string;
  targetGrade?: number;
}

export type AssessmentStatus = "upcoming" | "submitted" | "graded" | "overdue";
export type AssessmentType = "Exam" | "Quiz" | "Assignment" | "Project" | "Presentation";

export interface Assessment {
  id: string;
  title: string;
  subjectId: string;
  type: AssessmentType;
  dueDate: string;
  weighting: number;
  status: AssessmentStatus;
  score?: number;
  room?: string;
  notes?: string;
}

export type TaskType = "homework" | "assignment" | "study" | "personal";

export interface Task {
  id: string;
  title: string;
  subjectId: string;
  dueDate: string;
  priority: Priority;
  type: TaskType;
  completed: boolean;
  estimatedMinutes: number;
  description?: string;
}

export interface StudySession {
  id: string;
  title: string;
  subjectId: string;
  start: string;
  end: string;
  type: "Class" | "Study" | "Revision" | "Break";
  date?: string;
  durationMinutes?: number;
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: string;
  targetDate: string;
  progress: number;
  milestones: Milestone[];
  status: "active" | "completed" | "paused";
}

export type ActivityCategory = "Club" | "Sport" | "Competition" | "Volunteering";

export interface Extracurricular {
  id: string;
  name: string;
  category: ActivityCategory;
  role: string;
  hours: number;
  nextMeeting?: string;
  description: string;
  highlight?: string;
  date?: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  level: number;
  target: number;
  lastUpdated: string;
  note: string;
}

export interface Achievement {
  id: string;
  title: string;
  issuer: string;
  date: string;
  type: "Award" | "Certificate" | "Milestone" | "Recognition";
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  tags: string[];
  status: "Live" | "In progress" | "Archived";
  updated: string;
  link?: string;
  imageUrl?: string;
}

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialId: string;
  skills: string[];
  category?: string;
  url?: string;
}

export type LibraryType = "Book" | "PDF" | "Article" | "Notes";

export interface LibraryItem {
  id: string;
  title: string;
  author: string;
  type: LibraryType;
  category: string;
  progress: number;
  pages?: number;
  addedAt: string;
  size?: string;
  description?: string;
  currentPage?: number;
  status?: string;
}

export interface NotebookSource {
  id: string;
  name: string;
  kind: "PDF" | "Document" | "Slides" | "Notes";
  size: string;
  path?: string;
  url?: string;
}

export interface Notebook {
  id: string;
  title: string;
  subject: string;
  summary: string;
  sources: NotebookSource[];
  updated: string;
  color: string;
  pages: number;
  subjectId?: string;
}

export type NotificationKind = "deadline" | "grade" | "system" | "goal";

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  kind: NotificationKind;
}

export interface RevisionTopic {
  id: string;
  examId: string;
  topic: string;
  confidence: "low" | "medium" | "high";
  done: boolean;
  subjectId?: string;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
}
