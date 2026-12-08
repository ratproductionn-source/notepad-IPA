import { TaskItem } from "@tiptap/extension-list";

// Keep checkbox interaction outside the editable paragraph. Moving focus into
// the editor mid-change on WebKit can dispatch a second document transaction.
export const ChecklistItem = TaskItem.extend({
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement("li");
      dom.dataset.type = "taskItem";
      const label = document.createElement("label");
      label.contentEditable = "false";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      const contentDOM = document.createElement("div");
      label.append(checkbox);
      dom.append(label, contentDOM);
      const render = (item: typeof node) => {
        checkbox.checked = item.attrs.checked === true;
        dom.dataset.checked = String(checkbox.checked);
        checkbox.setAttribute(
          "aria-label",
          item.textContent || "Checklist item",
        );
      };
      render(node);
      checkbox.onchange = () => {
        const position = getPos();
        if (position === undefined || editor.isDestroyed) return;
        editor.view.dispatch(
          editor.state.tr.setNodeAttribute(
            position,
            "checked",
            checkbox.checked,
          ),
        );
      };
      return {
        dom,
        contentDOM,
        stopEvent: (event) => label.contains(event.target as Node),
        ignoreMutation: (mutation) =>
          mutation.type !== "selection" &&
          !contentDOM.contains(mutation.target),
        update: (item) => {
          if (item.type !== node.type) return false;
          render(item);
          return true;
        },
      };
    };
  },
});
