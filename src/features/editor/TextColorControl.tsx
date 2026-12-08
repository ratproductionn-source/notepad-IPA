import { useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Baseline, Check, X } from "lucide-react";

const swatches = [
  ["Rose", "#be365a"],
  ["Orange", "#ba5615"],
  ["Gold", "#9b7000"],
  ["Forest", "#207347"],
  ["Ocean", "#1767ac"],
  ["Violet", "#794ab3"],
] as const;

function normalizeHex(value: string) {
  const digits = value.trim().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(digits)) return `#${digits.toLowerCase()}`;
  if (/^[0-9a-f]{3}$/i.test(digits))
    return `#${Array.from(digits, (digit) => digit + digit)
      .join("")
      .toLowerCase()}`;
  return null;
}

export default function TextColorControl({
  editor,
  color,
}: {
  editor: Editor;
  color?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState("");
  const hex = normalizeHex(draft);

  function open() {
    // Pasted text can have an rgb() or named color rather than a hex value.
    const context = document.createElement("canvas").getContext("2d");
    if (context)
      context.fillStyle = color || getComputedStyle(editor.view.dom).color;
    setDraft(normalizeHex(context?.fillStyle.toString() ?? "") ?? "#292638");
    dialog.current?.showModal();
  }
  function apply(value: string | null) {
    dialog.current?.close();
    // Return the caret before the click ends so immediate typing (and the
    // on-screen keyboard on iOS) goes to the note, not the closed dialog.
    editor.view.focus();
    if (value) editor.commands.setColor(value);
    else editor.commands.unsetColor();
  }

  return (
    <>
      <button
        type="button"
        title="Text color"
        aria-label="Text color"
        aria-haspopup="dialog"
        className="ink-trigger"
        onMouseDown={(event) => event.preventDefault()}
        onClick={open}
      >
        <Baseline size={17} />
        <i style={{ backgroundColor: color || "var(--text)" }} />
      </button>
      <dialog ref={dialog} className="ink-dialog" aria-label="Text color">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (hex) apply(hex);
          }}
        >
          <header>
            <h2>Text color</h2>
            <button
              type="button"
              aria-label="Close text color"
              onClick={() => dialog.current?.close()}
            >
              <X size={18} />
            </button>
          </header>
          <div className="ink-swatches">
            {swatches.map(([name, value]) => (
              <button
                key={value}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={hex === value}
                style={{ backgroundColor: value }}
                onClick={() => setDraft(value)}
              >
                {hex === value && <Check size={16} />}
              </button>
            ))}
          </div>
          <label className="ink-fields">
            Custom color
            <input
              type="color"
              aria-label="Choose any color"
              value={hex ?? "#292638"}
              onChange={(event) => setDraft(event.target.value)}
            />
          </label>
          <label className="ink-fields">
            Hex code
            <input
              type="text"
              value={draft}
              aria-invalid={!hex}
              spellCheck={false}
              autoComplete="off"
              maxLength={7}
              placeholder="#794ab3"
              onChange={(event) => setDraft(event.target.value)}
            />
          </label>
          <footer>
            <button type="button" onClick={() => apply(null)}>
              Default color
            </button>
            <button type="submit" disabled={!hex}>
              Apply color
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
