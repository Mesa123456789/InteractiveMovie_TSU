# Test Report

## Final UI จาก Figma (22 ธ.ค. 2026)

Build, TypeScript, ESLint ผ่าน Vitest 57/57 Playwright: รอบสุดท้ายผ่าน 11/11 รอบก่อนหน้าไม่ผ่านรอบละ 1–2 ข้อจากจังหวะเวลาในชุดทดสอบ (แก้แล้ว 2 จุด) และข้อแอนิเมชันหน้าแรกที่ผ่านไม่สม่ำเสมอ รายละเอียดและข้อจำกัดอยู่ใน `docs/figma/IMPLEMENTATION_REPORT.md`

## Progress, Episode Completion และ Unlock (17 ธ.ค. 2026)

สภาพแวดล้อม: สำเนาโปรเจกต์บน Linux, Node 22, `npm ci`, Chrome (system) ผ่าน `PLAYWRIGHT_CHANNEL=chrome`, Supabase HTTP double (`tests/supabase-double.mjs`) สำหรับ E2E, PGlite สำหรับ SQL, Supabase จริง (`ejopgqkbppmckhtbcghb`) แบบอ่านอย่างเดียว

### ผลการทดสอบ

| ชุด | คำสั่ง | ผล |
|---|---|---|
| Unit (Vitest) ทั้งหมด | `npx vitest run` | **41/41 ผ่าน** (7 ไฟล์ รวม `tests/episode-progress.test.ts` ใหม่ 6 ข้อ) |
| Type check | `npx next typegen && npx tsc --noEmit` | ผ่าน |
| ESLint ไฟล์ที่แก้ | `npx eslint src/features/final src/components/home src/stores tests/episode-progress.test.ts` | ผ่าน ไม่มี warning |
| E2E ภารกิจ | `npx playwright test tests/final.spec.ts --project=desktop` | **ผ่าน** (36 วินาที) |
| E2E หนังเดิม หน้าแรก | `tests/movie.spec.ts` "single-screen homepage…" | เดิมพังเมื่อรันต่อจาก `final.spec.ts` (บัญชีทดสอบเดียวกันเล่นภารกิจจบแล้ว → EP2 ถูกปลดล็อกจริงตามกติกาใหม่) ปรับ test ให้จำลองผู้เล่นที่ไม่มีความคืบหน้าภารกิจ ข้อตรวจ "ยังไม่ปลดล็อก" ผ่านแล้ว ส่วนท้ายของ test (เล่นวิดีโอ) รันไม่ได้ในสำเนาทดสอบเพราะไม่มีไฟล์สื่อ ต้องรันซ้ำบนเครื่องที่มีไฟล์ครบ |
| SQL migrations + ร่างใหม่ | PGlite: migrations เดิม 7 ไฟล์ → `supabase/tests/research_schema.sql` → `supabase/proposed/20261218090000_final_flow_research.sql` → `research_schema.sql` อีกรอบ | ผ่านทุกขั้น (ร่าง migration ไม่ทำให้ test เดิมพัง) |

### กรณีที่ครอบคลุม

| กรณี | ทดสอบโดย | ผล |
|---|---|---|
| ผู้เล่นใหม่: เปิดเฉพาะ EP1 | unit | ✅ |
| เล่นภารกิจจบ (ข้อมูลรูปแบบเดียวกับแถวจริงใน DB) → ทุกตอน `completed` | unit + E2E | ✅ |
| เล่นค้างกลางทาง: ตอนที่ผ่าน milestone = completed, ตอนถัดไป = in_progress, ที่เหลือ locked | unit (E1, SUMMER_K) | ✅ |
| ช่วงแบบทดสอบก่อนเรียนไม่นับเป็นการเล่นตอน | unit | ✅ |
| ระบบหนังเดิมยังปลดล็อกตามเดิม | unit + `narrative.test.ts` เดิม | ✅ |
| UI อัปเดตหลังเล่นจบโดยไม่ Refresh (กดกลับหน้าหลักจาก X2) | E2E | ✅ |
| Refresh หลังลบ localStorage (จำลองเปลี่ยนเครื่อง / login ใหม่) → อ่านจาก DB ยังครบ | E2E | ✅ |
| `completedAt` ถูกบันทึกและตรงกับวันที่ `completed` | E2E + unit (schema ปฏิเสธเวลาไม่ตรงวัน) | ✅ |
| คำตอบภารกิจ, ตั๋ว, ผล L01 ผิดแล้วลองใหม่ ยังบันทึกครบ | E2E เดิม | ✅ |
| Replay หนังเดิมไม่เปลี่ยนสถานะปลดล็อก | โค้ด: replay เก็บใน `state.replay` แยกจาก `main` (ไม่เปลี่ยน) | ✅ (ตรวจโค้ด) |
| Replay ภารกิจ | ภารกิจยังไม่มีปุ่มเล่นซ้ำ | ไม่เกี่ยว (แผนใน Migration Plan) |

