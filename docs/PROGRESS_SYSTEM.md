# ระบบ Progress, Episode Completion และ Unlock

อัปเดต 17 ธ.ค. 2026 · ขอบเขต: หน้าหลัก (S2), ภารกิจ `/watch?flow=final`, หนังเดิม `/watch`

## 1. สรุปสาเหตุที่ "เล่นจบแล้วยังไม่ปลดล็อก"

**สาเหตุหลัก: หน้าหลักอ่านสถานะตอนจากระบบ Progress คนละชุดกับที่ผู้เล่นใช้เล่นจริง**

โปรเจกต์มีระบบ Progress สองชุดที่ไม่เคยเชื่อมกัน

| ระบบ | ใช้กับ | เก็บที่ | ใครเขียน |
|---|---|---|---|
| Legacy movie (`MainProgress`) | การ์ดตอนบนหน้าหลัก → `MoviePlayer` (เดิมมีปุ่ม "เริ่มการเดินทาง" ด้วย ปุ่มนี้ถูกถอดออก 18 ธ.ค. ตามที่ผู้ใช้อนุมัติให้มีปุ่มหลักปุ่มเดียว) | Zustand persist ใน localStorage (`muay-film-v2:<user>`) + สำเนาใน `public.gameplay_resume` + `play_sessions` / `episode_progress` ผ่าน outbox | `src/engine/narrative-engine.ts` (`enter()` เติม `completed` / `unlocked`) |
| Final flow (`Trip`) | ปุ่มหลักปุ่มเดียวบนหน้าหลัก → `FinalFlow` (Figma 762:2234) ตั้งแต่ 18 ธ.ค. ฉากหนังในภารกิจเล่นคลิปเรื่องจริงผ่าน `StoryClip` | `public.final_flow_progress.snapshot` (+ สำเนา localStorage `muay-final:<user>`) | `src/features/final/useTrip.ts` → `/api/final-flow` → RPC `save_final_flow` |

การ์ด EP01–EP06 บนหน้าหลักใช้ `main.unlocked` / `main.completed` ของระบบแรกเท่านั้น ส่วนการเล่นภารกิจจนจบเขียนแค่ระบบที่สอง จึงไม่มีโค้ดใดเปลี่ยน `main.unlocked` เลย การ์ด EP02–EP06 จึงค้าง "ยังไม่ปลดล็อก" ตลอด

### หลักฐานจากระบบจริง (Supabase `ejopgqkbppmckhtbcghb`, ตรวจ 17 ธ.ค. 2026 09:50 UTC)

| ตรวจ | ผล |
|---|---|
| Completion event ถูกเรียกจริงหรือไม่ | ใช่ สำหรับภารกิจ: Edge log มี `POST /rest/v1/rpc/save_final_flow` 99 ครั้ง ทุกครั้ง HTTP 200 |
| ข้อมูลถูกบันทึกลง Supabase หรือไม่ | ใช่: `final_flow_progress` 1 แถว `revision = 99`, `screen = X2`, `completed = 2026-12-17`, ผลภารกิจครบ 10 ข้อ |
| Episode ID / User ID ถูกต้องหรือไม่ | ถูก: แถวผูกกับ `auth.uid()` ของบัญชีเดียวที่มี (`profiles` 1 แถว onboarding ครบ) RPC ใช้ `auth.uid()` เอง ไม่รับ user id จาก client |
| RLS อนุญาตให้บันทึกข้อมูลตัวเองหรือไม่ | อนุญาต: `save_final_flow` เป็น security definer ตรวจ `auth.uid()` + onboarding, `read_own_trip` อ่านได้เฉพาะของตัวเอง |
| ระบบหนังเดิมถูกเรียกหรือไม่ | ไม่เลย: `play_sessions` 0, `episode_progress` 0, `gameplay_resume` 0, ไม่มี log `record_movie_event` / `save_gameplay_resume` |
| เงื่อนไข Unlock ใช้ข้อมูลถูกต้องหรือไม่ | **ไม่ถูก**: ใช้เฉพาะ `MainProgress` ซึ่งไม่ถูกแตะเมื่อเล่นภารกิจ |
| Frontend State อัปเดตหลังบันทึกหรือไม่ | ภารกิจอัปเดตเอง แต่ Home ไม่ฟังข้อมูลภารกิจ ยกเว้นข้อความปุ่ม hero ที่อ่านจาก localStorage อย่างเดียว |
| Refresh / Login ใหม่ | ปุ่ม hero อ่าน `readTrip()` จาก localStorage เท่านั้น เปลี่ยนเครื่องหรือล้างเบราว์เซอร์แล้วกลับเป็น "เริ่มภารกิจ" แม้ DB บอกว่าจบแล้ว |
| Cache / Race condition | `useTrip.update()` สร้าง revision จาก state ใน closure ถ้ากดเร็วสองครั้งจะได้ revision ซ้ำ ครั้งที่สองถูก DB ตอบ 409 แต่ค้างอยู่ในเครื่อง ทำให้ local กับ DB ต่างกันจนกว่าจะมีการบันทึกครั้งถัดไป |
| เวลาที่เล่นจบ | เก็บเพียงวันที่ (`completed: YYYY-MM-DD`) ไม่มีเวลา |

