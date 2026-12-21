# Event Tracking Map (Final flow)

สถานะ: **ข้อเสนอ** (event stream ฉบับเต็ม) · ระหว่างรออนุมัติ มีการเก็บแบบสรุปต่อหน้าจอใน `final_flow_progress.snapshot.telemetry` แล้ว (18 ธ.ค., `src/features/final/telemetry.ts`) ซึ่งครอบคลุม: ฟังเสียงจีน, ลำดับการเลือก, การเปลี่ยนคำตอบ, คำตอบแรก/สุดท้าย, เวลา active, ก่อน/หลัง feedback, action/ผลของเกมห่อเกี๊ยว, content/minigame version เมื่อ migration ผ่านจะแปลงข้อมูลนี้เป็น event ได้โดยไม่ต้องเดา (รออนุมัติ migration ตาม [DATABASE_MIGRATION_PLAN.md](DATABASE_MIGRATION_PLAN.md))
ปลายทาง: `research_private.gameplay_events` (event stream) และ `public.player_responses` (คำตอบที่มีโครงสร้าง)
หลัก: บันทึกเฉพาะ **Meaningful User Events** ไม่บันทึกตอน React render หรือทุกครั้งที่ state เปลี่ยน

## 1. ฟิลด์ร่วมของทุก event

| ฟิลด์ | ที่มา | หมายเหตุ |
|---|---|---|
| `event_id` (uuid) | client `crypto.randomUUID()` | กันซ้ำด้วย PK `(participant_id, event_id)` |
| `kind` | ตาราง §3 | ต้องอยู่ใน `event_schemas` |
| `schema_version` | ค่าคงที่ในโค้ดต่อ kind | เพิ่มเมื่อ payload เปลี่ยน ไม่แก้ของเดิม |
| `target_id` | screen id ของภารกิจ เช่น `L01`, `C2`, `WANG_CONT` | |
| `session_id` | playthrough (`play_sessions.id`) | |
| `visit_id`, `client_seq` | visit ปัจจุบัน + ลำดับ 0,1,2… | ใช้ตรวจ event หาย |
| `occurred_at` | client UTC ISO | `received_at` เติมโดย DB |
| `source` | `player` (ผู้เล่นทำ) / `system` (ระบบคำนวณ เช่น milestone, heartbeat) | |
| `phase` | `pack` (S3–S6, PRE) / `journey` (P1–R5) / `guide` (POST) / `review` (RESULT–X2) | |
| `event_data` | jsonb ตาม `event_schemas.allowed_keys` | ≤ 4 KB, ห้ามข้อความอิสระ |

## 2. Lifecycle

| Event | เมื่อไร (trigger ในโค้ด) | event_data | ตาราง |
|---|---|---|---|
| `playthrough_start` (system) | `useTrip` สร้าง playthrough ใหม่ (revision 0 → 1 หรือกดเล่นใหม่) | `replay_number`, `content_version` | `play_sessions` insert + event |
| `visit` | mount `FinalFlow` ครั้งแรกใน document / กลับมาหลัง hidden > 30 นาที | `entry_screen`, `resumed`, `viewport` (`mobile`/`desktop`), `orientation` | `visits` insert + event |
| `heartbeat` (system) | ทุก 60 วินาทีเฉพาะตอน tab visible และมี input ภายใน 60 วินาที | `active_ms_delta` | `visits.active_ms` += delta |
| `screen_enter` | `trip.screen` เปลี่ยน (key ของ `<Step>`) | `from_screen` | event |
| `screen_exit` | ก่อน screen ถัดไป / `pagehide` | `dwell_ms`, `active_ms` | event |
| `milestone` (system) | ตำแหน่งผ่าน milestone ของตอน (ดู PROGRESS_SYSTEM §3) | `episode_id` | `final_flow_milestones` insert (unique) + event |
| `playthrough_complete` (system) | POST10 ส่ง (`completedAt`) | `completed_at` | `play_sessions.status='completed'` |
| visit end | `pagehide` / กลับหน้าหลัก / idle 30 นาที | `end_reason`, `exit_screen` | `visits` update (ส่งด้วย `sendBeacon`) |

## 3. Interaction ต่อหน้าจอ