### ข้อจำกัดของการทดสอบ

- E2E ใช้ Supabase double ไม่ใช่ Supabase จริง; ฝั่ง Supabase จริงตรวจด้วยการอ่าน (ข้อมูล, RLS, function, log) เท่านั้น ไม่ได้เขียนข้อมูลทดสอบลงฐานจริง
- รูปใน `public/figma` และ `public/preview` ไม่ได้คัดลอกมาในสภาพแวดล้อมทดสอบ (มี 404 ของรูป ไม่กระทบผลทดสอบ)
- ยังไม่ได้ทดสอบบนเครื่องของผู้ใช้หลัง deploy: ควรเปิดหน้าหลักด้วยบัญชีที่เล่นจบแล้วและตรวจว่าการ์ดทั้ง 6 ตอนขึ้น "ดูแล้ว"


## UI, card flip และ Animation (thread "Match UI and animation to Figma") · 17 ธ.ค. 2026

สภาพแวดล้อม: สำเนาโฟลเดอร์ `InteractiveMovie_TSU` (รวมไฟล์ของ thread progress เวลา 09:55 UTC), Node 22, Next 16, Playwright กับ Google Chrome ของระบบ (`PLAYWRIGHT_CHANNEL=chrome`), Supabase double ในเครื่อง (`tests/supabase-double.mjs`)

| ตรวจ | ผล |
|---|---|
| `next typegen` + `tsc --noEmit` | ผ่าน ไม่มี error |
| `eslint src tests` | ผ่าน ไม่มี warning |
| `vitest run` | 35/35 ผ่าน |
| Playwright desktop (1440×900) | 9/10 ผ่าน; 1 ไม่ผ่านอยู่ในส่วน unlock ของ thread progress (ดูด้านล่าง) |
| Playwright mobile (390×844 / 844×390) | 7/7 ผ่าน |
| Final flow end-to-end (`final.spec.ts`) รวม retry, ตั๋ว, restore, export ภาพการ์ด | ผ่าน |

### Test ที่แก้

- `tests/movie.spec.ts`: test ตรวจ animation เดิมรันทั้ง `no-preference` และ `reduce` และคาดว่าเคลื่อนไหวเต็มแม้ใน `reduce` ซึ่งขัดกับข้อกำหนดใหม่ จึงรันเฉพาะ `no-preference` และเพิ่ม test ใหม่ `reduced motion skips movement but keeps every state reachable` (dialog ไม่ slide, การ์ดพรแสดงทันทีและกดต่อได้)
- `tests/mobile.spec.ts`: test "full prayer reveal fit the landscape screen" เปลี่ยน `emulateMedia` เป็น `no-preference` เพราะต้องการตรวจ flash เต็มรูปแบบ

### ไม่ผ่านตอนรัน (thread progress แก้แล้วด้วย stub /api/final-flow)

- `single-screen homepage, episode details, …` คาดว่าตอนที่ยังล็อกจะมีปุ่ม "ยังไม่ปลดล็อก" ที่กดไม่ได้ แต่หลังเปลี่ยนเงื่อนไข unlock ใหม่ ตอนนั้นเล่นได้แล้ว

### Screenshot

