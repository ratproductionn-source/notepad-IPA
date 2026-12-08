import { useState } from "react";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
  type JSONContent,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import TextColorControl from "./TextColorControl";
import { TaskList } from "@tiptap/extension-list";
import { ChecklistItem } from "./ChecklistItem";
import MarkdownIt from "markdown-it";
import {
  Bold,
  Italic,
  Heading2,
  List,
  ListChecks,
  Quote,
  Tag,
} from "lucide-react";

// Existing notes are plain strings, sometimes with Markdown. Never interpret
// embedded HTML or fetch an image when opening an old note.
const markdown = new MarkdownIt({ html: false, breaks: true }).disable("image");
function openLegacyNote(body: string) {
  const template = document.createElement("template");
  template.innerHTML = markdown.render(body);
  for (const list of template.content.querySelectorAll("ul")) {
    const items = Array.from(list.children);
    if (
      !items.length ||
      !items.every((item) => /^\[[ xX]\] /.test(item.textContent ?? ""))
    )
      continue;
    list.dataset.type = "taskList";
    for (const item of items) {
      item.setAttribute("data-type", "taskItem");
      const text = document
        .createTreeWalker(item, NodeFilter.SHOW_TEXT)
        .nextNode();
      if (text?.nodeValue) {
        item.setAttribute(
          "data-checked",
          String(/^\[x\]/i.test(text.nodeValue)),
        );
        text.nodeValue = text.nodeValue.replace(/^\[[ xX]\] /, "");
      }
    }
  }
  return template.innerHTML;
}

type Props = {
  body: string;
  document?: JSONContent;
  onChange: (body: string, document: JSONContent) => void;
  onTag: () => void;
};
export default function RichEditor({
  body,
  document: richDocument,
  onChange,
  onTag,
}: Props) {
  const [initialContent] = useState(() => richDocument ?? openLegacyNote(body));
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      TextStyle,
      Color,
      TaskList,
      ChecklistItem,
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "Note body",
        "aria-multiline": "true",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getText(), editor.getJSON()),
  });
  if (!editor) return null;
  return (
    <>
      <FormattingToolbar editor={editor} onTag={onTag} />
      <EditorContent editor={editor} className="rich-editor" />
    </>
  );
}

function FormattingToolbar({
  editor,
  onTag,
}: {
  editor: Editor;
  onTag: () => void;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor || editor.isDestroyed) return null;
      return {
        active: [
          "bold",
          "italic",
          "heading",
          "bulletList",
          "taskList",
          "blockquote",
        ].map((name) => editor.isActive(name)),
        words: editor.getText().trim().split(/\s+/u).filter(Boolean).length,
        color: editor.getAttributes("textStyle").color as string | undefined,
      };
    },
  });
  if (!state) return null;
  const tools = [
    {
      name: "Bold",
      icon: Bold,
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      name: "Italic",
      icon: Italic,
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      name: "Heading",
      icon: Heading2,
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      name: "Bullet list",
      icon: List,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      name: "Checklist",
      icon: ListChecks,
      run: () => editor.chain().focus().toggleTaskList().run(),
    },
    {
      name: "Quote",
      icon: Quote,
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
  ];
  return (
    <div className="format-bar" role="toolbar" aria-label="Note formatting">
      {tools.map(({ name, icon: Icon, run }, index) => (
        <button
          key={name}
          title={name}
          aria-label={name}
          aria-pressed={state.active[index]}
          onMouseDown={(e) => e.preventDefault()}
          onClick={run}
        >
          <Icon size={16} />
        </button>
      ))}
      <TextColorControl editor={editor} color={state.color} />
      <button title="Add tag" aria-label="Add tag" onClick={onTag}>
        <Tag size={15} />
      </button>
      <div className="toolbar-spacer" />
      <span className="word-count">{state.words} words</span>
    </div>
  );
}
