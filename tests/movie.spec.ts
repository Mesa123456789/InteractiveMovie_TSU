import { expect } from "@playwright/test";
import { movieTest as test, seed, snapshot } from "./fixtures";
import { captureAnimation } from "./animation-frames";

for (const reducedMotion of ["no-preference"] as const) {
  test(`position animations run automatically under ${reducedMotion}`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await seed(page, "c1", {}, { c1: "s1" });
    await page.goto("/");
    await expect(page.locator(".hero-actions")).toHaveAttribute("aria-busy", "false");
    await expect(page.getByRole("button", { name: "แอนิเมชันเต็มรูปแบบ" })).toHaveCount(0);
    await expect(page.locator("#episodes")).toBeVisible();
    await expect(page.locator(".episode-card").first()).toBeInViewport();
    const modal = await captureAnimation(page, ".episode-card:first-child", [".episode-detail"], 810);
    const panel = modal.series(".episode-detail");
    expect(panel[0].top - panel.at(-1)!.top).toBeGreaterThan(90);
    expect(panel[0].top - panel.at(-1)!.top).toBeLessThanOrEqual(101);
    expect(panel.at(-1)!.opacity).toBe(1);
    const openingPositions = panel.map(({ y }) => Math.round(y)).filter((y) => y > 8 && y < 92);
    expect(new Set(openingPositions).size).toBeGreaterThanOrEqual(3);
    expect(panel.every(({ same }) => same)).toBe(true);
    const close = await captureAnimation(page, ".episode-detail-close", [".episode-detail"], 810);
    const closing = close.series(".episode-detail");
    const intermediateClose = closing.map(({ y }) => Math.round(y)).filter((y) => y > 8 && y < 90);
    expect(new Set(intermediateClose).size).toBeGreaterThanOrEqual(3);
    expect(closing.every(({ same }) => same)).toBe(true);
    expect(close.frames.at(-1)!.nodes[".episode-detail"]).toBeNull();

    await page.goto("/journey");
    await expect(page.getByTestId("coverflow").locator(".swiper-slide-active")).toHaveCount(1);
    const rail = ".coverflow[data-tab=choice] .swiper-wrapper";
    const next = await page.locator(".coverflow[data-tab=choice] .swiper-slide-next").getAttribute("data-swiper-slide-index");
    const incoming = `.coverflow[data-tab=choice] .swiper-slide[data-swiper-slide-index="${next}"] .cover-card`;
    const art = incoming + " .static-image";
    const swipe = await captureAnimation(page, "#choice-next", [rail, incoming, art], 810);
    const railFrames = swipe.series(rail);
    const railStart = swipe.before[rail]!.x;
    const railEnd = railFrames.at(-1)!.x;
    expect(railStart - railEnd).toBeGreaterThan(250);
    expect(railFrames.filter(({ x }) => x < railStart - 20 && x > railEnd + 20).length).toBeGreaterThan(3);
    expect(railFrames.every(({ same }) => same)).toBe(true);
    expect(swipe.series(incoming).every(({ same }) => same)).toBe(true);
    expect(swipe.series(incoming).filter(({ scale }) => scale > 0.87 && scale < 0.99).length).toBeGreaterThan(3);
    expect(swipe.series(art).filter(({ filter }) => {
      const value = Number(filter.match(/brightness\(([^)]+)\)/)?.[1]);
      return value > 0.8 && value < 0.99;
    }).length).toBeGreaterThan(3);

    const choiceDeck = ".coverflow-gesture:has(#choice-next)";
    const gameDeck = ".coverflow-gesture:has(#game-next)";
    const tabs = await captureAnimation(page, "#journey-game", [choiceDeck, gameDeck], 810);
    for (const deck of [choiceDeck, gameDeck]) {
      const frames = tabs.series(deck);
      expect(frames.every(({ same }) => same)).toBe(true);
      expect(frames.filter(({ x }) => Math.abs(x) > 5 && Math.abs(x) < 43).length).toBeGreaterThan(3);
    }
    await expect(page.getByRole("heading", { name: "จับคู่มื้อเช้า" })).toBeVisible();

    expect(errors).toEqual([]);
    await info.attach("position-frames", { body: JSON.stringify({ modal, close, swipe, tabs }),
      contentType: "application/json" });
  });
}

