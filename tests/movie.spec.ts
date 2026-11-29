import { expect } from "@playwright/test";
import { finishSequence, movieTest as test, playerProgressKey, seed, snapshot } from "./fixtures";
import { captureAnimation } from "./animation-frames";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`position animations run automatically under ${reducedMotion}`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await seed(page, "c1", {}, { c1: "s1" });
    await page.goto("/");
    await expect(page.locator(".hero-actions button")).toBeEnabled();
    await expect(page.getByRole("button", { name: "แอนิเมชันเต็มรูปแบบ" })).toHaveCount(0);
    await page.getByRole("button", { name: "ตอนทั้งหมด", exact: true }).click();
    await expect(page.locator("#episodes")).not.toHaveAttribute("inert", "");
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

    await page.goto("/watch");
    await expect(page.locator(".choice-grid .choice-card").last()).toBeEnabled();
    const choice = await captureAnimation(page, ".choice-grid > :last-child .choice-card",
      [".choice-fill", ".choice-cloud", ".choice-panel", ".media-surface"], 1550);
    const fill = choice.before[".choice-fill"]!;
    expect(choice.series(".choice-fill").every((frame) => frame.same && frame.transform === fill.transform &&
      frame.left === fill.left && frame.top === fill.top && frame.width === fill.width)).toBe(true);
    const cloud = choice.series(".choice-cloud");
    expect(cloud.filter(({ x }) => x > 5 && x < 350).length).toBeGreaterThan(3);
    expect(Math.max(...cloud.map(({ x }) => x))).toBeGreaterThan(400);
    expect(cloud.every((frame) => frame.same && Math.abs(frame.width - cloud[0].width) < 0.1 &&
      Math.abs(frame.top - cloud[0].top) < 0.1)).toBe(true);
    const choiceLast = choice.frames.findLast(({ nodes }) => nodes[".choice-panel"])!;
    expect(choice.frames.find(({ nodes }) => nodes[".media-surface"])!.ms).toBeGreaterThan(choiceLast.ms);
    await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s1b/);

    await page.goto("/");
    await expect(page.locator(".hero-actions button")).toBeEnabled();
    await page.evaluate((key) => {
      const saved = JSON.parse(localStorage.getItem(key)!);
      Object.assign(saved.state.main, { node: "g2", from: "temple", prayer: null, blessing: null });
      localStorage.setItem(key, JSON.stringify(saved));
    }, playerProgressKey(page));
    await page.goto("/watch");
    await page.locator(".prayer-option").first().click();
    await expect(page.locator(".prayer-particles")).toHaveAttribute("data-particles-ready", "true");
    const blessing = await captureAnimation(page, ".prayer-footer button",
      [".prayer-flash", ".blessing-card", ".blessing-action", ".prayer-particles"], 1670);
    const glow = blessing.series(".prayer-flash").filter(({ width }) => width > 0);
    const center = glow[0].left + glow[0].width / 2;
    expect(glow.every(({ left, top, width, height, same }) => same && Math.abs(width - height) < 1 &&
      Math.abs(left + width / 2 - center) < 2 && Math.abs(top + height / 2 - 450) < 2)).toBe(true);
    expect(glow.filter(({ scale }) => scale > 0.25 && scale < 1.3).length).toBeGreaterThan(3);
    const cards = blessing.series(".blessing-card").filter(({ width }) => width > 0);
    expect(cards.filter(({ scale, opacity }) => scale > 0.55 && scale < 0.98 && opacity > 0).length).toBeGreaterThanOrEqual(3);
    expect(cards.some(({ scale }) => scale > 1.01)).toBe(true);
    const card = cards.at(-1)!;
    expect(card.width / card.height).toBeCloseTo(0.73, 2);
    expect(Math.abs(card.height / 900 - 0.67)).toBeLessThan(0.02);
    expect(card.top / 900).toBeCloseTo(0.11, 2);
    expect(card.left + card.width / 2).toBeCloseTo(720, 0);
    const actionPositions = blessing.series(".blessing-action").map(({ y }) => Math.round(y)).filter((y) => y > 0 && y < 12);
    expect(new Set(actionPositions).size).toBeGreaterThanOrEqual(2);
    expect(blessing.series(".prayer-particles").some(({ opacity }) => opacity > 0.2)).toBe(true);
    await expect(page.locator(".blessing-action button")).toBeEnabled();
    expect(errors).toEqual([]);
    await info.attach("position-frames", { body: JSON.stringify({ modal, close, swipe, tabs, choice, blessing }),
      contentType: "application/json" });
  });
}

