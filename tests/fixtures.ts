import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";
import { enter, freshProgress } from "@/engine/narrative-engine";
import type { MainProgress, NodeId } from "@/types/movie";

const progressPrefix = "muay-film-v2:";
const pageKeys = new WeakMap<Page, string>();

export const movieTest = base.extend<Record<never, never>, {
  playerSession: { cookies: Awaited<ReturnType<BrowserContext["cookies"]>>; key: string };
}>({
  playerSession: [async ({ browser }, use, worker) => {
    const external = Boolean(process.env.PLAYWRIGHT_BASE_URL);
    const email = process.env.PLAYWRIGHT_PLAYER_EMAIL ?? (external ? null : "returning-player@example.test");
    const password = process.env.PLAYWRIGHT_PLAYER_PASSWORD ?? (external ? null : "E2e-password-123");
    if (!email || !password) throw new Error("Set credentials for a test player with completed onboarding.");

    const context = await browser.newContext({ baseURL: worker.project.use.baseURL });
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByLabel("อีเมล").fill(email);
    await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await expect(page.locator(".hero-actions")).toHaveAttribute("aria-busy", "false");
    const key = await page.evaluate((prefix) => Object.keys(localStorage).find((entry) => entry.startsWith(prefix)), progressPrefix);
    const cookies = await context.cookies();
    await context.close();
    if (!key) throw new Error("The signed-in player has no progress storage key.");
    await use({ key, cookies });
  }, { scope: "worker" }],
  page: async ({ page, playerSession }, runWithPage) => {
    await page.context().addCookies(playerSession.cookies);
    pageKeys.set(page, playerSession.key);
    await runWithPage(page);
  },
});

export async function seed(page: Page, node: NodeId, extra: Partial<MainProgress> = {}, unlocked = {}) {
  await page.addInitScript(({ key, main, unlocked }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, state: { main, unlocked } }));
  }, { key: playerProgressKey(page), main: { ...enter(freshProgress(), node), ...extra }, unlocked });
}

export function snapshot(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}").state, playerProgressKey(page));
}

export function playerProgressKey(page: Page) {
  const key = pageKeys.get(page);
  if (!key) throw new Error("Use the signed-in movie fixture to access player progress.");
  return key;
}

export async function finishSequence(page: Page) {
  await expect(page.locator(".loading-overlay")).toHaveCount(0);
  const slider = page.getByRole("slider", { name: "ตำแหน่งรับชม" });
  await page.mouse.move(112, 110);
  await expect(slider).toBeVisible();
  await slider.fill(await slider.getAttribute("max") ?? "4");
}

export async function cdptouchSwipe(page: Page, x: number, y: number, dx: number, dy = 0) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let step = 1; step <= 10; step++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + dx * step / 10, y: y + dy * step / 10 }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
