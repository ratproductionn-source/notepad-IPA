import { test, expect } from "@playwright/test";

test.beforeEach(({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});

test("legacy Markdown opens formatted, does not rewrite on open, and survives rich edits", async ({
  page,
}) => {
  const source =
    "**bold text** and *italic* សួស្តី\n\n`<em>code</em>`\n\n- [x] Pack bag";
  await page.addInitScript((source) => {
    if (!localStorage.getItem("mochi.notes"))
      localStorage.setItem(
        "mochi.notes",
        JSON.stringify([
          {
            id: "old",
            title: "Legacy",
            body: source,
            tags: [],
            folder: "Study",
            color: "mint",
            favorite: false,
            pinned: false,
            updated: 1,
          },
        ]),
      );
  }, source);
  await page.goto("/");
  const body = page.getByRole("textbox", { name: "Note body" });
  await expect(body.locator("strong")).toHaveText("bold text");
  await expect(body.locator("em")).toHaveText("italic");
  await expect(body.locator("input")).toBeChecked();
  await expect(body.locator("code")).toHaveText("<em>code</em>");
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("mochi.notes")!)[0].body,
    ),
  ).toBe(source);
  await body.locator("input").uncheck();
  await page.reload();
  await expect(body.locator("input")).not.toBeChecked();
  await expect(body).toContainText("សួស្តី");
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("mochi.notes")!)[0].originalBody,
    ),
  ).toBe(source);
});

test("bold acts on selection and caret, supports undo, and follows the correct note", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^New note/ }).click();
  const body = page.getByRole("textbox", { name: "Note body" });
  await body.fill("One two");
  await body.press("End");
  await body.press("Shift+Home");
  const bold = page.getByRole("button", { name: "Bold", exact: true });
  await bold.click();
  await expect(body.locator("strong")).toHaveText("One two");
  await body.press("Control+z");
  await expect(body.locator("strong")).toHaveCount(0);
  await body.press("End");
  await bold.click();
  await page.keyboard.type(" three");
  await expect(body.locator("strong")).toContainText("three");
  await page
    .getByPlaceholder("Untitled note", { exact: true })
    .fill("Rich note");
  await page.getByRole("button", { name: /^A little welcome / }).click();
  await page.getByRole("button", { name: /^Rich note / }).click();
  await expect(body).toHaveText("One two three");
  await page.reload();
  await expect(body.locator("strong")).toContainText("three");
});

test("global search reaches other folders; archive and focus can be reversed", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Personal", exact: true }).click();
  await page.getByRole("button", { name: "Search all notes" }).click();
  await page
    .getByPlaceholder("Search notes, or find your way...")
    .fill("worth exploring");
  await page.keyboard.press("Enter");
  await expect(page.getByPlaceholder("Untitled note")).toHaveValue(
    "Things worth exploring",
  );
  await page.getByRole("button", { name: "Focus mode" }).click();
  await expect(page.locator(".sidebar")).toBeHidden();
  await page.getByRole("button", { name: "Exit focus" }).click();
  await page.getByRole("button", { name: "Archive note" }).click();
  await expect(page.locator("h1").first()).toHaveText("Archive");
  await page.getByRole("button", { name: "Restore note" }).click();
  await expect(page.locator(".note-list")).toContainText(
    "Things worth exploring",
  );
});

test("typing Markdown converts it inline; bold can be toggled off", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^New note/ }).click();
  const body = page.getByRole("textbox", { name: "Note body" });
  await body.click();
  await page.keyboard.type("**bold text**");
  await expect(body.locator("strong")).toHaveText("bold text");
  await expect(body).toHaveText("bold text");
  await body.press("Control+a");
  await page.getByRole("button", { name: "Bold", exact: true }).click();
  await expect(body.locator("strong")).toHaveCount(0);
  await expect(body).toHaveText("bold text");
});

test("phone navigation exposes notes, tasks, and settings without horizontal scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: /^A little welcome / }).click();
  await expect(page.getByRole("textbox", { name: "Note body" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("button", { name: "‹ Notes" }).click();
  await page.getByRole("button", { name: "Workspace menu" }).click();
  await page.getByRole("button", { name: "Tasks", exact: true }).click();
  await page.getByPlaceholder("Add something small...").fill("Call home");
  await page.getByPlaceholder("Add something small...").press("Enter");
  await page.getByRole("button", { name: "Call home" }).click();
  await expect(page.getByRole("button", { name: "Call home" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Appearance settings" }).click();
  await page.getByRole("button", { name: "Matcha green" }).click();
  await page.getByRole("button", { name: "All done" }).click();
  await page.reload();
  await expect(page.locator("main")).toHaveClass(/theme-matcha/);
  await page.getByRole("button", { name: "Workspace menu" }).click();
  await page.getByRole("button", { name: "Tasks", exact: true }).click();
  await expect(page.getByRole("button", { name: "Call home" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("custom ink affects the selection, survives reload, and resets without removing bold", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^New note/ }).click();
  const body = page.getByRole("textbox", { name: "Note body" });
  const picker = page.getByRole("button", { name: "Text color", exact: true });
  await body.fill("One two");
  await body.press("End");
  for (let i = 0; i < 3; i++) await body.press("Shift+ArrowLeft");
  await page.getByRole("button", { name: "Bold", exact: true }).click();
  await picker.click();
  await page.getByLabel("Hex code").fill("#12xy");
  await expect(
    page.getByRole("button", { name: "Apply color" }),
  ).toBeDisabled();
  await page.getByLabel("Hex code").fill("238acf");
  await page.getByRole("button", { name: "Apply color" }).click();
  await expect(body.locator("span[style]")).toHaveText("two");
  await page.reload();
  await expect(body.locator("span[style]")).toHaveCSS(
    "color",
    "rgb(35, 138, 207)",
  );
  await body.press("Control+a");
  await picker.click();
  await page.getByRole("button", { name: "Default color" }).click();
  await expect(body.locator("span[style]")).toHaveCount(0);
  await expect(body.locator("strong")).toHaveText("two");
});

test("phone color picker applies at the caret and respects reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "New", exact: true }).click();
  const body = page.getByRole("textbox", { name: "Note body" });
  await body.click();
  await page.getByRole("button", { name: "Text color", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Text color" })).toHaveCSS(
    "animation-name",
    "none",
  );
  await page.getByLabel("Choose any color").fill("#c7437d");
  await page.getByRole("button", { name: "Apply color" }).click();
  await page.keyboard.type("Mochi");
  await expect(body.locator("span[style]")).toHaveCSS(
    "color",
    "rgb(199, 67, 125)",
  );
  await expect(body).toHaveText("Mochi");
});