test("homepage reveals the same six cards and reverses without scrolling the document", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator(".hero-actions button")).toBeEnabled();
  const toggle = page.locator(".episode-reveal-toggle");
  const rail = page.locator("#episodes");
  await expect(page.locator(".home-page .grain")).toHaveCount(0);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(rail).toHaveAttribute("inert", "");
  await expect(page.locator(".episode-card")).toHaveCount(6);
  await expect(page.locator(".episode-card").first()).not.toBeInViewport();
  const selectors = [".episode-section", ".episode-gradient", ".hero-content", ".hero-visual", ".site-header"];
  const open = await captureAnimation(page, ".episode-reveal-toggle", selectors, 1050);
  const section = open.series(".episode-section");
  const start = open.before[".episode-section"]!.top;
  const end = section.at(-1)!.top;
  expect(start - end).toBeGreaterThan(180);
  expect(section.filter(({ top, same }) => same && top < start - 8 && top > end + 8).length).toBeGreaterThan(3);
  expect(open.series(".episode-gradient").filter(({ opacity }) => opacity > 0.03 && opacity < 0.97).length).toBeGreaterThan(3);
  expect(open.series(".hero-content").at(-1)!.y).toBeCloseTo(-60, 0);
  for (const selector of [".hero-visual", ".site-header"]) {
    expect(new Set(open.series(selector).map(({ top, left, width, height }) => [top, left, width, height].join(","))).size).toBe(1);
  }
  await expect(rail).not.toHaveAttribute("inert", "");
  await expect(page.locator(".episode-card").last()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.mouse.move(430, 350);
  await page.mouse.wheel(0, -340);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".episode-gradient")).toHaveCSS("opacity", "0");
  await page.mouse.wheel(0, 340);
  await page.mouse.wheel(0, 340);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect.poll(() => page.locator(".episode-gradient").evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.05);
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".episode-gradient")).toHaveCSS("opacity", "0");
  await toggle.click();
  await expect(rail).not.toHaveAttribute("inert", "");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".episode-gradient")).toHaveCSS("opacity", "0");
  expect(await page.evaluate(() => ({ y: scrollY, overflow: document.documentElement.scrollHeight - innerHeight })))
    .toEqual({ y: 0, overflow: 0 });
  await info.attach("episode-reveal-frames", { body: JSON.stringify(open), contentType: "application/json" });
});

