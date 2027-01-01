import { expect, test } from "@playwright/test";

test("the board starts dark and remembers a system or explicit theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-motif", "dark");
  await page.getByRole("button", { name: "Appearance, dark" }).click();
  await page.getByRole("menuitemradio", { name: "Light" }).click();
  await page.reload();
  await expect(root).toHaveAttribute("data-motif", "light");
  await page.getByRole("button", { name: "Appearance, light" }).click();
  await page.getByRole("menuitemradio", { name: "System" }).click();
  await page.reload();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-motif", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-motif", "light");
  expect(await page.evaluate("document.documentElement.scrollWidth")).toBe(375);
});

test("the board recovers after an initial request fails", async ({ page }) => {
  await page.route(
    "**/api/board",
    (route) => route.fulfill({ status: 503, json: { error: "Temporary outage" } }),
    { times: 1 }
  );
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("Temporary outage");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("status", { name: "Loading board" })).toHaveCount(0);
});

test("a dialog can be canceled then reopened on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/board", (route) =>
    route.fulfill({ json: { categories: [], links: [] } })
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Add a link" }).click();
  const editor = page.getByRole("dialog", { name: "New link" });
  await expect(editor).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(editor).toBeHidden();
  await page.getByRole("button", { name: "Add a link", exact: true }).first().click();
  await expect(editor).toBeVisible();
  expect(await page.evaluate("document.documentElement.scrollWidth")).toBe(375);
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(editor).toBeHidden();
});

test("monochrome link icons stay visible when the theme changes", async ({ page }) => {
  const links = ["white", "black"].map((name) => ({
    id: name,
    categoryId: null,
    name,
    icon: name + ".svg",
    url: "https://example.com/",
    newTab: true,
  }));
  await page.route("**/api/board", (r) => r.fulfill({ json: { categories: [], links } }));
  for (const link of links) {
    await page.route("**/api/icons/" + link.icon, (r) =>
      r.fulfill({
        contentType: "image/svg+xml",
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="12" fill="${link.name}"/></svg>`,
      })
    );
  }
  await page.goto("/");
  const icon = (name: string) => page.getByRole("link", { name }).locator("img");
  await expect(icon("black")).toHaveCSS("filter", /invert\(1\)/);
  await expect(icon("white")).toHaveCSS("filter", "none");
  await page.getByRole("button", { name: "Appearance, dark" }).click();
  await page.getByRole("menuitemradio", { name: "Light" }).click();
  await expect(icon("white")).toHaveCSS("filter", /invert\(1\)/);
  await expect(icon("black")).toHaveCSS("filter", "none");
});
