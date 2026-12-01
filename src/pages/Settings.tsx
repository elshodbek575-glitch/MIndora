import {
  Bell,
  Camera,
  Database,
  Download,
  Laptop,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { useAuth } from "@/providers/AuthProvider";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useTheme, type ThemeMode } from "@/providers/ThemeProvider";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/utils/cn";

const sections = [
  { id: "profile", label: "Profile" },
  { id: "appearance", label: "Appearance" },
  { id: "notifications", label: "Notifications" },
  { id: "privacy", label: "Privacy" },
  { id: "account", label: "Account" },
];

interface NotificationPrefs {
  deadlines: boolean;
  grades: boolean;
  goals: boolean;
  digest: boolean;
  product: boolean;
  push: boolean;
  frequency: string;
}

const defaultNotifications: NotificationPrefs = {
  deadlines: true,
  grades: true,
  goals: true,
  digest: true,
  product: false,
  push: true,
  frequency: "daily",
};

interface PrivacyPrefs {
  publicPortfolio: boolean;
  shareAnalytics: boolean;
  discoverable: boolean;
  allowIndex: boolean;
}

const defaultPrivacy: PrivacyPrefs = {
  publicPortfolio: false,
  shareAnalytics: false,
  discoverable: false,
  allowIndex: false,
};

function Section({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} action={action} />
      <div className="p-5">{children}</div>
    </Card>
  );
}

const themeOptions: { id: ThemeMode; label: string; description: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", description: "Bright canvas with navy navigation.", icon: Sun },
  { id: "dark", label: "Dark", description: "Reduced glare for late study sessions.", icon: Moon },
  { id: "system", label: "System", description: "Follow your device appearance setting.", icon: Laptop },
];