test("single-screen homepage, episode details, seeking, audio, auto-hide, close and resume", async ({ page }, info) => {
  await page.goto("/");
  const start = page.getByRole("button", { name: "เริ่มการเดินทาง", exact: true });
  await expect(start).toBeEnabled();
  const cards = page.locator(".episode-card");
  await expect(cards).toHaveCount(6);
  for (const text of ["ภาพยนตร์โต้ตอบ", "กรุงเทพฯ / ปักกิ่ง", "6 ตอน", "ย้อนดูการเดินทาง"]) {
    await expect(page.getByText(text, { exact: true })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "ตอนทั้งหมด", exact: true }).click();
  await expect(page.locator("#episodes")).not.toHaveAttribute("inert", "");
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
  await expect(page.locator(".player-controls")).toHaveAttribute("data-visible", "false", { timeout: 10_000 });
  await page.mouse.move(550, 270);
  await expect(page.locator(".player-controls")).toHaveAttribute("data-visible", "true");
  await page.getByRole("button", { name: "หยุดชั่วคราว" }).click();
  const time = page.getByRole("slider", { name: "ตำแหน่งรับชม" });
  const paused = Number(await time.inputValue());
  await page.getByRole("button", { name: "ไปข้างหน้า 10 วินาที" }).click();
  expect(Number(await time.inputValue())).toBeCloseTo(paused + 10, 1);
  await page.getByRole("button", { name: "ย้อนกลับ 10 วินาที" }).click();
  expect(Number(await time.inputValue())).toBeCloseTo(paused, 1);
  await time.fill(await time.getAttribute("max") ?? "0");
  await expect(page.locator(".choice-panel")).toHaveCount(0);
  await time.fill("5");
  await expect(page.locator(".subtitle-layer")).toHaveText("หมวยกำคูปองอาหารอยู่หน้าโรงอาหาร");
  await expect(page.locator(".movie-still img").first()).toHaveCSS("object-fit", "cover");
  await page.getByRole("button", { name: "เสียงและคำบรรยาย" }).click();
  await expect(page.getByRole("radio", { name: "ไทย" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "English" })).toBeDisabled();
  await page.getByRole("button", { name: "เสร็จ" }).click();
  await expect(page.locator(".loading-overlay")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("watch-desktop.png"), animations: "disabled" });
  await page.getByRole("button", { name: "ปิดตัวเล่น" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "ดูต่อ", exact: true }).click();
  await expect(time).toBeVisible();
  expect(Number(await time.inputValue())).toBeGreaterThanOrEqual(5);
  await finishSequence(page);
  await expect(page.getByRole("heading", { name: "หมวยจะทำยังไงดี?" })).toBeVisible();
  await expect.poll(async () => {
    const buttons = await page.locator(".choice-card").evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top));
    return Math.abs(buttons[0] - buttons[1]);
  }).toBeLessThan(2);
  await expect(page.locator(".choice-divider")).toBeVisible();
  await page.reload();
  await expect(page.locator(".frozen-frame")).toHaveAttribute("data-frame", "s1/SC02/4A");
  await page.getByRole("button", { name: "เข้าร้านเกี๊ยว" }).click();
  await expect.poll(() => page.locator(".choice-cloud").evaluate((cloud) =>
    new DOMMatrixReadOnly(getComputedStyle(cloud).transform).m41)).toBeLessThan(-3);
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s2/);
});

