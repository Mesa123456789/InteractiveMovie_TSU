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
    if (["PRE1", "S5", "S6", "L01", "D5", "T01", "T02", "T03", "T04", "D1", "E1", "E5", "G6", "F02", "WRAP1", "WRAP2", "WRAP3", "WRAP4", "WRAP5", "G5", "R5", "X2"].includes(id)) {
      const stamp = ["D5", "E5", "G6"].indexOf(id);
      if (stamp >= 0) {
        // The part gives its title first, then the card shows the new stamp and the title.
        const title = ["นักสื่อสารข้ามภาษา", "นักสำรวจเรื่องราว", "นักชิมประจำทริป"][stamp];
        await expect(stage.locator(".title-reward h2")).toHaveText(title);
        await page.screenshot({ path: info.outputPath(id + "-title.png") });
        await stage.getByRole("button", { name: "เก็บลงบัตร" }).click();
        await expect(stage.locator('.tc-stamps li[data-on="true"]')).toHaveCount(stamp + 1);
        await expect(stage.locator(".tc-title", { hasText: title })).toBeVisible();
        if (id === "G6") await expect(stage.locator(".tc-title")).toHaveCount(3);
      }
      if (["S5", "S6", "D5", "E5", "R5", "X2"].includes(id)) await page.waitForTimeout(1800);
      await page.screenshot({ path: info.outputPath(id + ".png") });
      await page.setViewportSize({ width: 390, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      await page.screenshot({ path: info.outputPath(id + "-mobile.png") });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    if (id === "X2") break;
    if (/^K|_K$/.test(id)) {
      // Figma: one page with one button.
      await button();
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
        // dnd-kit ignores clicks for 50 ms after a drop; go on once the dropped card has landed.
        await expect(page.locator(".wo-lifted")).toHaveCount(0);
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
      // Dumpling wrap v3: the button opens only after the movement itself.
      if (id.startsWith("WRAP") && id !== "WRAP3") await expect(stage.locator("button.action.primary")).toBeDisabled();
      const decide = (option: string) => stage.getByRole("radio", { name: option, exact: true }).click();
      const drag = async (from: string, to: string) => {
        // hover() waits until the piece has finished springing back from an earlier miss.
        await stage.locator(from).hover();
        const a = (await stage.locator(from).boundingBox())!, b = (await stage.locator(to).boundingBox())!;
        await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await page.mouse.down();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
        await page.mouse.up();
      };
      if (id === "WRAP1") {
        // A decision comes first (one is changed), then the movement.
        await expect(stage.locator(".wrap-fill")).toHaveCount(0);
        await decide("2 ช้อนพูน");
        await decide("1 ช้อน");
        await decide("กลางแผ่นแป้ง");
        // A drop outside the circle springs back and changes nothing.
        await drag(".wrap-fill", ".wrap-foot");
        await expect(stage.locator("button.action.primary")).toBeDisabled();
        await drag(".wrap-fill", ".wrap-target");
      }
      if (id === "WRAP2") await decide("พับครึ่งเป็นรูปพระจันทร์");
      if (id === "WRAP4") await decide("แตะน้ำที่ขอบแล้วกด");
      if (id === "WRAP2" || id === "WRAP5") await drag(".wrap-point", ".wrap-target");
      if (id === "WRAP3") for (let i = 0; i < 4; i++) await stage.locator('.wrap-point[data-state="now"]').click();
      if (id === "WRAP4")
        for (let i = 1; i <= 3; i++) {
          const box = (await stage.locator('.wrap-point[data-state="now"]').boundingBox())!;
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.mouse.down();
          await expect(stage.locator(".wrap-goal strong")).toHaveText(i < 3 ? `${i} / 3 จุด` : "ครบทุกจุดแล้ว");
          await page.mouse.up();
        }
      if (id === "WRAP5") {
        await expect(stage.locator("h2")).toHaveText("ทรงสวย ปิดสนิท");
        await expect(stage.locator(".wrap-dough img")).toHaveAttribute("src", /pork-cabbage-5-cut/);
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
  expect(trip.telemetry.WRAP3.actions).toEqual(["pinch", "pinch", "pinch", "pinch", "pleat-4"]);
  expect(trip.telemetry.WRAP1.actions).toEqual(["amount-2", "amount-1", "place-0", "w3-miss", "w3-fill"]);
  expect(trip.telemetry.WRAP1.before.changes).toBe(1);
  expect(trip.telemetry.WRAP2.actions).toEqual(["fold-0", "w3-fold"]);
  expect(trip.telemetry.WRAP4.actions).toEqual(["seal-1", "w3-seal-1", "w3-seal-2", "w3-seal-3"]);
  expect(trip.telemetry.WRAP5.outcome).toBe("sealed");
  // Tutorials are never assessed.
  for (const id of ["T01", "T02", "T03", "T04"]) expect(trip.telemetry[id].before.submissions).toBeUndefined();
  // Research telemetry: versions stamped, and L01 (wrong first, then right) splits behaviour around the feedback.
  expect(trip.contentVersion).toBe("final-2026.12.22b");
  expect(trip.telemetry.L01.minigameVersion).toBe("sentence-2");
  expect(trip.telemetry.WRAP5.minigameVersion).toBe("wrap-3");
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
  await page.locator("a.ff-close").click();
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

test("final Flow · the other branches lead where the Play Flow says", async ({ page }) => {
  test.setTimeout(120000);
  // The journey is served from here, so nothing of this test reaches the shared player's saved trip.
  const playerId = await page.request.get("/api/final-flow").then(async (r) => (await r.json()).playerId);
  let trip: object = {};
  await page.route("**/api/final-flow", (route) =>
    route.request().method() === "GET" ? route.fulfill({ json: { playerId, trip } }) : route.fulfill({ status: 204 }));
  const at = (id: string) => page.locator(`[data-screen="${id}"]`);
  const start = async (screen: string, extra: object = {}) => {
    trip = { screen, revision: 5, pre: Array(10).fill(0), post: [], results: {}, tickets: [], filling: [0, 1], title: 0, breakfast: "P1A", quantity: 1, ...extra };
    await page.goto("/");
    await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("muay-final:")).forEach((k) => localStorage.removeItem(k)));
    await page.goto("/watch?flow=final");
    await expect(at(screen)).toBeVisible();
  };
  const film = async (id: string) => {
    const range = at(id).locator("input[type=range]");
    await range.fill((await range.getAttribute("max"))!);
  };
  const main = (id: string) => at(id).locator("button.action").last().click();
  const collect = () => page.locator(".completion[data-overlay]").getByRole("button", { name: "เก็บและดูเรื่องราวต่อ" }).click();
  const pick = (id: string, i: number) => at(id).locator("button.ff-paper, button.answer-card").nth(i).click();

  // The speaker beside the instruction plays the example sentence.
  await page.addInitScript(() => {
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    window.speechSynthesis.speak = (line) => void spoken.push(line.text);
  });
  await start("L02");
  await at("L02").locator(".pf-mission .pf-speaker").click();
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual(["这个来一根"]);

  // Film: the controls, the close button and the cursor rest together; there are no gold corners.
  await start("WANG_PRE");
  await expect(at("WANG_PRE").locator(".gold-corners")).toHaveCount(0);
  await page.mouse.move(300, 300);
  await page.mouse.move(320, 320);
  const controls = page.locator(".ff-clip-controls");
  await expect(controls).toHaveCSS("opacity", "1");
  await expect(controls).toHaveCSS("opacity", "0", { timeout: 5000 });
  await expect(page.locator(".ff-close")).toHaveCSS("opacity", "0");
  await expect(page.locator(".ff-clip")).toHaveCSS("cursor", "none");
  await page.mouse.move(340, 340);
  await expect(controls).toHaveCSS("opacity", "1");
  await at("WANG_PRE").getByRole("button", { name: "หยุด" }).click();
  await page.waitForTimeout(3200);
  await expect(controls).toHaveCSS("opacity", "1");

  await start("C1");
  await pick("C1", 1);
  await collect();
  await film("P1B");
  await expect(at("ST1")).toBeVisible();

  await start("C2");
  await pick("C2", 1);
  await collect();
  for (const place of ["SUMMER", "TSINGHUA", "SHICHAHAI"]) {
    await film(place + "_PRE");
    await main(place + "_K");
    await film(place + "_CONT");
    await main(place + "_TICKET");
    if (place === "SUMMER") {
      await pick("C3", 1);
      await collect();
    }
  }
  await expect(at("P3").locator(".pf-call")).toContainText("แม่ · สายเรียกเข้า");

  for (const [id, after] of [["V01", "V02"], ["V02", "T03"]]) {
    await start(id);
    await pick(id, 1);
    await at(id).getByRole("button", { name: "ลองใหม่" }).click();
    await pick(id, 0);
    await expect(at(after)).toBeVisible();
  }

  // A wish kept to oneself skips the writing page.
  await start("E1");
  await at("E1").locator("button.ff-wish").nth(5).click();
  await main("E1");
  await expect(at("E3")).toBeVisible();

  // A wrong check of the edge goes back to closing it.
  await start("F03");
  await pick("F03", 0);
  await main("F03");
  await at("F03").getByRole("button", { name: "ลองใหม่" }).click();
  await expect(at("WRAP4")).toBeVisible();

  // The experimental recipe can be kept or wrapped again.
  await start("G4", { filling: [0, 6] });
  await at("G4").getByRole("button", { name: "ห่อใหม่" }).click();
  await expect(at("G2_FREE")).toBeVisible();
  await start("G4", { filling: [0, 6] });
  await at("G4").getByRole("button", { name: "เก็บสูตรนี้ไว้" }).click();
  await expect(at("L05")).toBeVisible();
});