บันทึกจาก `final.spec.ts` ที่ 1440×900 และ 390×844: home, PRE1, L01, D5 (บัตรนักเดินทางหลังยกเลิกการพลิก), E1, F02, X2 (บัตรระดับ 4 พร้อมความทรงจำ) ยังไม่ได้เทียบกับ Figma เพราะยังไม่มี Figma

## UI ตาม Figma, อนิเมชั่น และรวม flow · 18 ธ.ค. 2026

| ตรวจ | ผล |
|---|---|
| `next typegen` + `tsc --noEmit` | ผ่าน |
| `eslint src tests` | ผ่าน |
| `vitest run` | 41/41 ผ่าน (รวม `episode-progress.test.ts`) |
| Playwright desktop (1440×900) | 10/10 ผ่าน |
| Playwright mobile (390×844 / 844×390) | 7/7 ผ่าน |
| Playwright auth | 3/3 ผ่าน |

### Test ที่แก้

- ย้อนการเปลี่ยนแปลงเรื่อง reduced motion ของ 17 ธ.ค.: `movie.spec.ts` กลับมาตรวจอนิเมชั่นทั้ง `no-preference` และ `reduce` และลบ test `reduced motion skips movement…`, `mobile.spec.ts` กลับไปใช้ `reduce` (ดู ANIMATION_GUIDELINES)
- ปุ่มดูหนังแยกบนหน้าแรกถูกเอาออก: สัญญาณว่า store พร้อมเปลี่ยนจาก `.hero-actions button` เป็น `.hero-actions[aria-busy="false"]` (fixtures, movie, auth, mobile), การดูต่อใช้ปุ่ม "ดูต่อ" ในรายละเอียดตอนที่ 1, และลบการตรวจ "เริ่มใหม่" ท้าย `all games and checkpoints…` (ชื่อ test เปลี่ยนเป็น `… completion returns home`)
- `final.spec.ts`: ฉากหนังเลื่อน range ไปที่ค่า `max` (ความยาวคลิปเป็นมิลลิวินาที) แทนค่า 4000

### Screenshot (Project files `ims-ui/screens/`)

`clip-P1-desktop.png`, `clip-P1-mobile.png`, `home-figma-tokens.jpg`, `PRE1-figma-tokens.jpg`, `L01-figma-layout.jpg` เทียบกับเฟรม Figma ที่ viewport 1440 และ 390


## Telemetry พฤติกรรมในภารกิจ (เธรด Progress / Research) · 18 ธ.ค. 2026

| ชุด | ผล |
|---|---|
| `npx vitest run` | 46/46 ผ่าน (เพิ่ม `tests/telemetry.test.ts` 5 ข้อ) |
| `npx tsc --noEmit`, ESLint ไฟล์ที่แก้ | ผ่าน |

ข้อที่ทดสอบ: แยกพฤติกรรมก่อน/หลัง feedback, คำตอบแรกและคำตอบสุดท้าย, การเปลี่ยนคำตอบ, ลำดับการเลือก, จำนวนครั้งฟังเสียงต่อคำ, เวลา active (ตัดช่วง tab ซ่อนและ idle เกิน 60 วินาที), การกลับมาหน้าเดิม (F03) นับเป็นหลัง feedback, ลำดับ action และผลของเกมห่อเกี๊ยว, ประทับ contentVersion เฉพาะทริปใหม่, schema ปฏิเสธข้อความอิสระและ key แปลก
ยังไม่ได้ทดสอบใน browser จนกว่าเธรด UI จะต่อ hook เข้ากับหน้าจอ

### Telemetry, end to end (18 Dec, after the UI wiring)

`tests/final.spec.ts` now also checks the saved database copy after a full run: `contentVersion` is `final-2026.12.18`, L01 carries `sentence-2` and WRAP5 `wrap-2`, L01 (wrong first, then right) has one submission before feedback and one after, feedback views and pick order are recorded, and the whole snapshot stays under the 24,576-byte limit. Result: 1 passed (Chrome, Supabase double). tsc, ESLint and Vitest 46/46 also pass on the merged code.