test("all games and checkpoints survive refresh, and completion returns home for a new run", async ({ page }, info) => {
  await seed(page, "c1", {}, { c1: "s1" });
  await page.goto("/watch");
  await expect(page.getByRole("button", { name: /กลับหอ/ })).toBeEnabled();
  const runId = (await snapshot(page)).mainRecording?.id;
  await page.getByRole("button", { name: /กลับหอ/ }).click();
  await expect(page.locator(".choice-panel")).toHaveAttribute("aria-busy", "true");
  await expect(page.locator(".media-surface")).toHaveCount(0);
  await expect.poll(() => page.locator(".choice-cloud").evaluate((cloud) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(cloud).transform);
    return matrix.m41;
  })).toBeGreaterThan(3);
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s1b/);
  await finishSequence(page);
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s2/);
  await finishSequence(page);
  const taste = page.getByRole("button", { name: "ลองชิมเลย!" });
  await expect(taste).toBeDisabled();
  await page.getByRole("button", { name: /เจียวเฉวียน/ }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /เจียวเฉวียน/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /เต้าหู้เค็ม/ }).click();
  await page.getByRole("button", { name: /เจียนปิ่งกั่วจื่อ/ }).click();
  await page.screenshot({ path: info.outputPath("breakfast.png"), animations: "disabled" });
  await taste.click();
  await expect(page.getByRole("heading", { name: "ผลลัพธ์การจับคู่" })).toBeVisible();
  await expect(page.locator(".dish-result")).toHaveCount(3);
  await page.getByRole("button", { name: "ลองจับคู่เมนูอื่นๆ" }).click();
  await expect(page.getByRole("button", { name: /เจียวเฉวียน/ })).toHaveAttribute("aria-pressed", "true");
  await taste.click();
  await page.reload();
  await expect(page.locator(".dish-result")).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("breakfast-result.png"), animations: "disabled" });
  await page.getByRole("button", { name: "บันทึกเมนูและเดินทางต่อ" }).click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s3b/);
  await finishSequence(page);
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^temple/);
  await finishSequence(page);
  await expect(page.getByRole("button", { name: "ขอพร", exact: true })).toBeDisabled();
  await expect(page.locator(".prayer-option")).toHaveCount(9);
  await page.getByRole("button", { name: "การเดินทาง", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "การเดินทาง", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".prayer-particles")).toHaveAttribute("data-particles-ready", "true");
  await expect(page.locator(".prayer-particles")).toHaveAttribute("data-particle-count", "38");
  await page.screenshot({ path: info.outputPath("prayer-selection.png"), animations: "disabled" });
  await page.getByRole("button", { name: "ขอพร", exact: true }).click();
  await expect(page.locator(".prayer-flash")).toHaveAttribute("data-active", "true");
  await expect(page.getByRole("button", { name: "รับพรและชมต่อ" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "一路平安" })).toBeVisible();
  await expect(page.locator(".blessing-card")).toHaveCount(1);
  await expect.poll(() => page.locator(".blessing-halo").evaluate((halo) => Number(getComputedStyle(halo).opacity))).toBeLessThan(0.69);
  await expect(page.getByRole("button", { name: /หมุน/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "一路平安" })).toBeVisible();
  await expect(page.locator(".prayer-flash")).toHaveAttribute("data-active", "false");
  await page.screenshot({ path: info.outputPath("prayer-card.png"), animations: "disabled" });
  await page.getByRole("button", { name: "รับพรและชมต่อ" }).click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s4/);
  await finishSequence(page);
  await page.getByRole("button", { name: /Summer Palace/ }).click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s5b/);
  const landscape = page.locator(".movie-still img");
  await expect(landscape).toHaveCSS("animation-name", "none");
  await expect(landscape).toHaveCSS("transform", "none");
  await finishSequence(page);
  await expect(page.locator(".frozen-frame")).toHaveAttribute("data-frame", "s5b/SC04/5B");
  await expect(page.locator(".frozen-frame img")).toHaveCSS("object-fit", "cover");
  await page.screenshot({ path: info.outputPath("choice.png"), animations: "disabled" });
  await page.getByRole("button", { name: /มหาวิทยาลัยชิงหัว/ }).click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s6b/);
  await finishSequence(page);
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^shared/);
  await finishSequence(page);
  await expect(page.getByRole("button", { name: "ตรวจคำตอบ" })).toBeDisabled();
  const bank = page.locator(".word-bank");
  for (const word of ["我", "不", "一份", "面条"]) await bank.getByRole("button", { name: new RegExp(word) }).click();
  await page.getByRole("button", { name: "ตรวจคำตอบ" }).click();
  await expect(page.locator(".sentence-slots .word-tile")).toHaveCount(2);
  await expect(page.locator('.sentence-slot[data-correct="true"]')).toHaveCount(2);
  await page.getByRole("button", { name: "ลองใหม่อีกครั้ง" }).click();
  await expect(bank.getByRole("button", { name: /面条/ })).toBeVisible();
  await page.reload();
  await expect(page.locator(".sentence-slots .word-tile")).toHaveCount(2);
  for (const word of ["想要", "饺子"]) await bank.getByRole("button", { name: new RegExp(word) }).click();
  await page.getByRole("button", { name: "ตรวจคำตอบ" }).click();
  await expect(page.getByRole("heading", { name: "我想要一份饺子。" })).toBeVisible();
  await page.getByRole("button", { name: "ให้หมวยสั่งเลย" }).click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s7/);
  await expect(page.locator(".subtitle-layer")).toContainText("我想要一份饺子。");
  const endingSlider = page.getByRole("slider", { name: "ตำแหน่งรับชม" });
  await endingSlider.fill("14");
  await expect(page.locator(".subtitle-layer")).toContainText("นึกถึงเกี๊ยวฝีมือแม่");
  await finishSequence(page);
  await expect(page).toHaveURL("/");
  const restart = page.getByRole("button", { name: "เริ่มใหม่", exact: true });
  await expect(restart).toBeEnabled();
  expect((await snapshot(page)).main).toMatchObject({
    done: true, completed: [1, 2, 3, 4, 5, 6], choices: { c1: 1, c2: 1, c3: 1 }, solved: true,
  });
  if (!process.env.PLAYWRIGHT_BASE_URL) {
    expect(runId).toBeTruthy();
    expect((await snapshot(page)).mainRecording.id).toBe(runId);
    const recorded = async () => {
      const response = await page.request.get("http://127.0.0.1:54529/test/movie-events", { params: { id: runId } });
      return response.json();
    };
    await expect.poll(async () => (await recorded()).map(({ kind }: { kind: string }) => kind)).toContain("complete");
    expect((await recorded()).filter(({ kind }: { kind: string }) => kind === "response")).toHaveLength(0);
  }
  await page.goto("/ending");
  await expect(page).toHaveURL("/");
  await restart.click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s1\//);
  if (runId) expect((await snapshot(page)).mainRecording.id).not.toBe(runId);
  expect((await snapshot(page)).main.choices).toEqual({});
  expect(Object.keys((await snapshot(page)).unlocked)).toHaveLength(6);
});

