import {
  useEffect,
  useMemo,
  useState,
  lazy,
  Suspense,
  type FormEvent,
} from "react";
import type { JSONContent } from "@tiptap/react";
const RichEditor = lazy(() => import("./features/editor/RichEditor"));
import {
  Archive,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Command,
  FilePlus2,
  FileText,
  Folder,
  Heart,
  House,
  ListTodo,
  MoreHorizontal,
  Pin,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Star,
  Menu,
  Trash2,
  X,
} from "lucide-react";
type Note = {
  id: string;
  title: string;
  body: string;
  document?: JSONContent;
  originalBody?: string;
  archived?: boolean;
  folder: string;
  tags: string[];
  favorite: boolean;
  pinned: boolean;
  updated: number;
  color: string;
};
type Task = { id: string; text: string; done: boolean };
const uid = () => Math.random().toString(36).slice(2, 10),
  seeds: Note[] = [
    {
      id: "welcome",
      title: "A little welcome",
      body: "# Your thoughts, at home.\n\nWelcome to Mochi Notes — a calm little space for ideas, plans, and the in-between.\n\n## Make it yours\n\n- Create a note with **New note**\n- Keep a favorite close by starring it\n- Jot down a task before it slips away\n\n> Small notes make room for big ideas.\n\nសួស្តី! សូមសរសេរគំនិតរបស់អ្នកនៅទីនេះ។",
      folder: "Getting started",
      tags: ["welcome", "ideas"],
      favorite: true,
      pinned: true,
      updated: Date.now() - 86400000,
      color: "lavender",
    },
    {
      id: "week",
      title: "A softer kind of week",
      body: "A little plan for a good week.\n\n## The important things\n- Make time to think\n- Take a proper lunch break\n- Call someone I miss\n\n## Remember\nProgress over perfection.",
      folder: "Personal",
      tags: ["planning"],
      favorite: false,
      pinned: false,
      updated: Date.now() - 3600000,
      color: "peach",
    },
    {
      id: "idea",
      title: "Things worth exploring",
      body: "A collection of ideas to come back to.\n\n- Build something small\n- Learn something new\n- Be curious about the ordinary",
      folder: "Ideas",
      tags: ["ideas"],
      favorite: true,
      pinned: false,
      updated: Date.now() - 7200000,
      color: "mint",
    },
  ];
