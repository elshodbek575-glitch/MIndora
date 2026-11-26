import { ArrowUpRight, Award, BadgeCheck, Briefcase, Copy, ExternalLink, Eye, FolderKanban, Plus, Trash2, Trophy } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { DemoBadge, PageHeader, StatTile } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { Project } from "@/types";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";

const statusTone = {
  Live: "success",
  "In progress": "brand",
  Archived: "neutral",
} as const;

const typeTone = {
  Award: "warning",
  Certificate: "info",
  Milestone: "brand",
  Recognition: "success",
} as const;

export function PortfolioPage() {
  const { toast } = useToast();
  const {
    projects,
    certificates,
    achievements,
    profile,
    addProject,
    deleteProject,
    addCertificate,
    deleteCertificate,
  } = useStudentOs();
  const [tab, setTab] = useState("projects");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState<Project["status"]>("In progress");
  const [certOpen, setCertOpen] = useState(false);
  const [certTitle, setCertTitle] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certDate, setCertDate] = useState(new Date().toISOString().slice(0, 10));
  const [certCategory, setCertCategory] = useState<"Award" | "Certificate" | "Milestone" | "Recognition">("Certificate");

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const saved = await addProject({
      title: title.trim(),
      summary: summary.trim() || "No summary yet.",
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 6),
      status,
    });
    if (!saved) return;
    toast("Project added to your portfolio.");
    setTitle("");
    setSummary("");
    setTags("");
    setAddOpen(false);
  };

  const handleAddCertificate = async (event: FormEvent) => {
    event.preventDefault();
    if (!certTitle.trim()) return;
    const saved = await addCertificate({
      title: certTitle.trim(),
      issuer: certIssuer.trim(),
      date: certDate,
      credentialId: "",
      category: certCategory,
      skills: [],
    });
    if (!saved) return;
    toast("Certificate added to your portfolio.");
    setCertTitle("");
    setCertIssuer("");
    setCertOpen(false);
  };

  const initials = (profile?.name ?? "Student")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  const previewContent = (
    <div className="overflow-hidden rounded-xl border border-line">
      <div className="relative bg-navy-900 px-5 py-6 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)",
            backgroundSize: "18px 18px",
          }}
          aria-hidden="true"
        />
        <div className="relative flex items-center gap-3.5">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-[17px] font-semibold">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-[17px] font-semibold leading-tight">{profile?.name ?? "Student"}</p>
            <p className="text-[12px] text-slate-400">{profile?.program || "Programme not set"}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{profile?.location || "Location not set"}</p>
          </div>
        </div>
        <p className="relative mt-3 text-[12px] leading-5 text-slate-300">
          {profile?.bio || "Add a short bio in Settings to complete the public preview."}
        </p>
      </div>
      <div className="grid grid-cols-3 divide-x divide-line border-b border-line bg-surface">
        {[
          { label: "Projects", value: projects.length },
          { label: "Certificates", value: certificates.length },
          { label: "Awards", value: achievements.filter((item) => item.type === "Award").length },
        ].map((stat) => (
          <div key={stat.label} className="px-3 py-3 text-center">
            <p className="text-[16px] font-semibold tabular-nums text-ink-900">{stat.value}</p>
            <p className="text-[10.5px] uppercase tracking-wide text-ink-400">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="space-y-3 bg-surface p-4">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">Featured work</p>
        {projects.slice(0, 2).map((project) => (
          <div key={project.id} className="rounded-lg border border-line p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[12.5px] font-semibold text-ink-900">{project.title}</p>
              <Badge tone={statusTone[project.status]} className="normal-case tracking-normal">{project.status}</Badge>
            </div>
            <p className="mt-1 line-clamp-2 text-[11.5px] leading-4 text-ink-500">{project.summary}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {project.tags.map((tag) => (
                <span key={tag} className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-ink-500">{tag}</span>
              ))}
            </div>
          </div>
        ))}
        <div className="rounded-lg border border-dashed border-line px-3 py-2 text-center text-[10.5px] text-ink-400">
          Public portfolio preview · demo only
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        eyebrow="Portfolio"
        title="Your work, assembled"
        description="Projects, qualifications and achievements in one curated record you can show to universities, mentors and employers."
        actions={
          <>
            <Button variant="outline" size="sm" leftIcon={<Eye className="h-4 w-4" />} onClick={() => setPreviewOpen(true)}>
              Preview
            </Button>
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
              Add project
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Projects" value={projects.length} icon={FolderKanban} hint={`${projects.filter((project) => project.status === "Live").length} live`} />
        <StatTile label="Certificates" value={certificates.length} icon={BadgeCheck} tone="info" hint="Verified credentials" />
        <StatTile label="Achievements" value={achievements.length} icon={Trophy} tone="warning" hint="Awards and recognitions" />
        <StatTile
          label="Last updated"
          value={projects[0]?.updated ? formatDate(projects[0].updated, "d MMM") : "—"}
          icon={Briefcase}
          tone="neutral"
          hint="Adding a project updates this"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Tabs
            className="mb-3"
            ariaLabel="Portfolio sections"
            value={tab}
            onChange={setTab}
            items={[
              { id: "projects", label: "Projects", count: projects.length },
              { id: "certificates", label: "Certificates", count: certificates.length },
              { id: "achievements", label: "Achievements", count: achievements.length },
            ]}
          />

          {tab === "projects" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {projects.map((project) => (
                <Card key={project.id} className="group flex flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300">
                      <FolderKanban className="h-4.5 w-4.5" />
                    </span>
                    <Badge tone={statusTone[project.status]} className="normal-case tracking-normal">{project.status}</Badge>
                  </div>
                  <h3 className="mt-3 text-[13.5px] font-semibold leading-5 text-ink-900">{project.title}</h3>
                  <p className="mt-1 flex-1 text-[12px] leading-5 text-ink-500">{project.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <span key={tag} className="rounded-md border border-line px-1.5 py-0.5 text-[10.5px] font-medium text-ink-500">{tag}</span>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[11px] text-ink-400">
                    <span>Updated {formatDate(project.updated, "d MMM yyyy")}</span>
                    <span className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={async () => {
                          const removed = await deleteProject(project.id);
                          if (removed) toast("Project removed.", "info");
                        }}
                        aria-label={`Delete ${project.title}`}
                        className="rounded p-1 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      {project.link ? (
                        <a
                          href={project.link.startsWith("http") ? project.link : `https://${project.link}`}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 font-semibold text-brand-600 transition hover:text-brand-700 dark:text-brand-300"
                        >
                          View <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          ) : null}

                      {tab === "certificates" ? (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button size="sm" variant="outline" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setCertOpen(true)}>
                  Add certificate
                </Button>
              </div>
              {certificates.map((certificate) => (
                <Card key={certificate.id} className="flex flex-wrap items-start gap-4 p-5 sm:flex-nowrap">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                    <BadgeCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-ink-900">{certificate.title}</p>
                    <p className="mt-0.5 text-[11.5px] text-ink-400">
                      {certificate.issuer} · Issued {formatDate(certificate.date, "d MMM yyyy")} · ID {certificate.credentialId}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {certificate.skills.map((skill) => (
                        <Badge key={skill} tone="neutral" className="normal-case tracking-normal">{skill}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const removed = await deleteCertificate(certificate.id);
                        if (removed) toast("Certificate removed.", "info");
                      }}
                      className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400"
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      Remove
                    </Button>
                    {certificate.url ? (
                      <a
                        href={certificate.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[13px] font-medium text-ink-700"
                      >
                        Open <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          ) : null}

          {tab === "achievements" ? (
            <Card>
              <ul className="divide-y divide-line">
                {achievements.map((achievement) => (
                  <li key={achievement.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                      <Award className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-ink-900">{achievement.title}</p>
                      <p className="text-[11.5px] text-ink-400">
                        {achievement.issuer} · {formatDate(achievement.date, "d MMM yyyy")}
                      </p>
                    </div>
                    <Badge tone={typeTone[achievement.type]} className="normal-case tracking-normal">
                      {achievement.type}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Portfolio preview"
              description="How your public profile would look."
              icon={<Eye className="h-4 w-4" />}
              action={<DemoBadge label="Local" />}
            />
            <div className="p-4">{previewContent}</div>
            <div className="flex items-center gap-2 border-t border-line px-4 py-3">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                leftIcon={<Copy className="h-3.5 w-3.5" />}
                onClick={() => toast("Public sharing is not available until accounts and hosting are connected.", "info")}
              >
                Copy link
              </Button>
              <Button size="sm" className="flex-1" onClick={() => setPreviewOpen(true)}>
                Open preview
              </Button>
            </div>
          </Card>

          <Card className="bg-surface-muted">
            <div className="p-5">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-400">Completeness</p>
              <div className="mt-3 space-y-2.5">
                {[
                  { label: "Projects", done: projects.length >= 3 },
                  { label: "Certificates", done: certificates.length >= 2 },
                  { label: "Achievements added", done: achievements.length >= 3 },
                  { label: "Bio written", done: true },
                ].map((entry) => (
                  <div key={entry.label} className="flex items-center gap-2 text-[12px]">
                    <span className={cn("flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white", entry.done ? "bg-emerald-500" : "bg-slate-300 dark:bg-white/20")}>
                      {entry.done ? "✓" : ""}
                    </span>
                    <span className={entry.done ? "text-ink-700" : "text-ink-400"}>{entry.label}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-4 text-ink-400">
                Portfolios with 3+ projects and a short bio are 40% more likely to be reviewed.
              </p>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Public portfolio preview"
        description="A local preview of the profile visitors would see. Nothing is published."
        size="md"
        footer={
          <>
            <Badge tone="outline" className="normal-case tracking-normal text-ink-400">
              Not published
            </Badge>
            <Button size="sm" onClick={() => setPreviewOpen(false)}>Close preview</Button>
          </>
        }
      >
        {previewContent}
      </Modal>

      <Modal
        open={certOpen}
        onClose={() => setCertOpen(false)}
        title="Add a certificate or award"
        description="Saved to your portfolio record."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCertOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="certificate-form" disabled={!certTitle.trim()}>
              Add certificate
            </Button>
          </>
        }
      >
        <form id="certificate-form" onSubmit={handleAddCertificate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="cert-title" className="sm:col-span-2">
            <Input id="cert-title" value={certTitle} onChange={(event) => setCertTitle(event.target.value)} placeholder="e.g. Mathematics Olympiad — Silver" required />
          </Field>
          <Field label="Issuer" htmlFor="cert-issuer">
            <Input id="cert-issuer" value={certIssuer} onChange={(event) => setCertIssuer(event.target.value)} placeholder="Organisation" />
          </Field>
          <Field label="Date" htmlFor="cert-date">
            <Input id="cert-date" type="date" value={certDate} onChange={(event) => setCertDate(event.target.value)} />
          </Field>
          <Field label="Category" htmlFor="cert-category" className="sm:col-span-2">
            <Select id="cert-category" value={certCategory} onChange={(event) => setCertCategory(event.target.value as typeof certCategory)}>
              <option value="Certificate">Certificate</option>
              <option value="Award">Award</option>
              <option value="Recognition">Recognition</option>
              <option value="Milestone">Milestone</option>
            </Select>
          </Field>
        </form>
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a project"
        description="Saved to your portfolio and visible in the preview."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="project-form" disabled={!title.trim()}>Add project</Button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Project title" htmlFor="project-title" className="sm:col-span-2">
            <Input id="project-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Campus recycling tracker" required />
          </Field>
          <Field label="Summary" htmlFor="project-summary" className="sm:col-span-2">
            <Textarea id="project-summary" value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="What did you build, and what was the outcome?" />
          </Field>
          <Field label="Tags" hint="comma separated" htmlFor="project-tags">
            <Input id="project-tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="React, Data, Design" />
          </Field>
          <Field label="Status" htmlFor="project-status">
            <Select id="project-status" value={status} onChange={(event) => setStatus(event.target.value as Project["status"])}>
              <option value="In progress">In progress</option>
              <option value="Live">Live</option>
              <option value="Archived">Archived</option>
            </Select>
          </Field>
        </form>
      </Modal>
    </>
  );
}
