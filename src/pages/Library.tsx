import {
  BookMarked,
  BookOpen,
  FileText,
  Grid2X2,
  List,
  MoreHorizontal,
  Plus,
  Search,
  StickyNote,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, Select } from "@/components/ui/Field";
import { DemoBadge, EmptyState, PageHeader, StatTile } from "@/components/ui/Misc";
import { Modal } from "@/components/ui/Modal";
import { Progress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { useStudentOs } from "@/providers/StudentOsProvider";
import { useToast } from "@/providers/ToastProvider";
import type { LibraryItem, LibraryType } from "@/types";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";

const typeIcons = {
  Book: BookOpen,
  PDF: FileText,
  Article: BookMarked,
  Notes: StickyNote,
} as const;

const typeTones = {
  Book: "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-300",
  PDF: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  Article: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  Notes: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
} as const;

const libraryTypes: LibraryType[] = ["Book", "PDF", "Article", "Notes"];

export function LibraryPage() {
  const { library, addLibraryItem, updateLibraryProgress, deleteLibraryItem, mode } = useStudentOs();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LibraryItem | null>(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [newType, setNewType] = useState<LibraryType>("Book");
  const [newCategory, setNewCategory] = useState("Academic");
  const [pages, setPages] = useState("");

  const categories = Array.from(new Set(library.map((item) => item.category)));

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return library.filter((item) => {
      const matchesTerm = !term || `${item.title} ${item.author} ${item.category}`.toLowerCase().includes(term);
      const matchesType = type === "all" || item.type === type;
      const matchesCategory = category === "all" || item.category === category;
      return matchesTerm && matchesType && matchesCategory;
    });
  }, [library, query, type, category]);

  const completed = library.filter((item) => item.progress === 100).length;
  const averageProgress = library.length
    ? Math.round(library.reduce((total, item) => total + item.progress, 0) / library.length)
    : 0;
  const reading = [...library]
    .filter((item) => item.progress > 0 && item.progress < 100)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const saved = await addLibraryItem({
      title: title.trim(),
      author: author.trim() || "Unknown author",
      type: newType,
      category: newCategory,
      pages: Number(pages) || undefined,
    });
    if (!saved) return;
    toast("Added to your library.");
    setTitle("");
    setAuthor("");
    setPages("");
    setAddOpen(false);
  };

  const columns: Column<LibraryItem>[] = [
    {
      key: "title",
      header: "Title",
      render: (row) => {
        const Icon = typeIcons[row.type];
        return (
          <div className="flex items-center gap-2.5">
            <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-md", typeTones[row.type])}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium text-ink-900">{row.title}</p>
              <p className="truncate text-[11.5px] text-ink-400">{row.author}</p>
            </div>
          </div>
        );
      },
    },
    { key: "type", header: "Type", hideOnMobile: true, render: (row) => <Badge tone="neutral">{row.type}</Badge> },
    { key: "category", header: "Category", hideOnMobile: true, render: (row) => <span>{row.category}</span> },
    {
      key: "progress",
      header: "Progress",
      render: (row) => (
        <div className="w-[110px]">
          <Progress value={row.progress} size="sm" label={row.title} />
          <p className="mt-1 text-[10.5px] tabular-nums text-ink-400">{row.progress}%</p>
        </div>
      ),
    },
    {
      key: "added",
      header: "Added",
      hideOnMobile: true,
      render: (row) => <span className="whitespace-nowrap">{formatDate(row.addedAt, "d MMM yyyy")}</span>,
    },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              updateLibraryProgress(row.id, Math.min(100, row.progress + 10));
              toast(`Progress updated for “${row.title}”.`);
            }}
          >
            +10%
          </Button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Remove ${row.title}`}
            className="rounded p-1.5 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="MyLibrary"
        title="Your reading and reference shelf"
        description="Books, papers, notes and PDFs — organised by category with reading progress you control."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            Add item
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Items saved" value={library.length} icon={BookMarked} hint={`${categories.length} categories`} />
        <StatTile label="Finished" value={completed} icon={BookOpen} tone="success" hint="100% progress" />
        <StatTile label="PDFs & papers" value={library.filter((item) => item.type === "PDF" || item.type === "Article").length} icon={FileText} tone="info" hint="Reference material" />
        <StatTile label="Average progress" value={averageProgress} suffix="%" icon={TrendingUp} tone="brand" hint="Across the shelf" />
      </div>

      {reading.length ? (
        <Card className="mt-6">
          <CardHeader title="Continue reading" description="Pick up where you left off." icon={<BookOpen className="h-4 w-4" />} action={<DemoBadge label="Progress" />} />
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
            {reading.map((item) => (
              <div key={item.id} className="rounded-lg border border-line p-3.5">
                <p className="line-clamp-1 text-[12.5px] font-semibold text-ink-900">{item.title}</p>
                <p className="mt-0.5 text-[11px] text-ink-400">{item.author}</p>
                <div className="mt-2.5">
                  <Progress value={item.progress} size="sm" label={item.title} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-ink-400">
                  <span>{item.progress}% read</span>
                  <button
                    type="button"
                    onClick={() => {
                      updateLibraryProgress(item.id, Math.min(100, item.progress + 10));
                      toast("Reading progress updated.");
                    }}
                    className="font-semibold text-brand-600 dark:text-brand-300"
                  >
                    +10%
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="mt-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles, authors or categories…"
              aria-label="Search library"
              className="pl-9"
            />
          </div>
          <Select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by category"
            className="w-auto min-w-[150px]"
          >
            <option value="all">All categories</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>{entry}</option>
            ))}
          </Select>
          <div className="flex items-center gap-1 rounded-lg border border-line p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              className={cn("flex h-7 w-7 items-center justify-center rounded-md transition", view === "grid" ? "bg-surface-muted text-ink-900" : "text-ink-400 hover:text-ink-700")}
            >
              <Grid2X2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label="List view"
              aria-pressed={view === "list"}
              className={cn("flex h-7 w-7 items-center justify-center rounded-md transition", view === "list" ? "bg-surface-muted text-ink-900" : "text-ink-400 hover:text-ink-700")}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="border-b border-line px-4 py-3">
          <Tabs
            variant="pill"
            ariaLabel="Filter by type"
            value={type}
            onChange={setType}
            items={[
              { id: "all", label: "All", count: library.length },
              ...libraryTypes.map((entry) => ({
                id: entry,
                label: entry,
                count: library.filter((item) => item.type === entry).length,
              })),
            ]}
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="Nothing matches"
            description="Try a different search term, category or file type."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setType("all");
                  setCategory("all");
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : view === "grid" ? (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const Icon = typeIcons[item.type];
              return (
                <article key={item.id} className="group flex flex-col rounded-lg border border-line p-4 transition hover:border-line-strong">
                  <div className="flex items-start justify-between gap-2">
                    <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", typeTones[item.type])}>
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <Dropdown
                      label={`Actions for ${item.title}`}
                      trigger={({ toggle }) => (
                        <button
                          type="button"
                          onClick={toggle}
                          aria-label={`Actions for ${item.title}`}
                          className="rounded p-1 text-ink-400 transition hover:bg-surface-muted hover:text-ink-700"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      )}
                      options={[
                        {
                          id: "progress",
                          label: "Add 10% progress",
                          onSelect: () => {
                            updateLibraryProgress(item.id, Math.min(100, item.progress + 10));
                            toast("Reading progress updated.");
                          },
                        },
                        {
                          id: "delete",
                          label: "Remove from library",
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          tone: "danger",
                          onSelect: () => setDeleteTarget(item),
                        },
                      ]}
                    />
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-[13px] font-semibold leading-5 text-ink-900">{item.title}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-400">{item.author}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge tone="neutral" className="normal-case tracking-normal">{item.category}</Badge>
                    <span className="text-[10.5px] text-ink-400">
                      {item.type}{item.size ? ` · ${item.size}` : item.pages ? ` · ${item.pages} pages` : ""}
                    </span>
                  </div>
                  <div className="mt-3 flex-1" />
                  <div className="mt-2 flex items-center justify-between text-[11px] text-ink-400">
                    <span>{item.progress}% read</span>
                    <span>{formatDate(item.addedAt, "d MMM")}</span>
                  </div>
                  <div className="mt-1.5">
                    <Progress value={item.progress} size="sm" tone={item.progress === 100 ? "success" : "brand"} label={item.title} />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <DataTable columns={columns} rows={filtered} rowKey={(row) => row.id} />
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[11.5px] text-ink-400">
          <span>{filtered.length} of {library.length} items · reading progress is saved</span>
          {mode === "demo" ? <DemoBadge label="Demo library" /> : null}
        </div>
      </Card>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add to your library"
        description="Saved to your library. Reading progress persists across devices."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="library-form" disabled={!title.trim()}>Add item</Button>
          </>
        }
      >
        <form id="library-form" onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="library-title" className="sm:col-span-2">
            <Input id="library-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. The Pragmatic Programmer" required />
          </Field>
          <Field label="Author" htmlFor="library-author">
            <Input id="library-author" value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Author name" />
          </Field>
          <Field label="Type" htmlFor="library-type">
            <Select id="library-type" value={newType} onChange={(event) => setNewType(event.target.value as LibraryType)}>
              {libraryTypes.map((entry) => (
                <option key={entry} value={entry}>{entry}</option>
              ))}
            </Select>
          </Field>
          <Field label="Category" htmlFor="library-category">
            <Input id="library-category" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="Mathematics" />
          </Field>
          <Field label="Pages" htmlFor="library-pages">
            <Input id="library-pages" type="number" min={1} value={pages} onChange={(event) => setPages(event.target.value)} placeholder="Optional" />
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove this item?"
        description={deleteTarget?.title}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (deleteTarget) deleteLibraryItem(deleteTarget.id);
                setDeleteTarget(null);
                toast("Removed from your library.", "info");
              }}
            >
              Remove
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-6 text-ink-500">
          The item and its reading progress will be removed. Uploaded files in StudySpace are not affected.
        </p>
      </Modal>
    </>
  );
}