function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
const when = (t: number) => {
  const d = new Date(t);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
};
export default function App() {
  const [notes, setNotes] = useState(() => load("mochi.notes", seeds)),
    [tasks, setTasks] = useState<Task[]>(() =>
      load("mochi.tasks", [
        { id: "t1", text: "Write down one good idea", done: false },
        { id: "t2", text: "Take a moment to stretch", done: true },
      ]),
    ),
    [active, setActive] = useState(() => notes[0]?.id ?? ""),
    [view, setView] = useState("All notes"),
    [query, setQuery] = useState(""),
    [theme, setTheme] = useState(
      () => localStorage.getItem("mochi.theme") || "lavender",
    ),
    [showSearch, S] = useState(false),
    [showSettings, U] = useState(false),
    [folderOpen, F] = useState(true),
    [taskText, T] = useState(""),
    [saveError, setSaveError] = useState(false),
    [panel, setPanel] = useState<"notes" | "menu" | "editor" | "tasks">(
      "notes",
    ),
    [focus, setFocus] = useState(false),
    [paletteQuery, setPaletteQuery] = useState(""),
    [resultIndex, setResultIndex] = useState(0);
  useEffect(() => {
    try {
      localStorage.setItem("mochi.notes", JSON.stringify(notes));
      localStorage.setItem("mochi.tasks", JSON.stringify(tasks));
      localStorage.setItem("mochi.theme", theme);
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [notes, tasks, theme]);
  function navigate(next: string) {
    setView(next);
    setQuery("");
    setFocus(false);
    setPanel(next === "Tasks" ? "tasks" : "notes");
  }
  function openNote(id: string) {
    setActive(id);
    setPanel("editor");
  }
  function showPalette() {
    setPaletteQuery("");
    setResultIndex(0);
    S(true);
  }
  const results = notes
    .filter((n) =>
      [n.title, n.body, ...n.tags]
        .join(" ")
        .toLowerCase()
        .includes(paletteQuery.toLowerCase()),
    )
    .slice(0, 6);
  function chooseResult(n: Note) {
    navigate(n.archived || n.folder === "Archive" ? "Archive" : "All notes");
    openNote(n.id);
    S(false);
  }
  const folders = useMemo(
    () => Array.from(new Set(notes.map((n) => n.folder))),
    [notes],
  );
  const visible = useMemo(
    () =>
      notes
        .filter(
          (n) =>
            Boolean(n.archived || n.folder === "Archive") ===
              (view === "Archive") &&
            (n.title + " " + n.body + " " + n.tags.join(" "))
              .toLowerCase()
              .includes(query.toLowerCase()) &&
            (view === "Home" ||
              view === "All notes" ||
              (view === "Favorites" && n.favorite) ||
              (view === "Pinned" && n.pinned) ||
              (view === "Recently edited" &&
                Date.now() - n.updated < 86400000) ||
              view === "Archive" ||
              n.folder === view),
        )
        .sort(
          (a, b) =>
            Number(b.pinned) - Number(a.pinned) || b.updated - a.updated,
        ),
    [notes, query, view],
  );
  const note = notes.find((n) => n.id === active);
  const update = (p: Partial<Note>) => {
    setNotes((ns) =>
      ns.map((n) =>
        n.id === active ? { ...n, ...p, updated: Date.now() } : n,
      ),
    );
  };
  const create = () => {
    const n: Note = {
      id: uid(),
      title: "Untitled note",
      body: "",
      folder: folders.includes(view) && view !== "Archive" ? view : "Personal",
      tags: [],
      favorite: false,
      pinned: false,
      updated: Date.now(),
      color: "lavender",
    };
    setNotes((ns) => [n, ...ns]);
    navigate("All notes");
    openNote(n.id);
  };
  const remove = () => {
    if (
      !note ||
      !window.confirm(`Delete "${note.title || "Untitled note"}" permanently?`)
    )
      return;
    setNotes((ns) => ns.filter((n) => n.id !== note.id));
    setActive(notes.find((n) => n.id !== note.id)?.id || "");
    navigate("All notes");
  };
  const addTask = (e: FormEvent) => {
    e.preventDefault();
    if (taskText.trim()) {
      setTasks((ts) => [
        { id: uid(), text: taskText.trim(), done: false },
        ...ts,
      ]);
      T("");
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        create();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (showSearch) S(false);
        else showPalette();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s")
        e.preventDefault();
      if (e.key === "Escape") {
        S(false);
        U(false);
        setFocus(false);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
  const nav = (label: string, I: typeof House) => (
    <button
      className={`nav-item ${view === label ? "selected" : ""}`}
      onClick={() => navigate(label)}
    >
      <I size={16} />
      <span>{label}</span>
      {label === "Favorites" && (
        <small>{notes.filter((n) => n.favorite).length}</small>
      )}
    </button>
  );
  return (
    <main
      className={`app theme-${theme} panel-${panel} ${focus ? "focus-mode" : ""}`}
    >
      <header className="titlebar">
        <button
          className="icon-btn mobile-nav"
          aria-label="Workspace menu"
          onClick={() => {
            setFocus(false);
            setPanel(panel === "menu" ? "notes" : "menu");
          }}
        >
          <Menu size={20} />
        </button>
        <div className="brand-mark">
          m<span>✳</span>
        </div>
        <div className="brand-name">
          mochi <b>notes</b>
        </div>
        <div className="title-spacer" />
        <span className="saved">
          <i />
          {saveError ? "Could not save on this device" : "All changes saved"}
        </span>
        <button
          className="icon-btn"
          aria-label="Search all notes"
          onClick={showPalette}
        >
          <Search size={17} />
        </button>
      </header>
      <div className="workspace">
        <aside className="sidebar">
          <div className="workspace-switch">
            <div className="workspace-avatar">m</div>
            <div className="workspace-name">
              <b>My little space</b>
              <small>Personal workspace</small>
            </div>
          </div>
          <button className="new-note" onClick={create}>
            <FilePlus2 size={16} />
            New note <span>⌘ N</span>
          </button>
          <button className="search-button" onClick={showPalette}>
            <Search size={15} />
            Quick search <kbd>⌘ K</kbd>
          </button>
          <div className="nav-section">WORKSPACE</div>
          {nav("Home", House)}
          {nav("All notes", FileText)}
          {nav("Favorites", Heart)}
          {nav("Pinned", Pin)}
          {nav("Recently edited", Clock3)}
          {nav("Tasks", ListTodo)}
          <div className="section-head">
            <span>YOUR FOLDERS</span>
            <button
              aria-label="Toggle folders"
              aria-expanded={folderOpen}
              onClick={() => F(!folderOpen)}
            >
              {folderOpen ? (
                <ChevronDown size={13} />
              ) : (
                <ChevronRight size={13} />
              )}
            </button>
          </div>
          {folderOpen && (
            <>
              {folders
                .filter((f) => f !== "Archive")
                .map((f) => (
                  <button
                    key={f}
                    className={`nav-item ${view === f ? "selected" : ""}`}
                    onClick={() => navigate(f)}
                  >
                    <Folder size={15} />
                    <span>{f}</span>
                  </button>
                ))}
              <button
                className="add-folder"
                onClick={() => {
                  const name = prompt("Name your folder");
                  if (name?.trim()) {
                    const n: Note = {
                      id: uid(),
                      title: `A note in ${name.trim()}`,
                      body: "",
                      folder: name.trim(),
                      tags: [],
                      favorite: false,
                      pinned: false,
                      updated: Date.now(),
                      color: "mint",
                    };
                    setNotes((a) => [n, ...a]);
                    navigate(n.folder);
                    openNote(n.id);
                  }
                }}
              >
                <Plus size={14} />
                Add folder
              </button>
            </>
          )}
          <div className="sidebar-bottom">
            <button className="nav-item" onClick={() => navigate("Archive")}>
              <Archive size={16} />
              <span>Archive</span>
            </button>
            <button className="nav-item" onClick={() => U(true)}>
              <Settings2 size={16} />
              <span>Settings</span>
            </button>
            <div className="profile">
              <div className="profile-avatar">✿</div>
              <div>
                <b>Just you</b>
                <small>Taking it one note at a time</small>
              </div>
              <MoreHorizontal size={17} />
            </div>
          </div>
        </aside>
        <section className="notes-panel">
          <div className="panel-top">
            <div className="crumb">
              My little space <ChevronRight size={13} /> Notes
            </div>
            <button
              className="icon-btn"
              aria-label="Search workspace"
              onClick={showPalette}
            >
              <Search size={17} />
            </button>
          </div>
          <div className="list-heading">
            <div>
              <div className="eyebrow">A PLACE FOR YOUR THOUGHTS</div>
              <h1>{view === "Home" ? "Good morning ☀️" : view}</h1>
              <p>
                {view === "Home"
                  ? "A fresh page, whenever you need one."
                  : `${visible.length} little ${visible.length === 1 ? "note" : "notes"} to come back to`}
              </p>
            </div>
            <button className="small-create" onClick={create}>
              <Plus size={15} /> New
            </button>
          </div>
          <div className="list-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a note..."
            />
          </div>
          <div className="note-list">
            {visible.map((n) => (
              <button
                key={n.id}
                className={`note-card ${active === n.id ? "active" : ""}`}
                onClick={() => openNote(n.id)}
              >
                <div className={`note-color ${n.color}`} />
                <div className="note-card-body">
                  <div className="note-card-title">
                    {n.title || "Untitled note"}
                    {n.pinned && <Pin size={12} />}
                  </div>
                  <div className="note-preview">
                    {n.body.replace(/[#*_>\n]/g, " ").slice(0, 95) ||
                      "A blank page, ready for you..."}
                  </div>
                  <div className="note-meta">
                    <span>{n.folder}</span>
                    <span>·</span>
                    <span>{when(n.updated)}</span>
                    {n.tags.slice(0, 1).map((t) => (
                      <span className="tag-chip" key={t}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
            {visible.length === 0 && (
              <div className="empty-list">
                <span>☁️</span>
                <b>No notes found</b>
                <small>Try another search, or make a fresh page.</small>
                <button onClick={create}>Create a note</button>
              </div>
            )}
          </div>
          <div className="list-foot">
            A quiet corner of the internet, just for you <span>✿</span>
          </div>
        </section>
        <section className="editor-area">
          {note ? (
            <>
              <div className="editor-top">
                <button
                  className="mobile-nav back-link"
                  onClick={() =>
                    navigate(view === "Tasks" ? "All notes" : view)
                  }
                >
                  ‹ Notes
                </button>
                <div className="crumb">
                  {note.folder}
                  <ChevronRight size={13} />
                  {note.title || "Untitled note"}
                </div>
                <div className="editor-actions">
                  <button
                    className={`icon-btn ${note.favorite ? "on" : ""}`}
                    onClick={() => update({ favorite: !note.favorite })}
                    aria-label="Favorite"
                  >
                    <Star
                      size={16}
                      fill={note.favorite ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    className={`icon-btn ${note.pinned ? "on" : ""}`}
                    onClick={() => update({ pinned: !note.pinned })}
                    aria-label="Pin"
                  >
                    <Pin size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => {
                      const n = {
                        ...note,
                        id: uid(),
                        title: note.title + " copy",
                        updated: Date.now(),
                      };
                      setNotes((x) => [n, ...x]);
                      openNote(n.id);
                    }}
                    aria-label="Duplicate"
                  >
                    <FilePlus2 size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={remove}
                    aria-label="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                  <span className="action-divider" />
                  <button
                    className="icon-btn"
                    aria-label={
                      note.archived || note.folder === "Archive"
                        ? "Restore note"
                        : "Archive note"
                    }
                    onClick={() => {
                      const restore =
                        note.archived || note.folder === "Archive";
                      update({
                        archived: !restore,
                        folder:
                          note.folder === "Archive" ? "Personal" : note.folder,
                      });
                      navigate(restore ? "All notes" : "Archive");
                    }}
                  >
                    <Archive size={16} />
                  </button>
                </div>
              </div>
              <div className="editor-scroll">
                <article className="paper">
                  <div className="paper-date">
                    <span>✿</span> A LITTLE SPACE TO THINK <i />
                    {new Date(note.updated).toLocaleDateString([], {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </div>
                  <input
                    className="title-input"
                    value={note.title}
                    placeholder="Untitled note"
                    onChange={(e) => update({ title: e.target.value })}
                  />
                  <Suspense fallback={<p>Opening editor…</p>}>
                    <RichEditor
                      key={note.id}
                      body={note.body}
                      document={note.document}
                      onChange={(body, document) =>
                        update({
                          body,
                          document,
                          originalBody: note.originalBody ?? note.body,
                        })
                      }
                      onTag={() => {
                        const tag = prompt("Add a tag")?.trim();
                        if (tag && !note.tags.includes(tag))
                          update({ tags: [...note.tags, tag] });
                      }}
                    />
                  </Suspense>
                  <div className="editor-bottom">
                    <span>
                      <Check size={13} />{" "}
                      {saveError
                        ? "Unsaved — storage unavailable"
                        : "Saved locally"}
                    </span>
                    <span>{note.tags.join(" · ")}</span>
                  </div>
                </article>
              </div>
              <footer className="statusbar">
                <span>
                  <FileText size={13} /> Rich text
                </span>
                <span>
                  {note.body.length} characters <b>·</b>{" "}
                  {note.body.split("\n").length} lines
                </span>
                <button aria-pressed={focus} onClick={() => setFocus(!focus)}>
                  {focus ? "Exit focus" : "Focus mode"} <ArrowRight size={13} />
                </button>
              </footer>
            </>
          ) : (
            <div className="empty-editor">
              <div className="empty-illustration">
                📝<span>✦</span>
              </div>
              <h2>A little room to think.</h2>
              <p>Choose a note to settle in, or start with a fresh page.</p>
              <button className="new-note" onClick={create}>
                <Plus size={16} /> Create a note
              </button>
              <small>Your notes stay right here on this device.</small>
            </div>
          )}
        </section>
        <aside className="right-panel">
          <div className="right-heading">
            <span>YOUR DAY</span>
            <button
              className="icon-btn"
              aria-label="Appearance settings"
              onClick={() => U(true)}
            >
              <MoreHorizontal size={17} />
            </button>
          </div>
          <div className="day-card">
            <div className="day-label">A NEW LITTLE DAY</div>
            <div className="day-date">
              {new Date().toLocaleDateString([], {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </div>
            <div className="day-mood">
              Make today your own <span>☀️</span>
            </div>
            <div className="progress-track">
              <i
                style={{
                  width: `${tasks.length ? Math.round((tasks.filter((t) => t.done).length / tasks.length) * 100) : 0}%`,
                }}
              />
            </div>
            <div className="progress-label">
              {tasks.filter((t) => t.done).length} of {tasks.length} little
              things done
            </div>
          </div>
          <div className="tasks-heading">
            <div>
              <h3>Little things</h3>
              <span>A gentle to-do list</span>
            </div>
            <button
              className="icon-btn"
              aria-label="Focus new task"
              onClick={() => document.getElementById("task-input")?.focus()}
            >
              <Plus size={17} />
            </button>
          </div>
          <form className="task-add" onSubmit={addTask}>
            <Plus size={15} />
            <input
              id="task-input"
              value={taskText}
              onChange={(e) => T(e.target.value)}
              placeholder="Add something small..."
            />
          </form>
          <div className="task-list">
            {tasks.map((t) => (
              <button
                className={`task-row ${t.done ? "done" : ""}`}
                aria-pressed={t.done}
                key={t.id}
                onClick={() =>
                  setTasks((ts) =>
                    ts.map((a) =>
                      a.id === t.id ? { ...a, done: !a.done } : a,
                    ),
                  )
                }
              >
                <span className="checkbox">
                  {t.done && <Check size={12} />}
                </span>
                <span>{t.text}</span>
              </button>
            ))}
            {tasks.length === 0 && (
              <div className="no-tasks">
                A clear little slate. Add a task above ✿
              </div>
            )}
          </div>
          <div className="gentle-card">
            <div className="gentle-sparkle">
              <Sparkles size={16} />
            </div>
            <b>A note to self</b>
            <p>
              You don't have to do it all today. Just the next little thing.
            </p>
            <span>— your kind inner voice</span>
          </div>
          <div className="right-footer">
            Made with a little love <span>♡</span>
          </div>
        </aside>
      </div>
      {showSearch && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) S(false);
          }}
        >
          <div className="command-box" role="dialog" aria-label="Quick search">
            <div className="command-input">
              <Search size={18} />
              <input
                autoFocus
                placeholder="Search notes, or find your way..."
                value={paletteQuery}
                onChange={(e) => {
                  setPaletteQuery(e.target.value);
                  setResultIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") S(false);
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    setResultIndex((i) =>
                      Math.max(
                        0,
                        Math.min(
                          results.length - 1,
                          i + (e.key === "ArrowDown" ? 1 : -1),
                        ),
                      ),
                    );
                  }
                  if (e.key === "Enter" && results[resultIndex])
                    chooseResult(results[resultIndex]);
                }}
              />
              <button
                className="icon-btn"
                aria-label="Close search"
                onClick={() => S(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="command-label">YOUR NOTES</div>
            {!results.length && (
              <p className="command-label">No matching notes</p>
            )}
            {results.map((n, index) => (
              <button
                className={`command-result ${index === resultIndex ? "highlighted" : ""}`}
                key={n.id}
                onClick={() => chooseResult(n)}
              >
                <FileText size={16} />
                <span>{n.title || "Untitled note"}</span>
                <small>{n.folder}</small>
                <ArrowRight size={14} />
              </button>
            ))}
            <div className="command-hint">
              <Command size={13} /> Navigate <ArrowDown size={13} />{" "}
              <ArrowRight size={13} /> open{" "}
              <span>Search stays on this device</span>
            </div>
          </div>
        </div>
      )}
      {showSettings && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) U(false);
          }}
        >
          <div className="settings-box" role="dialog" aria-label="Appearance">
            <button
              className="settings-close icon-btn"
              aria-label="Close settings"
              onClick={() => U(false)}
            >
              <X size={17} />
            </button>
            <div className="eyebrow">MAKE YOURSELF AT HOME</div>
            <h2>A little personalization</h2>
            <p>Choose a color that feels like you.</p>
            <div className="theme-grid">
              {[
                ["lavender", "Lavender dream"],
                ["strawberry", "Strawberry milk"],
                ["matcha", "Matcha green"],
                ["peach", "Peach blossom"],
                ["ocean", "Ocean blue"],
                ["midnight", "Midnight dark"],
              ].map(([key, label]) => (
                <button
                  className={`theme-option ${theme === key ? "chosen" : ""}`}
                  key={key}
                  onClick={() => setTheme(key)}
                >
                  <i className={`swatch ${key}`} />
                  {label}
                  {theme === key && <Check size={14} />}
                </button>
              ))}
            </div>
            <div className="settings-note">
              <BookOpen size={16} />
              <div>
                <b>Khmer & Unicode friendly</b>
                <small>Write in any language, right here in your notes.</small>
              </div>
            </div>
            <div className="settings-note">
              <BookOpen size={16} />
              <div>
                <b>Your notes are stored on this device</b>
                <small>
                  Saved in this browser. Export and backup tools are not
                  included yet.
                </small>
              </div>
            </div>
            <button className="settings-done" onClick={() => U(false)}>
              All done <Heart size={14} />
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