## 2. สิ่งที่แก้ (แก้ที่ต้นเหตุ ไม่ใช่แค่ข้อความ)

| ไฟล์ | การเปลี่ยนแปลง |
|---|---|
| `src/features/final/episodes.ts` (ใหม่) | นิยามสถานะ `locked / available / in_progress / completed` และฟังก์ชัน `episodeStatuses(main, trip)` ที่รวมทั้งสองระบบ สถานะเป็นค่าที่ **คำนวณจากข้อมูลใน DB** ไม่เก็บซ้ำ |
| `src/components/home/Home.tsx` | การ์ด, `data-locked`, ปุ่มในหน้ารายละเอียด, ป้าย "ดูแล้ว/ดูต่อ/พร้อมรับชม/ยังไม่ปลดล็อก" และ Unlock reveal ใช้ `episodeStatuses`; ปุ่ม hero อ่าน `trip` จาก `useTrip` (ดึง DB ผ่าน `/api/final-flow` แล้ว reconcile กับ local) แทน localStorage อย่างเดียว เพิ่ม `data-status` ให้ทดสอบได้ ไม่เปลี่ยนโครงสร้าง JSX / CSS |
| `src/stores/useMovieStore.ts` | `playEpisode(id, unlockedElsewhere)` ยอมเปิดตอนที่ปลดล็อกจากภารกิจด้วย (เดิมจะไม่ทำอะไรเลยแม้การ์ดดูปลดล็อก) |
| `src/features/final/progress.ts` | เพิ่ม `completedAt` (ISO UTC) แบบ optional และตรวจว่าวันที่ตรงกับ `completed` |
| `src/features/final/FinalFlow.tsx` | ตอนส่ง POST10 บันทึก `completed` + `completedAt` **ครั้งเดียว** (`!trip.completed`) กันเขียนทับเวลาจบเดิม |
| `src/features/final/useTrip.ts` | ใช้ `latestTrip` ref เพื่อให้การกดซ้ำเร็ว ๆ ต่อ revision กันเป็นลำดับ ไม่ชนกัน |
| `tests/episode-progress.test.ts` (ใหม่), `tests/final.spec.ts` | Unit test ของ mapping และ E2E ที่เล่นภารกิจจนจบแล้วเช็กการ์ดทั้ง 6 ตอน ทั้งก่อนและหลังลบ localStorage |

ไม่มีการเปลี่ยน Database schema ในการแก้ครั้งนี้

## 3. สถานะของ Episode

| สถานะ | ความหมาย | แสดงบนการ์ด |
|---|---|---|
| `locked` | ยังไม่ผ่านตอนก่อนหน้าในทั้งสองระบบ | ยังไม่ปลดล็อก, ปุ่มรับชม disabled |
| `available` | ปลดล็อกแล้วแต่ยังไม่ได้เริ่ม | พร้อมรับชม |
| `in_progress` | ตอนที่กำลังเล่นอยู่ (หนังเดิม: `main.episode` ที่ยังไม่จบ; ภารกิจ: ตอนแรกที่ยังไม่ผ่าน milestone หลังเริ่ม P1) | ดูต่อ |
| `completed` | ผ่าน milestone ของตอนนั้นแล้วในระบบใดระบบหนึ่ง | ดูแล้ว |

กติกา: EP1 เปิดเสมอ, ตอนที่ `completed` เปิดเสมอ, ตอนถัดจากตอนที่ `completed` เป็นอย่างน้อย `available`

### Mapping ภารกิจ → ตอนบนหน้าหลัก (ผู้ใช้เลือก "เทียบจุดสำคัญของเรื่องทีละตอน" 17 ธ.ค. 2026)

ตอนจะนับว่าจบเมื่อ `trip.screen` อยู่ **ถัดจาก** หน้าจอ milestone (ตำแหน่งใน `screens` ของ `content.ts`) หรือมี `trip.completed`

| ตอน | Checkpoint ในหนังเดิม | Milestone ในภารกิจ | เหตุผล |
|---|---|---|---|
| EP1 คิดถึงบ้าน | `c1` | ผ่าน `C1` | ภารกิจไม่มีฉากคิดถึงบ้านแยก ตอนแรกจบพร้อมการเลือกมื้อเช้า |
| EP2 คำแรกที่เปิดใจ | `g1` มื้อเช้า | ผ่าน `C1` | `C1` คือการเลือกมื้อเช้า ตรงกับ `g1` |
| EP3 ลองแบบที่นี่ | `g2` ขอพรที่วัด | ผ่าน `E5` (ได้ตรา 愿) | ขอพรวัดลามะ |
| EP4 เปิดรับสิ่งใหม่ | `c2` ออกจากวัดไปไหนต่อ | ผ่าน `C2` | คำถามเดียวกัน |
| EP5 เริ่มอยากอยู่ต่อ | `c3` | ผ่าน `C3` | เลือกเส้นทางรอบสอง |
| EP6 ร้านเดิม ความรู้สึกใหม่ | `ending` | ผ่าน `P4` (เครดิต) | ฉากจบ |