| Screen | Event | event_data / player_responses | ใช้ตอบคำถามวิจัย |
|---|---|---|---|
| PRE1–PRE10 | `player_responses` (interaction_type `single_choice`, phase `pack`) | `selected_option_id` = `opt{index}`, `presented_options` = ลำดับที่แสดง, `response_time_ms`, `answer_change` ถ้าเปลี่ยนก่อนกด | ความรู้ก่อนเรียน |
| S5 | `choice_select` | `value_id` = title index, `offered` = รายการที่เสนอ | ไม่ใช่ตัวแปรหลัก |
| C1, C2, C3 | `choice_select` + `player_responses` (`single_choice`) | `selected_option_id` (`P1A`/`P1B`, `WANG_PRE`/…), `presented_options`, `response_time_ms` | เส้นทาง, เวลาตัดสินใจ, เปรียบเทียบกลุ่ม |
| D1 | `choice_select` | `value_id` = จำนวน 1–3 | practice ไม่มีถูกผิด |
| L01–L05 | `mission_submit` + `player_responses` (`sentence_arrangement`) | `submitted_order` (token index), `is_correct`, `attempt_number`, `hint_used`, `response_time_ms` | ภารกิจไหนผิดบ่อย, retry |
| L01–L05 / F / V | `hint_open` | `before_first_attempt` (bool) | การใช้คำใบ้ |
| V01, V02 | `mission_submit` + `player_responses` (`single_choice`) | เหมือน L | ค่านิยม/มารยาท |
| E1 | `choice_select` (kind `wish` เดิม) | `value_id` = หมวด 0–5 | หมวดความหวัง |
| E2 | `wish_visibility` | `private` (bool), `used_suggestion` (bool) **ไม่ส่งข้อความ** | ความเป็นส่วนตัว |
| E3 | `activity_complete` | `hold_ms` | – |
| *_K, K5, K_SOC, K_LANG, G1 | `knowledge_audio` | `fact_index` | การมีส่วนร่วมกับเนื้อหาความรู้ |
| *_TICKET | `ticket_collect` | `place` | เส้นทาง |
| F01, F02, F03 | `mission_submit` + `player_responses` (`multiple_choice` / `single_choice`) | `selected_option_ids`, `is_correct`, `attempt_number` | ภารกิจทำเกี๊ยว |
| G2_FREE | `player_responses` (`multiple_choice`, `is_correct = NULL`) | `selected_option_ids` | **ไม่มีถูกผิด** ห้ามคิดคะแนน |
| WRAP1–5 | `screen_enter` เท่านั้น (ย้อนกลับเห็นจาก `from_screen`) | – | ทำซ้ำขั้นตอน |
| G4 | `choice_select` | `value_id` = `keep` / `rewrap` | – |
| POST1–POST10 | `player_responses` (phase `guide`) | เหมือน PRE + `presented_options` ตาม `post` | ความรู้หลังเรียน |
| REVIEW1–10 | `screen_enter` | – | การทบทวน |
| X2 | `card_download` | – | – |

## 4. Video (Film) Engagement

Film ปัจจุบันเป็นภาพนิ่ง 4 วินาที เก็บเฉพาะ event ที่ผู้เล่นทำ ไม่เก็บทุกวินาที

| Event | Trigger | event_data |
|---|---|---|
| `video_start` | Film mount และเริ่มเล่น | `media_ms` |
| `pause` / `video_resume` | ปุ่มเล่น/หยุด | `position_ms` |
| `seek_forward` / `seek_backward` | `input[type=range]` change (debounce 300 ms, ส่งเมื่อปล่อย) | `from_ms`, `to_ms` |
| `watched_span` (kind เดิม) | ทุกครั้งที่หยุด/seek/จบ: ช่วงที่เล่นต่อเนื่อง | `from_ms`, `to_ms`, `duration_ms`, `media_duration_ms` |
| `video_complete` | ถึงเวลาสิ้นสุดแล้ว advance | `watched_ms` |
| `replay` | กลับมาที่ screen หนังเดิมใน playthrough เดียวกัน | `count` |
| `subtitle_toggle` / `sound_toggle` | ปุ่ม CC / เสียง | `on` |

## 5. สิ่งที่ตั้งใจ **ไม่** เก็บ

ข้อความพร (E2), ตำแหน่งเมาส์, การ render, การ hover, เวลาวิดีโอทุกวินาที, IP / user agent แบบเต็ม (เก็บแค่ `mobile`/`desktop`), ข้อมูลใด ๆ ก่อนยินยอม (ยกเว้น progress ปกติที่ไม่ใช่งานวิจัย)

## 6. เพิ่ม Mini-game ใหม่

1. เพิ่มแถวใน `research_private.event_schemas` (kind เดิม เช่น `mission_submit` + `schema_version` ใหม่ หรือ kind ใหม่)
2. ถ้าต้องการคำตอบมีโครงสร้าง ใช้ `player_responses` กับ `interaction_type` ที่มี (`single_choice`, `multiple_choice`, `sentence_arrangement`, `matching`, `ordering`) หรือเพิ่ม contract ใน `src/lib/movie-data/contracts.ts`
3. ไม่ต้องสร้างตารางใหม่
