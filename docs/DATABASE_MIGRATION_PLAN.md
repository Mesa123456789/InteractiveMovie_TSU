# Database Migration Plan — Final flow research data

สถานะ: **รออนุมัติ** · ยังไม่ Apply บน Supabase `ejopgqkbppmckhtbcghb`
ไฟล์ร่าง: [`supabase/proposed/20261218090000_final_flow_research.sql`](../supabase/proposed/20261218090000_final_flow_research.sql) (อยู่นอก `supabase/migrations` เพื่อไม่ให้ถูก push โดยไม่ตั้งใจ)

## 1. สถานะปัจจุบัน

| | |
|---|---|
| Migration history บน Supabase | `research_foundation`, `research_services`, `research_collection`, `research_exports`, `final_flow` (5 รายการ, 17 ธ.ค. 2026) |
| ตารางฐาน `profiles`, `play_sessions`, `player_responses`, `episode_progress`, RPC `record_movie_event` | มีอยู่จริงแต่ **ไม่อยู่ใน migration history** (น่าจะรันผ่าน SQL Editor) ห้ามรัน `20261129090100/090200` ซ้ำผ่าน CLI โดยไม่ repair history ก่อน |
| ข้อมูลจริง | `auth.users` 1, `profiles` 1, `final_flow_progress` 1 (เล่นจบ), ตารางอื่น 0 แถว, `research_private.*` 0 แถว (ยังไม่เปิดเก็บข้อมูลวิจัย) |

## 2. ข้อมูลเดิมที่ต้องรักษา

- `auth.users`, `profiles` (รวม PII เดิม ห้ามคัดลอกเข้า research)
- `final_flow_progress` ทุกแถว (ใช้คำนวณสถานะตอน; ไม่แก้ไข)
- `gameplay_resume`, `play_sessions`, `player_responses`, `episode_progress` (ว่างตอนนี้ แต่โครงสร้างต้องคงเดิมเพราะหนังเดิมยังใช้)
- `research_private.*` ทั้งหมด รวม export views และ RPC เดิม

**ห้าม** Drop table, Reset database, Truncate หรือ Delete ข้อมูลผู้เล่น

## 3. Migration ที่เสนอ (เพิ่มอย่างเดียว)

| # | เปลี่ยนอะไร | ผลกับข้อมูลเดิม | ความเสี่ยง |
|---|---|---|---|
| 1 | `play_sessions.mode` เพิ่มค่า `final_flow`; เพิ่ม `replay_number`, `exit_screen` + unique `(user_id, replay_number)` เฉพาะ final_flow | ไม่มี (คอลัมน์ใหม่ NULL) | ต่ำ |
| 2 | ตารางใหม่ `public.final_flow_milestones` + RLS อ่านของตัวเอง | – | ต่ำ |
| 3 | ตารางใหม่ `research_private.visits` | – | ต่ำ |
| 4 | `player_responses` เพิ่ม `visit_id`, `presented_options`, `hint_used`, `shown_at` | NULL สำหรับแถวเดิม | ต่ำ |
| 5 | `gameplay_events` เพิ่ม `schema_version`, `visit_id`, `client_seq`, `received_at`, `source`; ขยายรายการ `kind` | default ค่าให้แถวเดิม (0 แถวตอนนี้) | ต่ำ |
| 6 | ตารางใหม่ `research_private.event_schemas` | – | ต่ำ |
| 7 | `participants.is_test` + ตาราง `research_private.test_accounts` | default false | ต่ำ |
| 8 | `items.item_id` รองรับ `Q01–Q10` | ไม่กระทบ | ต่ำ |
| 9 | ตารางใหม่ `research_private.final_episode_map` | – | ต่ำ |

Check constraint ที่ต้องขยายรายการค่า ใช้วิธี drop + add `NOT VALID` + `VALIDATE` ภายใน transaction เดียว ข้อมูลทุกแถวยังอยู่ (ชื่อ constraint ตรวจกับ DB จริงแล้ว: `play_sessions_mode_check`, `gameplay_events_kind_check`, `items_item_id_check`)