หน้าจอก่อน `P1` (S3, PRE1–10, S5, S6) เป็นแบบทดสอบก่อนเรียน ไม่นับว่าเริ่มตอนใด

## 4. ลำดับเมื่อผู้เล่นเล่นจบ

1. POST10 → `update({ post, completed, completedAt })` revision + 1
2. `useTrip` เขียน localStorage แล้ว `PUT /api/final-flow` (keepalive) → `save_final_flow` upsert เฉพาะเมื่อ revision ใหม่กว่า
3. DB เก็บ snapshot ที่มี `completed`, `completedAt` และตำแหน่งหน้าจอ (`final_flow_progress.updated_at` = เวลาที่ DB รับ)
4. กลับหน้าหลัก (client navigation) → `useTrip` ดึง DB → `episodeStatuses` คำนวณใหม่ → การ์ดเปลี่ยนเป็น "ดูแล้ว" และ Unlock reveal ทำงาน โดยไม่ต้อง Refresh
5. ออกจากระบบ / ปิดเว็บ / เปลี่ยนเครื่อง: Home ดึง DB อีกครั้ง สถานะเหมือนเดิม (E2E ยืนยันหลังลบ localStorage)

## 5. Source of truth และการ sync

- **DB เป็นหลัก**: `final_flow_progress` (ภารกิจ) และ `gameplay_resume` (หนังเดิม) ฝั่งเครื่องเป็น cache เพื่อเล่นต่อได้ตอน offline
- **Conflict**: เลข `revision` ฝั่ง DB ชนะเมื่อมากกว่าหรือเท่ากับ local; ถ้า local ใหม่กว่า (เล่นตอน offline) จะส่งขึ้นเมื่อกลับมา online
- **กันบันทึก Completion ซ้ำ**: `completed`/`completedAt` เขียนครั้งเดียว; RPC ปฏิเสธ revision ที่ไม่ใหม่กว่า (409); หนังเดิมใช้ PK `(session_id, episode_id)` ใน `episode_progress`
- **แยกการเล่นซ้ำออกจากการปลดล็อก**: หนังเดิมใช้ `replay` (mode `episode_replay` / `checkpoint_replay`) ซึ่งไม่แตะ `main.unlocked`; ภารกิจยังไม่มีปุ่มเล่นซ้ำ (เมื่อเพิ่มต้องสร้าง playthrough ใหม่ ดู `DATABASE_MIGRATION_PLAN.md`)

## 6. การกู้คืนข้อมูลผู้เล่นเดิม

ไม่ต้องเขียนข้อมูลย้อนหลัง: สถานะตอนคำนวณจาก snapshot ที่มีอยู่แล้ว บัญชีที่เล่นจบไปแล้วจะเห็นทุกตอน "ดูแล้ว" ทันทีหลัง deploy

ข้อจำกัด: snapshot เดิมมีแค่ `completed` (วันที่) ไม่มี `completedAt` ระบบจะไม่สร้างเวลาขึ้นเอง ในรายงานวิจัยให้ถือว่าเวลาจบเป็น missing (`completion_time_source = 'date_only'`) และใช้ `final_flow_progress.updated_at` เป็นขอบบนเท่านั้น

## 7. ข้อจำกัดที่ยังเหลือ

- Snapshot ภารกิจเป็น "สถานะล่าสุด" ไม่ใช่ประวัติ ถ้าผู้เล่นแก้คำตอบ จะไม่เห็นลำดับเหตุการณ์ (แผนแก้: event log ใน `RESEARCH_DATA_ARCHITECTURE.md`)
- ถ้าสองเครื่องเล่นพร้อมกัน เครื่องที่ revision ต่ำกว่าจะได้ 409 และเห็นสถานะของตัวเองจนกว่าจะโหลดใหม่ (ไม่ทำให้ข้อมูลใน DB เสีย)
- ยังไม่มีตาราง completion แยกใน DB ข้อเสนอ `final_flow_milestones` อยู่ใน Migration Plan และรออนุมัติ

## Update 18 Dec (afternoon): `/watch` is the final flow only

- `/watch` always renders `FinalFlow`; the legacy `MoviePlayer` path is no longer reachable from the UI, so `main.unlocked` only matters for players with old local data. `episodeStatuses` still merges both.
- `src/features/final/episode-entry.ts` and the episode-complete overlays read `finalEpisodeMilestones` from `episodes.ts`. If the milestone mapping changes, update `episode-entry.ts` and `tests/episode-entry.test.ts` together with `tests/episode-progress.test.ts`.
- Replays (`/watch?ep=N`, or `?at=<checkpoint>` for a passed episode) run on a local copy of the trip and never PUT `/api/final-flow`. Consequence for research: replays do not change progress and record no telemetry. The first play is the only behaviour stored. If the study later needs replay behaviour, that needs the `replay_number` column in the proposed migration and approval first.
