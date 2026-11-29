import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const testService = "http://127.0.0.1:54529";
const password = "E2e-password-123";

test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "These scenarios use the local Supabase HTTP double.");

async function credentials(page: Page, email: string, secret: string, registration = false) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  if (registration) await page.getByLabel("Confirm password").fill(secret);
  await page.getByRole("button", { name: registration ? "Create Account" : "Sign In", exact: true }).click();
}

async function emailLink(request: APIRequestContext, email: string, type: "email" | "recovery") {
  const response = await request.get(`${testService}/test/email`, { params: { email, type } });
  const { link } = await response.json();
  expect(link).toBeTruthy();
  return String(link);
}

async function logout(page: Page) {
  await page.locator(".profile-link").click();
  await page.getByRole("button", { name: "ออกจากระบบ", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();
}

test("protected pages require a signed-in player with a completed profile", async ({ page }) => {
  for (const route of ["/", "/watch", "/journey", "/ending", "/onboarding"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();
  }
  await expect(page.getByText("Continue as Guest")).toHaveCount(0);
});

test("email verification, first-time onboarding, failed save, refresh and returning sign-in", async ({ page, request }) => {
  const email = `${randomUUID()}@example.test`;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login?view=register");
  await credentials(page, email, password, true);
  await expect(page.getByRole("status")).toContainText("a verification link will arrive");
  await credentials(page, email, password);
  await expect(page.getByRole("form").getByRole("alert")).toHaveText("Verify your email address before signing in.");

  const confirmation = await emailLink(request, email, "email");
  await page.goto(confirmation);
  await expect(page.getByRole("button", { name: "Verify Email" })).toBeVisible();
  await page.getByRole("button", { name: "Verify Email" }).click();
  await expect(page.getByRole("status")).toHaveText("Your email is verified. Sign in to continue.");
  await credentials(page, email, "a-wrong-password");
  await expect(page.getByRole("form").getByRole("alert")).toHaveText("The email or password is incorrect.");
  await credentials(page, email, password);
  await expect(page.getByRole("heading", { name: "Before Your Journey" })).toBeVisible();
  await page.goto("/watch");
  await expect(page).toHaveURL(/\/onboarding$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.getByLabel("Display name").fill("หมวย 小梅");
  await page.getByLabel("Avatar").selectOption("jade");
  const save = page.getByRole("button", { name: "Save and Continue" });
  const acknowledgment = page.getByRole("checkbox", { name: /accept how my information will be used/ });
  await expect(save).toBeDisabled();
  await acknowledgment.check();
  await expect(save).toBeEnabled();
  await request.post(`${testService}/test/fail-next-write`, { data: { email } });
  await save.click();
  await expect(page.getByRole("form", { name: "Before Your Journey" }).getByRole("alert")).toContainText("Your answers are still here");
  await expect(page.getByLabel("Display name")).toHaveValue("หมวย 小梅");
  await expect(page.getByLabel("Avatar")).toHaveValue("jade");
  await expect(acknowledgment).toBeChecked();
  await save.click();
  await expect(page.locator(".hero-actions button")).toBeEnabled();
  await page.goto("/research");
  await expect(page.getByText("Research enrollment is currently closed.", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "Back to the movie" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.locator(".hero-actions button")).toBeEnabled();
  await logout(page);
  await page.goto("/journey");
  await expect(page).toHaveURL(/\/login$/);
  await credentials(page, email, password);
  await expect(page.locator(".hero-actions button")).toBeEnabled();
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/$/);
});

test("confirmation-disabled signup and password recovery use separate sessions", async ({ page, request }) => {
  const email = `auto-expire-${randomUUID()}@example.test`;
  await page.goto("/login?view=register");
  await credentials(page, email, password, true);
  await expect(page.getByRole("status")).toContainText("Your account is ready");
  await credentials(page, email, password);
  await expect(page.getByRole("heading", { name: "Before Your Journey" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Before Your Journey" })).toBeVisible();
  await page.getByRole("button", { name: "ออกจากระบบ", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();

  await page.getByRole("link", { name: "Forgot password?" }).click();
  const forgot = page.getByRole("form", { name: "Reset Password", exact: true });
  await forgot.getByLabel("Email", { exact: true }).fill(email);
  await forgot.getByRole("button", { name: "Send Reset Link" }).click();
  await expect(page.getByRole("status")).toContainText("a reset link will arrive");
  await page.goto(await emailLink(request, email, "recovery"));
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Choose a New Password" })).toBeVisible();
  await page.goto("/watch");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/auth/reset-password");
  await page.getByLabel("New password", { exact: true }).fill("E2e-new-password-456");
  await page.getByLabel("Confirm password").fill("E2e-new-password-456");
  await page.getByRole("button", { name: "Update Password" }).click();
  await expect(page.getByRole("status")).toContainText("Your password has been updated");
  await credentials(page, email, password);
  await expect(page.getByRole("form").getByRole("alert")).toHaveText("The email or password is incorrect.");
  await credentials(page, email, "E2e-new-password-456");
  await expect(page.getByRole("heading", { name: "Before Your Journey" })).toBeVisible();
});