test("reduced motion keeps fades and light but removes travel, and never blocks input", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, "c1", {}, { c1: "s1" });
  await page.goto("/");
  await expect(page.locator(".hero-actions")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator(".episode-card").first()).toBeInViewport();
  const modal = await captureAnimation(page, ".episode-card:first-child", [".episode-detail"], 810);
  const panel = modal.series(".episode-detail");
  // Fades in place: opacity changes over several frames, position barely moves.
  expect(panel.filter(({ opacity }) => opacity > 0.05 && opacity < 0.95).length).toBeGreaterThanOrEqual(2);
  expect(Math.abs(panel[0].top - panel.at(-1)!.top)).toBeLessThan(12);
  expect(panel.at(-1)!.opacity).toBe(1);
  await page.locator(".episode-detail-close").click();
  await expect(page.locator(".episode-detail")).toHaveCount(0);
  await expect(page.locator('a[href="/watch?flow=final"]')).toBeEnabled();
});

test("homepage displays streaming hero and six episode cards in first viewport", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero-actions")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator(".home-page .grain")).toHaveCount(0);
  await expect(page.locator(".site-header .brand")).toHaveCount(0);
  await expect(page.getByTestId("movie-logo")).toBeVisible();
  await expect(page.locator("#episodes")).toBeVisible();
  await expect(page.locator(".episode-card")).toHaveCount(6);
  await expect(page.locator(".episode-card").first()).toBeInViewport();
  await expect(page.locator(".episode-card").last()).toBeInViewport({ ratio: 1 });
  // All 6 cards fit on desktop, so scroll arrows and pagination dots remain hidden.
  await expect(page.locator(".rail-arrow")).toHaveCount(0);
  await expect(page.locator(".rail-dots")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => ({ y: scrollY, overflow: document.documentElement.scrollHeight - innerHeight })))
    .toEqual({ y: 0, overflow: 0 });
});

test("single-screen homepage, episode details and the one player", async ({ page }, info) => {
  // This test covers a player with no mission progress. The shared test account may already have finished the
  // final flow in final.spec.ts, which legitimately unlocks every episode, so hide that progress here.
  await page.route("**/api/final-flow", (route) =>
    route.request().method() === "GET" ? route.fulfill({ status: 200, json: { playerId: null, trip: null } }) : route.continue());
  await page.goto("/");
  await expect(page.locator(".hero-actions")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator(".hero-actions .action")).toHaveCount(1);
  await expect(page.locator(".hero-actions a.action.primary")).toHaveAttribute("href", "/watch?flow=final");
  const cards = page.locator(".episode-card");
  await expect(cards).toHaveCount(6);
  for (const text of ["ภาพยนตร์โต้ตอบ", "กรุงเทพฯ / ปักกิ่ง", "6 ตอน", "ย้อนดูการเดินทาง"]) {
    await expect(page.getByText(text, { exact: true })).toHaveCount(0);
  }
  await expect(page.locator("#episodes")).toBeVisible();
  await expect(cards.last()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "ดูตัวอย่าง" })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("home-desktop.png"), animations: "disabled" });
  const before = (await snapshot(page)).main;
  await cards.nth(1).click();
  const detail = page.getByRole("dialog");
  await expect(detail).toHaveAccessibleName("คำแรกที่เปิดใจ");
  await expect(detail.getByRole("button", { name: "ยังไม่ปลดล็อก" })).toBeDisabled();
  await expect(detail.locator(".episode-dialog-shade")).toHaveCSS("backdrop-filter", "blur(8px)");
  await page.keyboard.press("Escape");
  await expect(detail).toBeAttached();
  await expect(detail).toHaveCount(0);
  await expect(cards.nth(1)).toBeFocused();
  expect((await snapshot(page)).main).toEqual(before);
  await cards.first().click();
  await expect(detail.getByRole("button", { name: "เริ่มรับชม" })).toBeEnabled();
  await page.screenshot({ path: info.outputPath("episode-detail-desktop.png"), animations: "disabled" });
  await detail.getByRole("button", { name: "ปิดรายละเอียด" }).click();
  await expect(detail).toHaveCount(0);
  await cards.first().click();
  await detail.getByRole("button", { name: "เริ่มรับชม" }).click();
  // One player: the episode card opens the journey player. Before the pre-test every entry resumes the journey.
  await expect(page).toHaveURL(/\/watch\?ep=1$/);
  await expect(page.locator("[data-screen=S3]")).toBeVisible();
  await expect(page.locator(".player-controls")).toHaveCount(0);
  await page.getByRole("link", { name: "กลับหน้าหลัก" }).first().click();
  await expect(page).toHaveURL("/");
});

