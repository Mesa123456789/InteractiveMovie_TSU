import { expect } from "@playwright/test";
import { movieTest as test } from "./fixtures";

test("final Flow · complete trip, retry, tickets, restore and export", async ({ page }, info) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".hero-visual img").evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: info.outputPath("home.png") });
  await page.locator('a[href="/watch?flow=final"]').click();
  const stage = page.locator("[data-screen]");
  const button = () => stage.locator("button.action").last().click();
  const choose = async (...indexes: number[]) => {
    for (const i of indexes) await stage.locator("button.ff-paper, button.answer-card").nth(i).click();
  };
  // Language word cards are shuffled on every visit; pick them by their content index.
  const words = async (...indexes: number[]) => {
    // A tap only plays the word; keyboard Enter places it (the drag path is exercised on L02 below).
    for (const i of indexes) await stage.locator(`.wo-bank button[data-word="${i}"]`).press("Enter");
  };
  const reward = page.locator(".completion[data-overlay]");
  const seenRewards: string[] = [];
  for (let count = 0; count < 120; count++) {
    await page.locator("[data-screen], .completion[data-overlay]").first().waitFor();
    // Episode reward (display only) appears above the next screen whenever an episode ends.
    if (await reward.count()) {
      seenRewards.push((await reward.locator(".completion-kicker").textContent()) ?? "");
      await reward.getByRole("button", { name: "เก็บและดูเรื่องราวต่อ" }).click();
      continue;
    }
    const id = (await stage.getAttribute("data-screen")) as string;
    if (["PRE1", "S5", "S6", "L01", "D5", "E1", "E5", "F02", "WRAP1", "WRAP3", "WRAP5", "R5", "X2"].includes(id)) {
      if (["S5", "S6", "D5", "E5", "R5", "X2"].includes(id)) await page.waitForTimeout(1800);
      await page.screenshot({ path: info.outputPath(id + ".png") });
      await page.setViewportSize({ width: 390, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      await page.screenshot({ path: info.outputPath(id + "-mobile.png") });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    if (id === "X2") break;
    if (/^K|_K$/.test(id)) {
      // Visual-novel dialogue: each click finishes the line, the next one advances; the last one moves on.
      for (let c = 0; c < 30 && (await stage.getAttribute("data-screen")) === id; c++) {
        await stage.locator(".kd-next").click().catch(() => {});
      }
      await expect(stage).not.toHaveAttribute("data-screen", id);
      continue;
    }
    const range = stage.locator("input[type=range]");
    if (await range.count()) await range.fill((await range.getAttribute("max")) as string);
    else if (/^C|^V/.test(id)) await choose(0);
    else if (id === "E3") {
      await stage.locator(".ff-hold").focus();
      await page.keyboard.down("Space");
      await expect(stage).toHaveAttribute("data-screen", "P2_CONT", { timeout: 10_000 });
      await page.keyboard.up("Space");
    } else {
      if (/^PRE|^POST\d/.test(id)) await choose(0);
      if (id === "D1") await choose(0);
      if (id === "S5") {
        // Tassel title reward: tied titles are picked first, then "เก็บลงบัตร".
        const tie = stage.locator(".title-reward-choice");
        if (await tie.count()) await tie.first().click();
        await expect(stage.locator(".title-token").first()).toBeVisible();
      }
      if (id === "L01") {
        await words(0, 1);
        await button();
        await stage.getByText("ลองใหม่", { exact: true }).click();
      }
      if (id === "L01" || id === "L05") await words(1, 3);
      if (id === "L02") {
        // Real pointer drag: word 1 into slot 1, then tapping a card must not move it.
        const card = stage.locator('.wo-bank button[data-word="1"]');
        const slot = stage.locator(".wo-slot").first();
        const a = (await card.boundingBox())!, b = (await slot.boundingBox())!;
        await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await page.mouse.down();
        for (let k = 1; k <= 12; k++) await page.mouse.move(a.x + (b.x - a.x) * k / 12 + a.width / 2, a.y + (b.y - a.y) * k / 12 + a.height / 2);
        await page.mouse.up();
        await expect(slot.locator('button[data-word="1"]')).toBeVisible();
        await stage.locator('.wo-bank button[data-word="3"]').click();
        await expect(stage.locator('.wo-bank button[data-word="3"]')).toBeVisible();
        await words(3, 0);
      }
      if (["L03", "L04"].includes(id)) await words(1, 3, 0);
      if (id === "E1") await stage.locator("button.ff-wish").nth(2).click();
      if (id === "E2") await stage.locator("textarea").fill("private");
      if (id === "F01" || id === "G2_FREE") await choose(0, 1);
      if (id === "F02") await choose(2, 8);
      if (id === "F03") await choose(3);
      // Dumpling wrap: the player decides every step; nothing is unlocked until a choice is made.
      if (id === "WRAP1" || id === "WRAP5") await expect(stage.locator("button.action.primary")).toBeDisabled();
      if (id === "WRAP1") {
        await stage.getByRole("radio", { name: "1 ช้อน" }).click();
        await stage.getByRole("radio", { name: "กลางแผ่นแป้ง" }).click();
      }
      if (id === "WRAP2") await stage.getByRole("radio").first().click();
      if (id === "WRAP3") for (let i = 0; i < 3; i++) await stage.locator(".ff-pleat-btn").click();
      if (id === "WRAP4") await stage.getByRole("radio").first().click();
      if (id === "WRAP5") {
        await stage.locator(".ff-cut").click();
        await expect(stage.locator(".ff-wrap-result")).toContainText("ทรงสวย ปิดสนิท");
      }
      await button();
    }
    await expect(page.locator(`[data-screen="${id}"]`)).toHaveCount(0);
  }
  // EP1–2 (after C1), EP4 (after C2) and EP5 (after C3) end with the reward overlay; EP3 and EP6 end on E5 and R5.
  expect(seenRewards).toEqual(["จบตอนที่ 1–2", "จบตอนที่ 4", "จบตอนที่ 5"]);
  await expect(stage).toHaveAttribute("data-screen", "X2");
  await expect.poll(async () => (await (await page.request.get("/api/final-flow")).json()).trip.screen).toBe("X2");
  const { trip } = await (await page.request.get("/api/final-flow")).json();
  expect(trip.results.L01.attempts).toBe(2);
  expect(Object.keys(trip.results)).toHaveLength(10);
  expect(trip.tickets).toEqual(["WANG", "NANLUO", "SHICHAHAI"]);
  expect(JSON.stringify(trip)).not.toContain("private");
  expect(trip.telemetry.WRAP3.actions).toContain("pleat-3");
  expect(trip.telemetry.WRAP5.outcome).toBe("sealed");
  // Research telemetry: versions stamped, and L01 (wrong first, then right) splits behaviour around the feedback.
  expect(trip.contentVersion).toBe("final-2026.12.18");
  expect(trip.telemetry.L01.minigameVersion).toBe("sentence-2");
  expect(trip.telemetry.WRAP5.minigameVersion).toBe("wrap-2");
  expect(trip.telemetry.L01.before.submissions).toHaveLength(1);
  expect(trip.telemetry.L01.after.submissions).toHaveLength(1);
  expect(trip.telemetry.L01.feedbackViews).toBeGreaterThanOrEqual(1);
  expect(trip.telemetry.L01.before.picks.length).toBeGreaterThan(0);
  expect(new TextEncoder().encode(JSON.stringify(trip)).length).toBeLessThan(24576);
  await page.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith("muay-final:"))
      .forEach((k) => localStorage.removeItem(k)),
  );
  await page.reload();
  await expect(stage).toHaveAttribute("data-screen", "X2");
  const download = page.waitForEvent("download");
  await stage.getByText("บันทึกภาพ").click();
  expect((await download).suggestedFilename()).toBe("beijing.png");
  expect(trip.completed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(trip.completedAt.slice(0, 10)).toBe(trip.completed);

  // Regression: finishing the final flow must unlock and complete the home episode rail, straight from the
  // database copy, without a manual refresh and even after the local copy is gone.
  const rail = page.locator(".episode-card");
  const expectAllCompleted = async () => {
    await expect(rail).toHaveCount(6);
    for (let i = 0; i < 6; i++) {
      await expect(rail.nth(i)).toHaveAttribute("data-status", "completed");
      await expect(rail.nth(i)).toHaveAttribute("data-locked", "false");
    }
    await expect(page.locator('a[href="/watch?flow=final"]')).toContainText("เดินทางอีกครั้ง");
  };
  await stage.getByRole("link", { name: "กลับหน้าหลัก" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expectAllCompleted();
  await page.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith("muay-final:"))
      .forEach((k) => localStorage.removeItem(k)),
  );
  await page.reload();
  await expectAllCompleted();

  // Episode cards replay inside the same player and never save over the finished journey.
  const saved = (await (await page.request.get("/api/final-flow")).json()).trip;
  await rail.nth(3).click();
  await page.getByRole("dialog").getByRole("button", { name: "เล่นอีกครั้ง" }).click();
  await expect(page).toHaveURL(/\/watch\?ep=4$/);
  await expect(page.locator(".ff-replay-tag")).toContainText("ตอน 4");
  await expect(stage).toHaveAttribute("data-screen", "P2_CONT");
  await page.goto("/journey");
  await page.getByRole("button", { name: "การ์ดถัดไป" }).click();
  await expect(page.getByRole("heading", { name: "ออกจากวัดลามะ", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "เล่นอีกครั้ง", exact: true }).click();
  await expect(page).toHaveURL(/\/watch\?at=c2$/);
  await expect(stage).toHaveAttribute("data-screen", "C2");
  await choose(1);
  const replayEnd = page.locator(".completion[data-overlay]");
  await expect(replayEnd.locator(".completion-kicker")).toHaveText("จบตอนที่ 4");
  await expect(replayEnd.locator(".tc")).toBeVisible();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: info.outputPath("replay-end.png") });
  await expect(replayEnd.getByRole("link", { name: "ดูตอนถัดไป" })).toHaveAttribute("href", "/watch?ep=5");
  const after = (await (await page.request.get("/api/final-flow")).json()).trip;
  expect(after.revision).toBe(saved.revision);
  expect(after.tickets).toEqual(saved.tickets);
  await replayEnd.getByRole("link", { name: "กลับหน้าหลัก" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(errors).toEqual([]);
});
