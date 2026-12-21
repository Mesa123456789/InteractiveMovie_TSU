import { expect } from "@playwright/test";
import { cdptouchSwipe, movieTest as test } from "./fixtures";

test("portrait homepage and coverflow support touch swipes without overflow", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator(".hero-actions")).toHaveAttribute("aria-busy", "false");
  await expect(page.getByText("กรุงเทพฯ / ปักกิ่ง", { exact: true })).toHaveCount(0);
  const cardsOnHome = page.locator(".episode-card");
  await expect(cardsOnHome).toHaveCount(6);
  await expect(cardsOnHome.first()).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("home-mobile.png"), animations: "disabled", scale: "css" });
  const tops = await cardsOnHome.evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  await expect(page.locator(".rail-arrow-next")).toBeVisible();
  await cardsOnHome.first().tap();
  const detail = page.getByRole("dialog");
  await expect(detail).toHaveAccessibleName("คิดถึงบ้าน");
  await detail.getByRole("button", { name: "ปิดรายละเอียด" }).tap();
  await expect(detail).toHaveCount(0);
  await expect(page.locator(".rail-arrow-next")).toBeVisible();
  const railBox = (await page.locator(".episode-rail").boundingBox())!;
  await cdptouchSwipe(page, railBox.x + railBox.width * 0.8, railBox.y + railBox.height / 2, -220, 0);
  await expect.poll(() => page.locator(".episode-rail").evaluate((el) => el.scrollLeft)).toBeGreaterThan(20);
  await page.locator(".rail-arrow-next").tap();
  await cardsOnHome.last().scrollIntoViewIfNeeded();
  await expect(cardsOnHome.last()).toBeInViewport({ ratio: 1 });
  await cardsOnHome.last().click();
  await expect(detail).toHaveAccessibleName("ร้านเดิม ความรู้สึกใหม่");
  await detail.getByRole("button", { name: "ปิดรายละเอียด" }).tap();
  await expect(detail).toHaveCount(0);
  await page.getByRole("link", { name: "การเดินทาง", exact: true }).click();
  await expect(page.getByRole("heading", { name: "หน้าร้านเกี๊ยว" })).toBeVisible();
  const active = (await page.getByTestId("coverflow").locator('.cover-card[data-center="true"]').boundingBox())!;
  await cdptouchSwipe(page, active.x + active.width / 2, active.y + active.height / 2, -110);
  await expect(page.getByRole("heading", { name: "ออกจากวัดลามะ" })).toBeVisible();
  await page.getByRole("tab", { name: "มินิเกม" }).tap();
  await expect(page.getByRole("heading", { name: "จับคู่มื้อเช้า" })).toBeVisible();
  const cards = page.locator('.coverflow[data-tab="game"]');
  await expect(cards).toHaveCSS("opacity", "1");
  await expect(cards.locator('.cover-card[data-offset="1"]')).toHaveCSS("opacity", "0.7");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("journey-mobile.png"), animations: "disabled", scale: "css" });
});

test("episode cards open the one player on a phone, and the traveler card fits", async ({ page }, info) => {
  await page.route("**/api/final-flow", (route) =>
    route.request().method() === "GET" ? route.fulfill({ status: 200, json: { playerId: null, trip: null } }) : route.continue());
  await page.goto("/");
  await expect(page.locator(".hero-actions")).toHaveAttribute("aria-busy", "false");
  await page.locator(".episode-card").first().tap();
  await page.getByRole("dialog").getByRole("button", { name: "เริ่มรับชม" }).tap();
  await expect(page).toHaveURL(/\/watch\?ep=1$/);
  await expect(page.locator("[data-screen]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("player-mobile.png"), scale: "css" });
});
