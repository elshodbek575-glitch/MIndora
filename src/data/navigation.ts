import {
  CalendarDays,
  ChartLine,
  ClipboardCheck,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Library,
  NotebookPen,
  Settings,
  Sparkles,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { NavGroup, NavItem } from "@/types";

export interface NavSection {
  group: NavGroup;
  items: NavItem[];
}

const item = (
  label: string,
  to: string,
  icon: LucideIcon,
  group: NavGroup,
  description: string,
  badge?: string,
): NavItem => ({ label, to, icon, group, description, badge });

export const navSections: NavSection[] = [
  {
    group: "Workspace",
    items: [
      item("Overview", "/", LayoutDashboard, "Workspace", "Your day at a glance"),
      item("Academics", "/academics", GraduationCap, "Workspace", "Subjects, grades and assessments"),
      item("Extracurriculars", "/extracurriculars", Trophy, "Workspace", "Clubs, sports and service"),
      item("Study Planner", "/planner", CalendarDays, "Workspace", "Calendar, deadlines and sessions", "4"),
      item("StudySpace", "/studyspace", NotebookPen, "Workspace", "Notebooks, sources and study tools"),
    ],
  },
  {
    group: "Growth",
    items: [
      item("Skills & Development", "/skills", Sparkles, "Growth", "Track the skills you are building"),
      item("Goals", "/goals", Target, "Growth", "Milestones and progress"),
      item("Portfolio", "/portfolio", FolderKanban, "Growth", "Projects, certificates and awards"),
      item("Exam Preparation", "/exams", ClipboardCheck, "Growth", "Revision plans and simulations", "2"),
      item("MyLibrary", "/library", Library, "Growth", "Books, PDFs and reading progress"),
      item("Insights", "/insights", ChartLine, "Growth", "Patterns and recommendations"),
    ],
  },
  {
    group: "System",
    items: [item("Settings", "/settings", Settings, "System", "Profile, appearance and privacy")],
  },
];

export const navItems: NavItem[] = navSections.flatMap((section) => section.items);

export function findNavItem(pathname: string): NavItem | undefined {
  return navItems.find((entry) => entry.to === pathname);
}