### Migration ที่ 2 (ร่างหลังอนุมัติข้อ 3)

- RPC `record_final_flow_events(p_events jsonb)` (security definer, ตรวจ `auth.uid()`, consent ผ่าน `research_private.eligible`, validate กับ `event_schemas`, `on conflict do nothing`)
- RPC `start_final_playthrough()` และขยาย `save_final_flow` ให้ insert `final_flow_milestones` เมื่อ screen ผ่าน milestone (ทำงานได้แม้ไม่ยินยอมวิจัย เพราะเป็น progress ไม่ใช่ข้อมูลวิจัย)
- Views `export_final_*` ตาม Data Dictionary §5 (กรอง `is_test = false` และ consent ล่าสุด = accepted)
- Seed `event_schemas` และ `final_episode_map` (ค่าเดียวกับ `src/features/final/episodes.ts`)

## 4. Backfill (ทำหรือไม่ทำ)

| ข้อมูล | ทำ? | วิธี |
|---|---|---|
| Milestones จาก `final_flow_progress` ที่มีอยู่ | ทำได้ (มีหลักฐาน) | สร้าง playthrough `replay_number = 1` ต่อแถว snapshot และ milestones ของตอนที่ผ่านแล้ว `source = 'snapshot_backfill'`, `completed_at = final_flow_progress.updated_at` (ขอบบน ไม่ใช่เวลาจริง) |
| เวลาเล่นจบที่แม่นยำของ snapshot เก่า | **ไม่ทำ** | มีแค่วันที่ ไม่สร้างเวลาเอง |
| Response time / ลำดับ event ย้อนหลัง | **ไม่ทำ** | ไม่มีหลักฐาน |
| ข้อมูลวิจัยของผู้เล่นที่ยังไม่ยินยอม | **ไม่ทำ** | ต้องยินยอมก่อนเท่านั้น |

## 5. ขั้นตอนการ Apply (หลังได้รับอนุมัติ)

1. รัน [`supabase/research_preflight.sql`](../supabase/research_preflight.sql) (read-only) ยืนยันโครงสร้างตรงกับที่คาด
2. ทดสอบบนฐานทดลอง: รัน migrations ทั้งหมด → `supabase/tests/research_schema.sql` → migration ใหม่ → `research_schema.sql` อีกรอบ (ทำแล้วบน PGlite 17 ธ.ค. ผ่านทั้งหมด ดู TEST_REPORT)
3. (แนะนำ) สร้าง Supabase branch หรือ backup / PITR ก่อน
4. ย้ายไฟล์ไป `supabase/migrations/` แล้ว Apply ผ่าน MCP `apply_migration` หรือ CLI
5. `generate_typescript_types` แล้วอัปเดต `src/lib/database.types.ts`
6. `get_advisors` (security + performance) ตรวจ RLS
7. Deploy โค้ด client (outbox + events) หลังจาก DB พร้อม (โค้ดใหม่ต้องทนต่อ DB เก่าได้: ถ้า RPC ไม่พบให้เก็บไว้ใน outbox)

## 6. Rollback

ทุกอย่างเป็นการเพิ่ม: rollback ด้วยการหยุดเรียก RPC ใหม่ใน client ก่อน ไม่ต้อง drop อะไร ถ้าจำเป็นต้องย้อนโครงสร้างจริง ต้องขออนุมัติแยก เพราะการ drop คอลัมน์/ตารางที่มีข้อมูลขัดกับข้อกำหนด

## 7. สิ่งที่ต้องได้รับอนุมัติ

1. Apply migration ที่ 1 (ไฟล์ร่างด้านบน)
2. ชุดคำถาม Pre/Post ที่จะลงทะเบียน (10 ข้อของภารกิจ หรือ 14 ข้อเดิม) และข้อความยินยอม/นโยบายผู้เยาว์
3. Backfill milestones จาก snapshot (ข้อ 4 แถวแรก)
4. Retention policy และรายชื่อผู้ได้สิทธิ์ export (ดู RESEARCH_DATA_ARCHITECTURE §7)