export function SettingsPage() {
  const [tab, setTab] = useState("profile");
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { toast } = useToast();
  const { configured, emailVerified, resendVerification, signOut, deleteAccount } = useAuth();
  const { profile, mode, savePreferences, updateProfile, uploadAvatar, data } = useStudentOs();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    schoolName: "",
    gradeLevel: "",
    program: "",
    location: "",
    phone: "",
    bio: "",
  });
  const [notifications, setNotifications] = useState<NotificationPrefs>(defaultNotifications);
  const [privacy, setPrivacy] = useState<PrivacyPrefs>(defaultPrivacy);
  const [language, setLanguage] = useState("en-GB");
  const [weekStart, setWeekStart] = useState("monday");
  const [studyReminder, setStudyReminder] = useState("17:30");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      fullName: profile.name === "Student" ? "" : profile.name,
      username: profile.username,
      schoolName: profile.school,
      gradeLevel: profile.gradeLevel,
      program: profile.program,
      location: profile.location,
      phone: profile.phone,
      bio: profile.bio,
    });
    setNotifications({ ...defaultNotifications, ...(profile.notificationPreferences as Partial<NotificationPrefs>) });
    setPrivacy({ ...defaultPrivacy, ...(profile.privacyPreferences as Partial<PrivacyPrefs>) });
    setLanguage(profile.locale || "en-GB");
    setWeekStart(profile.weekStartsOn || "monday");
  }, [profile]);

  const updateForm = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const saved = await updateProfile({
      fullName: form.fullName,
      username: form.username || null,
      schoolName: form.schoolName,
      gradeLevel: form.gradeLevel,
      program: form.program,
      location: form.location,
      phone: form.phone,
      bio: form.bio,
    });
    setBusy(false);
    if (saved) toast("Profile saved.");
  };

  const saveNotificationPrefs = async () => {
    const saved = await savePreferences({ notifications: { ...notifications, studyReminder } });
    if (saved) toast("Notification preferences saved.");
  };

  const savePrivacyPrefs = async () => {
    const saved = await savePreferences({ privacy: { ...privacy } });
    if (saved) toast("Privacy preferences saved.");
  };

  const saveAccountPrefs = async () => {
    const saved = await savePreferences({ locale: language, weekStartsOn: weekStart as "monday" | "sunday" });
    if (saved) toast("Account preferences saved.");
  };

  const exportData = () => {
    if (!data) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      mode,
      profile: data.profile,
      subjects: data.subjects,
      assessments: data.assessments,
      tasks: data.tasks,
      goals: data.goals,
      activities: data.activities,
      skills: data.skills,
      projects: data.projects,
      certificates: data.certificates,
      library: data.library,
      notebooks: data.notebooks.map(({ sources, ...rest }) => rest),
      revisionTopics: data.revisionTopics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mindora-export.json";
    link.click();
    URL.revokeObjectURL(url);
    toast("Workspace exported as JSON.");
  };

  const initials = (form.fullName || profile?.name || "Student")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Make Mindora yours"
        description={
          mode === "firebase"
            ? "Profile, appearance, notifications, privacy and account. Changes are saved to Firebase."
            : "Profile, appearance, notifications, privacy and account. Demo mode resets on reload."
        }
        actions={
          <Badge tone={mode === "firebase" ? "success" : "warning"} className="normal-case tracking-normal">
            {mode === "firebase" ? "Connected" : "Demo mode"}
          </Badge>
        }
      />

      <Tabs className="mb-4" ariaLabel="Settings sections" value={tab} onChange={setTab} items={sections} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {tab === "profile" ? (
            <Section
              title="Profile"
              description="This information appears on your portfolio and in the sidebar."
              action={<Badge tone="brand" className="normal-case tracking-normal">{profile?.gradeLevel || "Student"}</Badge>}
            >
              <div className="mb-5 flex flex-wrap items-center gap-4">
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt=""
                    className="h-16 w-16 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-navy-900 text-[19px] font-semibold text-white">
                    {initials}
                  </span>
                )}
                <div>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Camera className="h-3.5 w-3.5" />}
                    onClick={() => fileRef.current?.click()}
                    disabled={mode === "demo"}
                  >
                    Change photo
                  </Button>
                  <p className="mt-1.5 text-[11px] text-ink-400">
                    {mode === "firebase" ? "PNG, JPG or WebP up to 2 MB." : "Requires Firebase Storage."}
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      const saved = await uploadAvatar(file);
                      if (saved) toast("Avatar updated.");
                    }}
                  />
                </div>
              </div>
              <form onSubmit={saveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="profile-name">
                  <Input
                    id="profile-name"
                    value={form.fullName}
                    onChange={(event) => updateForm("fullName", event.target.value)}
                    placeholder="Your name"
                  />
                </Field>
                <Field label="Username" htmlFor="profile-username" hint="optional, unique">
                  <Input
                    id="profile-username"
                    value={form.username}
                    onChange={(event) => updateForm("username", event.target.value)}
                    placeholder="aria"
                  />
                </Field>
                <Field label="Email" htmlFor="profile-email">
                  <Input id="profile-email" type="email" value={profile?.email ?? ""} readOnly disabled />
                </Field>
                <Field label="Phone" htmlFor="profile-phone">
                  <Input id="profile-phone" value={form.phone} onChange={(event) => updateForm("phone", event.target.value)} />
                </Field>
                <Field label="Location" htmlFor="profile-location">
                  <Input id="profile-location" value={form.location} onChange={(event) => updateForm("location", event.target.value)} />
                </Field>
                <Field label="School" htmlFor="profile-school">
                  <Input id="profile-school" value={form.schoolName} onChange={(event) => updateForm("schoolName", event.target.value)} />
                </Field>
                <Field label="Programme" htmlFor="profile-program">
                  <Input id="profile-program" value={form.program} onChange={(event) => updateForm("program", event.target.value)} />
                </Field>
                <Field label="Grade / year" htmlFor="profile-grade">
                  <Input id="profile-grade" value={form.gradeLevel} onChange={(event) => updateForm("gradeLevel", event.target.value)} />
                </Field>
                <Field label="Bio" htmlFor="profile-bio" className="sm:col-span-2">
                  <Textarea id="profile-bio" value={form.bio} onChange={(event) => updateForm("bio", event.target.value)} />
                </Field>
                <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                  <Button size="sm" type="submit" disabled={busy}>
                    {busy ? "Saving…" : "Save profile"}
                  </Button>
                  <span className="text-[11px] text-ink-400">
                    {mode === "firebase" ? "Saved to your Firestore profile." : "Demo mode — not persisted."}
                  </span>
                </div>
              </form>
            </Section>
          ) : null}

          {tab === "appearance" ? (
            <>
              <Section
                title="Theme"
                description={`Currently using ${resolvedTheme} mode.`}
                action={<Palette className="h-4 w-4 text-ink-400" />}
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme selection">
                  {themeOptions.map((option) => {
                    const Icon = option.icon;
                    const active = theme === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={async () => {
                          setTheme(option.id);
                          await savePreferences({ theme: option.id });
                          toast(`Theme set to ${option.label.toLowerCase()}.`);
                        }}
                        className={cn(
                          "rounded-xl border p-3 text-left transition-all",
                          active
                            ? "border-brand-400 bg-brand-50/50 ring-1 ring-brand-400/40 dark:bg-brand-500/[0.08]"
                            : "border-line hover:border-line-strong hover:bg-surface-muted",
                        )}
                      >
                        <div
                          className={cn(
                            "mb-2.5 h-16 overflow-hidden rounded-lg border",
                            option.id === "dark"
                              ? "border-slate-700 bg-slate-900"
                              : option.id === "light"
                                ? "border-line bg-slate-100"
                                : "border-line bg-gradient-to-r from-slate-100 to-slate-900",
                          )}
                        >
                          <div className="flex h-full">
                            <div className={cn("h-full w-1/4", option.id === "dark" ? "bg-slate-950" : "bg-navy-900")} />
                            <div className="flex-1 space-y-1 p-1.5">
                              <div className={cn("h-1.5 w-3/4 rounded", option.id === "light" ? "bg-white" : "bg-slate-700")} />
                              <div className={cn("h-1.5 w-1/2 rounded", option.id === "light" ? "bg-white" : "bg-slate-700")} />
                              <div className={cn("h-4 w-full rounded", option.id === "light" ? "bg-white" : "bg-slate-800")} />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 text-ink-500" />
                          <span className="text-[12.5px] font-semibold text-ink-900">{option.label}</span>
                          {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-500" /> : null}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-4 text-ink-400">{option.description}</p>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-[11.5px] leading-5 text-ink-400">
                  Animations automatically reduce when your operating system requests reduced motion.
                </p>
              </Section>

              <Section title="Design system" description="The palette used across Mindora.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium text-ink-500">Accent</p>
                    <div className="flex items-center gap-2">
                      {["#4F46E5", "#4338CA", "#3730A3", "#111827", "#F5F7FB"].map((swatch, index) => (
                        <span
                          key={swatch}
                          className="h-8 w-8 rounded-lg border border-line"
                          style={{ background: swatch }}
                          title={["Indigo 500", "Indigo 600", "Indigo 700", "Navy 900", "Canvas"][index]}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-ink-400">Indigo is the single accent colour.</p>
                  </div>
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium text-ink-500">Typography</p>
                    <p className="text-[15px] font-semibold text-ink-900">Inter · 400 – 700</p>
                    <p className="mt-1 text-[11px] text-ink-400">Used consistently across headings, data and body copy.</p>
                  </div>
                </div>
              </Section>
            </>
          ) : null}

          {tab === "notifications" ? (
            <Section
              title="Notifications"
              description="Choose what Mindora tells you about."
              action={<Bell className="h-4 w-4 text-ink-400" />}
            >
              <div className="divide-y divide-line">
                <Toggle
                  label="Assessment deadlines"
                  description="Reminders 7 days, 2 days and the morning before a deadline."
                  checked={notifications.deadlines}
                  onChange={(next) => setNotifications((current) => ({ ...current, deadlines: next }))}
                />
                <Toggle
                  label="Grade updates"
                  description="When a new assessment is marked."
                  checked={notifications.grades}
                  onChange={(next) => setNotifications((current) => ({ ...current, grades: next }))}
                />
                <Toggle
                  label="Goal milestones"
                  description="Celebrate completed milestones."
                  checked={notifications.goals}
                  onChange={(next) => setNotifications((current) => ({ ...current, goals: next }))}
                />
                <Toggle
                  label="Weekly digest"
                  description="A Sunday summary of study time and upcoming work."
                  checked={notifications.digest}
                  onChange={(next) => setNotifications((current) => ({ ...current, digest: next }))}
                />
                <Toggle
                  label="Product updates"
                  description="Occasional news about new Mindora features."
                  checked={notifications.product}
                  onChange={(next) => setNotifications((current) => ({ ...current, product: next }))}
                />
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Digest frequency" htmlFor="notification-frequency">
                  <Select
                    id="notification-frequency"
                    value={notifications.frequency}
                    onChange={(event) => setNotifications((current) => ({ ...current, frequency: event.target.value }))}
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </Select>
                </Field>
                <Field label="Study reminder time" htmlFor="study-reminder">
                  <Input
                    id="study-reminder"
                    type="time"
                    value={studyReminder}
                    onChange={(event) => setStudyReminder(event.target.value)}
                  />
                </Field>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={() => void saveNotificationPrefs()}>
                  Save preferences
                </Button>
                <Toggle
                  label="Push notifications"
                  description="Requires a service worker; not enabled in this build."
                  checked={notifications.push}
                  onChange={(next) => setNotifications((current) => ({ ...current, push: next }))}
                />
              </div>
              <p className="mt-3 rounded-lg bg-surface-muted px-3 py-2 text-[11px] leading-5 text-ink-400">
                Preferences are stored with your account. Mindora does not send email or push messages yet; these
                settings describe what future notifications should respect.
              </p>
            </Section>
          ) : null}

          {tab === "privacy" ? (
            <>
              <Section title="Privacy" description="Control what is visible and shared." action={<ShieldCheck className="h-4 w-4 text-ink-400" />}>
                <div className="divide-y divide-line">
                  <Toggle
                    label="Public portfolio"
                    description="Allow anyone with your portfolio link to view projects and certificates."
                    checked={privacy.publicPortfolio}
                    onChange={(next) => setPrivacy((current) => ({ ...current, publicPortfolio: next }))}
                  />
                  <Toggle
                    label="Share anonymous analytics"
                    description="Help improve Mindora with aggregated study patterns."
                    checked={privacy.shareAnalytics}
                    onChange={(next) => setPrivacy((current) => ({ ...current, shareAnalytics: next }))}
                  />
                  <Toggle
                    label="Discoverable to classmates"
                    description="Let other students find your study groups."
                    checked={privacy.discoverable}
                    onChange={(next) => setPrivacy((current) => ({ ...current, discoverable: next }))}
                  />
                  <Toggle
                    label="Allow search engine indexing"
                    description="Applies only once a real portfolio domain is connected."
                    checked={privacy.allowIndex}
                    onChange={(next) => setPrivacy((current) => ({ ...current, allowIndex: next }))}
                  />
                </div>
                <Button size="sm" className="mt-4" onClick={() => void savePrivacyPrefs()}>
                  Save privacy settings
                </Button>
              </Section>
              <Section title="Your data" description="Export a copy of everything in your workspace.">
                <Button variant="outline" size="sm" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportData}>
                  Export my data
                </Button>
                <p className="mt-3 text-[11.5px] leading-5 text-ink-400">
                  Export includes your profile, subjects, assessments, tasks, goals, activities, skills, projects,
                  certificates, library and revision topics. Uploaded files are not included.
                </p>
              </Section>
            </>
          ) : null}

          {tab === "account" ? (
            <>
              <Section title="Account preferences" description="Regional and study defaults." action={<UserRound className="h-4 w-4 text-ink-400" />}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Language" htmlFor="account-language">
                    <Select id="account-language" value={language} onChange={(event) => setLanguage(event.target.value)}>
                      <option value="en-GB">English (UK)</option>
                      <option value="en-US">English (US)</option>
                      <option value="fr-FR">Français</option>
                      <option value="es-ES">Español</option>
                    </Select>
                  </Field>
                  <Field label="Week starts on" htmlFor="account-week">
                    <Select id="account-week" value={weekStart} onChange={(event) => setWeekStart(event.target.value)}>
                      <option value="monday">Monday</option>
                      <option value="sunday">Sunday</option>
                    </Select>
                  </Field>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <Button size="sm" onClick={() => void saveAccountPrefs()}>
                    Save preferences
                  </Button>
                  <span className="text-[11px] text-ink-400">Language switching is stored but not applied to copy yet.</span>
                </div>
              </Section>

              <Section title="Account" description="Sign-in and account data.">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { label: "Email", value: profile?.email || "—" },
                    { label: "Email verified", value: emailVerified ? "Yes" : "No" },
                    { label: "Member since", value: profile?.joined || "—" },
                    { label: "Data mode", value: mode === "firebase" ? "Firebase" : "Local demo" },
                  ].map((entry) => (
                    <div key={entry.label} className="rounded-lg border border-line px-3 py-2.5">
                      <p className="text-[11px] uppercase tracking-wide text-ink-400">{entry.label}</p>
                      <p className="mt-0.5 truncate text-[12.5px] font-medium text-ink-900">{entry.value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {!emailVerified && configured ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const email = profile?.email;
                        if (!email) return;
                        try {
                          await resendVerification(email);
                          toast("Verification email sent.");
                        } catch (cause) {
                          toast(cause instanceof Error ? cause.message : "Could not send email.", "error");
                        }
                      }}
                    >
                      Resend verification
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                    onClick={async () => {
                      if (mode === "demo") {
                        toast("Demo mode has no account to sign out of.", "info");
                        return;
                      }
                      await signOut();
                      navigate("/auth");
                    }}
                  >
                    Sign out
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setDeleteOpen(true)}
                    disabled={mode === "demo"}
                  >
                    Delete account
                  </Button>
                </div>
              </Section>

              <div className="rounded-xl border border-line bg-surface p-4 text-[11.5px] leading-5 text-ink-400">
                <p className="font-semibold text-ink-700">Backend status</p>
                <p className="mt-1">
                  {configured
                    ? "Connected to Firebase. Security Rules limit every read and write to your own records."
                    : "Firebase is not configured. Add your VITE_FIREBASE_* values and deploy the Firebase config to enable accounts, storage and persistence."}
                </p>
              </div>
            </>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Account summary" description={mode === "firebase" ? "Signed in" : "Demo profile"} />
            <div className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-navy-900 text-[13px] font-semibold text-white">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink-900">{form.fullName || "Student"}</p>
                  <p className="truncate text-[11.5px] text-ink-400">{profile?.email || "No email"}</p>
                </div>
              </div>
              <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-[12px]">
                {[
                  ["Programme", form.program || "Not set"],
                  ["School", form.schoolName || "Not set"],
                  ["Theme", themeOptions.find((option) => option.id === theme)?.label ?? "System"],
                  ["Data mode", mode === "firebase" ? "Firebase" : "Local demo"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-3">
                    <dt className="text-ink-400">{label}</dt>
                    <dd className="max-w-[60%] truncate text-right font-medium text-ink-700">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Card>

          <Card className="bg-surface-muted">
            <div className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Build status</p>
              <p className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink-900">
                <Database className="h-3.5 w-3.5" />
                Step 2 · Backend integration
              </p>
              <p className="mt-1 text-[11.5px] leading-5 text-ink-500">
                {mode === "firebase"
                  ? "Accounts, CRUD, storage and Security Rules are wired. AI study tools remain a labelled demo."
                  : "Running on sample data because Firebase credentials are absent. Nothing is persisted."}
              </p>
              <div className="mt-3">
                <Badge tone={mode === "firebase" ? "success" : "warning"} className="normal-case tracking-normal">
                  {mode === "firebase" ? "Connected" : "Setup required"}
                </Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete account?"
        description="This permanently removes your account and all Mindora records."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              size="sm"
              onClick={async () => {
                setBusy(true);
                try {
                  await deleteAccount();
                  setDeleteOpen(false);
                  navigate("/auth");
                } catch (cause) {
                  toast(cause instanceof Error ? cause.message : "Could not delete account.", "error");
                } finally {
                  setBusy(false);
                }
              }}
              disabled={busy}
            >
              {busy ? "Deleting…" : "Delete account"}
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-6 text-ink-500">
          Your profile, subjects, assessments, tasks, goals, notebooks, library, skills and portfolio will be deleted.
          This cannot be undone. Uploaded files are removed with your account.
        </p>
      </Modal>
    </>
  );
}
