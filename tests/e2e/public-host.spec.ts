import { test, expect } from "@playwright/test";

test("credit-ratings.graphai.eu is behind the GCP OAuth wall", async ({ page }) => {
  const res = await page.goto("https://credit-ratings.graphai.eu/", {
    waitUntil: "domcontentloaded",
  });
  expect(res, "navigation response").not.toBeNull();
  expect(res!.ok(), `HTTP ${res!.status()}`).toBeTruthy();
  expect(page.url()).toMatch(/sign-in/);
  await expect(page.getByRole("link", { name: /continue with google/i })).toBeVisible();
  await expect(page.getByText(/ratings table/i)).toHaveCount(0);
});

test("GRA-12 credit-ratings.graphai.eu resolves HTTPS", async ({ page }) => {
  const res = await page.goto("https://credit-ratings.graphai.eu/sign-in.html", {
    waitUntil: "domcontentloaded",
  });
  expect(res, "navigation response").not.toBeNull();
  expect(res!.ok(), `HTTP ${res!.status()}`).toBeTruthy();
});