test("coverflow navigation, drag, card selection and replay in the one player", async ({ page }, info) => {
  // Only the older movie progress unlocks c1 here; hide any journey progress left by final.spec.ts.
  await page.route("**/api/final-flow", (route) =>
    route.request().method() === "GET" ? route.fulfill({ status: 200, json: { playerId: null, trip: null } }) : route.continue());
  await seed(page, "s2", { time: 7, choices: { c1: 0 } }, { c1: "s1" });
  await page.goto("/journey");
  await expect(page.getByText("ย้อนดูการเดินทาง", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "เล่นอีกครั้ง", exact: true })).toBeEnabled();
  await page.screenshot({ path: info.outputPath("journey-desktop.png"), animations: "disabled" });
  const main = (await snapshot(page)).main;
  const background = page.locator(".journey-back");
  const original = await background.getAttribute("style");
  await page.getByRole("button", { name: "การ์ดถัดไป" }).click();
  await expect(page.getByRole("heading", { name: "ออกจากวัดลามะ", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "ยังไม่ปลดล็อก", exact: true })).toBeDisabled();
  await expect.poll(async () => (await background.last().getAttribute("style"))?.includes("temple-exit")).toBe(true);
  expect(await background.last().getAttribute("style")).not.toBe(original);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "เส้นทางเที่ยวปักกิ่ง", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "การ์ดก่อนหน้า" }).click();
  await expect(page.getByRole("heading", { name: "ออกจากวัดลามะ", exact: true })).toBeVisible();
  const active = page.getByTestId("coverflow").locator('.cover-card[data-center="true"]');
  const box = (await active.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 125, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: "เส้นทางเที่ยวปักกิ่ง", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "มินิเกม" }).click();
  await expect(page.getByRole("heading", { name: "จับคู่มื้อเช้า", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "ทางเลือก" }).click();
  await expect(page.getByRole("heading", { name: "หน้าร้านเกี๊ยว", exact: true })).toBeVisible();
  await page.locator('.coverflow[data-tab="choice"] .cover-card[data-offset="1"]').click();
  await expect(page.getByRole("heading", { name: "ออกจากวัดลามะ", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "การ์ดก่อนหน้า" }).click();
  await expect(page.getByRole("heading", { name: "หน้าร้านเกี๊ยว", exact: true })).toBeVisible();
  const carousel = page.getByTestId("coverflow");
  await expect(carousel.locator(".swiper-slide-active .cover-card")).toHaveAttribute("data-center", "true");
  await page.getByRole("button", { name: "การ์ดก่อนหน้า" }).click();
  await expect(page.getByRole("heading", { name: "เส้นทางเที่ยวปักกิ่ง", exact: true })).toBeVisible();
  await carousel.locator(".carousel-dots").getByRole("button", { name: "หน้าร้านเกี๊ยว", exact: true }).click();
  await expect(page.getByRole("heading", { name: "หน้าร้านเกี๊ยว", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "เล่นอีกครั้ง", exact: true }).click();
  await expect(page).toHaveURL(/\/watch\?at=c1$/);
  await expect(page.locator("[data-screen]")).toBeVisible();
  await expect(page.locator(".player-controls")).toHaveCount(0);
  expect((await snapshot(page)).main).toEqual(main);
});