test("unsent ordinary progress survives reload and retries without blocking the story", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "This scenario checks the local HTTP double's event receipts.");
  let fail = true;
  await page.route("**/api/movie-events", async (route) => {
    if (fail && route.request().postDataJSON().event.kind === "progress") await route.fulfill({ status: 503 });
    else await route.continue();
  });
  await seed(page, "c1");
  await page.goto("/watch");
  await page.getByRole("button", { name: /กลับหอ/ }).click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s1b/);
  await expect(page.getByText("คำตอบบางรายการยังไม่ได้บันทึก")).toBeVisible();
  const runId = (await snapshot(page)).mainRecording.id;
  await page.reload();
  await expect(page.getByText("คำตอบบางรายการยังไม่ได้บันทึก")).toBeVisible();
  expect((await snapshot(page)).mainRecording.id).toBe(runId);
  fail = false;
  await page.getByRole("button", { name: "ลองส่งอีกครั้ง" }).click();
  await expect(page.getByText("บันทึกคำตอบแล้ว", { exact: true })).toHaveCount(1);
  const response = await page.request.get("http://127.0.0.1:54529/test/movie-events", { params: { id: runId } });
  expect((await response.json()).filter(({ kind }: { kind: string }) => kind === "progress")).toHaveLength(1);
});

test("coverflow navigation, drag, card selection and isolated branch replay", async ({ page }, info) => {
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
  await expect(page.locator(".frozen-frame")).toHaveAttribute("data-frame", "s1/SC02/4A");
  await page.getByRole("button", { name: /กลับหอ/ }).click();
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s1b/);
  await finishSequence(page);
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", /^s2/);
  await finishSequence(page);
  await expect(page).toHaveURL("/journey");
  expect((await snapshot(page)).main).toEqual(main);
});

test("a failed shot can retry at the same position", async ({ page }) => {
  const url = "**/preview/cafeteria.webp*";
  await page.route(url, (route) => route.abort());
  await seed(page, "s1", { time: 1.5 });
  await page.goto("/watch");
  await expect(page.locator(".frame-error")).toContainText("โหลดภาพยนตร์ไม่ได้");
  expect((await snapshot(page)).main.time).toBe(1.5);
  await page.unroute(url);
  await page.getByRole("button", { name: "ลองอีกครั้ง" }).click();
  await expect(page.locator(".frame-error")).toHaveCount(0);
  await expect(page.locator(".media-surface")).toHaveAttribute("data-shot", "s1/SC01/1A");
});

test("word tiles support pointer placement, keyboard placement and reordering", async ({ page }) => {
  await seed(page, "g3");
  await page.goto("/watch");
  await page.locator(".word-bank").getByRole("button", { name: /我/ }).dragTo(page.locator(".sentence-slot").first(), { steps: 10 });
  await expect(page.locator(".sentence-slot").nth(0)).toContainText("我");
  const want = page.locator(".word-bank").getByRole("button", { name: /想要/ });
  await want.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect(page.locator(".sentence-slot").nth(1)).toContainText("想要");
  await page.locator(".sentence-slot").nth(0).getByRole("button").dragTo(page.locator(".sentence-slot").nth(1), { steps: 10 });
  await expect(page.locator(".sentence-slot").nth(0)).toContainText("想要");
  await expect(page.locator(".sentence-slot").nth(1)).toContainText("我");
});
