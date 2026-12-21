# Research Data Architecture

สถานะ: **ข้อเสนอ (Proposal)** · ยังไม่ได้ Apply migration ใด ๆ ในเอกสารนี้ · 17 ธ.ค. 2026
เอกสารที่เกี่ยวข้อง: [RESEARCH_DATA_DICTIONARY.md](RESEARCH_DATA_DICTIONARY.md), [EVENT_TRACKING_MAP.md](EVENT_TRACKING_MAP.md), [DATABASE_MIGRATION_PLAN.md](DATABASE_MIGRATION_PLAN.md), [research-database-audit.md](research-database-audit.md) (ระบบวิจัยเดิมของหนัง)

---

## 1. Project Audit (ตรวจจากโค้ดและฐานข้อมูลจริง)

### 1.1 Story / Content ที่มีอยู่จริง

โปรเจกต์มี **สองเส้นทางเนื้อหา** ที่ทำงานคู่กัน

| เส้นทาง | โค้ด | โครงสร้าง | สื่อ |
|---|---|---|---|
| **Final flow (ภารกิจ)** ฉบับที่ใช้ตาม Figma 762:2234 | `src/features/final/{content.ts,FinalFlow.tsx,progress.ts}` | 102 หน้าจอเรียงเส้นเดียว (`screens`) มีทางแยก C1 (มื้อเช้า), C2 (หวังฝูจิง/Summer Palace), C3 (หนานหลัว/ชิงหัว), E1→E2/E3 (พร), WRAP5→G4/G5 (สูตรทดลอง), F03 ผิด → WRAP4 | `Film.tsx` ใช้ **ภาพนิ่ง 4 วินาที/ฉาก** + เสียงอ่านภาษาจีนของเครื่อง ยังไม่มีวิดีโอจริง |
| **Legacy movie** | `src/data/{episodes,scenes,shots,choices}.ts`, `engine/narrative-engine.ts`, `components/player/*` | 6 ตอน, 13 sequence, shots ต่อ sequence, checkpoint c1–c3 (ตัวเลือก) g1–g3 (มินิเกม), ending | วิดีโอ/ภาพนิ่งตาม `shots.ts` + ซับไตเติล |

### 1.2 Interaction ที่มีจริงในภารกิจ (Final flow)

| ID | ประเภท | ผู้เล่นทำอะไร | มีคำตอบถูก? | ปัจจุบันเก็บอะไร (ใน snapshot) |
|---|---|---|---|---|
| PRE1–PRE10 | แบบทดสอบก่อน (4 ตัวเลือก) | เลือก 1 ตัวเลือก | ใช่ (`questions[i].correct`) | `pre[i]` = index ตัวเลือก (ลำดับต้นฉบับ) |
| S5 | เลือกฉายา | เลือกจากฉายาที่คะแนน pre สูงสุดเท่ากัน | ไม่ | `title` |
| C1 | ทางแยกเรื่อง | มื้อเช้าแบบคนปักกิ่ง / อีกชุด | ไม่ | `breakfast` = P1A/P1B |
| D1 | ฝึกพูด (practice) | เลือกจำนวนปาท่องโก๋ 1–3 | ไม่ | `quantity` |
| L01–L05 | ภารกิจภาษา (เรียงคำ) | แตะคำ 2–3 ชิ้นเรียงเป็นประโยค | ใช่ (`language[i]`) | `results[Lxx]` = `firstAttempt`, `attempts`, `hintUsed`, `passed` |
| V01, V02 | ภารกิจค่านิยม (2 ตัวเลือก) | เลือกวิธีปฏิบัติที่วัด | ใช่ (ตัวเลือก 0) | `results[Vxx]` |
| E1 | เลือกหมวดพร | 6 หมวด | ไม่ | `wish` (0–5) |
| E2 | เขียนพร / เก็บเป็นส่วนตัว | พิมพ์ข้อความ ≤140 ตัว | ไม่ | **ไม่เก็บข้อความ** (ตั้งใจ) เก็บแค่หมวด |
| E3 | แตะค้างหมุนกงล้อ | กดค้าง | ไม่ | ไม่เก็บ |
| C2, C3 | ทางแยกสถานที่ | เลือก 1 ใน 2 | ไม่ | อนุมานจาก `tickets` |
| *_K, K5, K_SOC, K_LANG, G1 | การ์ดความรู้ | อ่าน / แตะฟังเสียง | ไม่ | ไม่เก็บ |
| *_TICKET | รับตั๋ว | กดเก็บ | ไม่ | `tickets[]` |
| F01, F02 | เลือกวัตถุดิบตามสูตร | เลือกหลายชิ้น | ใช่ (สูตร) | `results[Fxx]` |
| G2_FREE | สร้างไส้อิสระ | เลือกหลายชิ้น | **ไม่** (ช่วงทดลองอิสระ) | `filling[]` |
| WRAP1–5 | ฝึกห่อ | ถัดไป/ย้อน | ไม่ | ไม่เก็บ |
| F03 | ตรวจขอบเกี๊ยว | เลือก 1 | ใช่ | `results.F03` (ผิด → กลับ WRAP4) |
| G4 | ผลสูตรทดลอง | เก็บไว้ / ห่อใหม่ | ไม่ | ไม่เก็บ (อนุมานได้บางส่วน) |
| POST1–POST10 | แบบทดสอบหลัง (ข้อเดียวกัน สลับลำดับตัวเลือกตาม `post`) | เลือก 1 | ใช่ | `post[i]` |
| REVIEW1–10, X2 | ดูเฉลย / บัตร / ดาวน์โหลดภาพ | ดู | ไม่ | ไม่เก็บ |
| P1–P4, *_PRE, *_CONT | ฉากหนัง (Film) | เล่น/หยุด/เลื่อน/ซับ/เสียง | ไม่ | ไม่เก็บ |
| คำใบ้ | ปุ่ม "คำใบ้" ในภารกิจ | เปิดคำใบ้ | – | `hintUsed` (boolean ไม่มีจำนวน/เวลา) |

### 1.3 Supabase schema ปัจจุบัน (live)

| กลุ่ม | ตาราง / ฟังก์ชัน | แถว (17 ธ.ค.) | หมายเหตุ |
|---|---|---|---|
| Profile | `public.profiles` | 1 | มี PII: `display_name`, `gender`, `age`, `china_experience` (v1), `avatar_id` |
| Legacy gameplay | `public.play_sessions`, `public.player_responses`, `public.episode_progress`, RPC `record_movie_event` | 0 / 0 / 0 | ใช้ได้กับหนังเดิมเท่านั้น |
| Resume | `public.gameplay_resume` (หนังเดิม), `public.final_flow_progress` (ภารกิจ) | 0 / 1 | snapshot ล่าสุดต่อผู้ใช้ ไม่ใช่ประวัติ |
| Research (private schema) | `research_private.{instruments, participants, guardian_approvals, consent_decisions, demographics, items, assessments, gameplay_events}` + views `export_*` + RPC `set_research_consent`, `begin/answer/submit_research_assessment`, `record_research_events`, `record_research_journey_response`, `research_state` | ทั้งหมด 0 | ออกแบบไว้สำหรับหนังเดิม (`gameplay_events.session_id → play_sessions`, item id `K1–4/C1–3/P1–3/A1–4`) ยังไม่มี instrument ที่อนุมัติ จึงยังไม่เก็บข้อมูลวิจัยใด |

ข้อสังเกตด้านความปลอดภัย (Supabase advisor): ตาราง `research_private` เปิด RLS แต่ไม่มี policy (= ปฏิเสธทุก role ยกเว้น owner/service) ซึ่งตั้งใจ; RPC security definer 7 ตัวเรียกได้โดย `authenticated` ซึ่งเป็นการออกแบบ (ตรวจ `auth.uid()` + consent ภายใน); Leaked password protection ปิดอยู่ (แนะนำเปิด)

### 1.4 ช่องว่างหลัก (Gap)

1. **ภารกิจที่ใช้จริงไม่มีข้อมูลวิจัยเลย** มีแค่ snapshot สถานะล่าสุด: ไม่มีเวลาต่อคำตอบ, response time, ลำดับเหตุการณ์, session, การเล่นซ้ำ
2. `hintUsed` เป็น boolean รวม ไม่รู้จำนวนครั้ง/ก่อนหรือหลังผิด; `attempts` มีแต่คำตอบแรกเท่านั้น คำตอบครั้งที่ 2+ หาย
3. ไม่รู้ว่า **ตัวเลือกถูกแสดงในลำดับใด** (โพสต์เทสต์สลับลำดับด้วย `post` แต่ไม่ได้บันทึก)
4. ไม่มีหน่วย **Playthrough / Session** สำหรับภารกิจ เล่นซ้ำไม่ได้โดยไม่เขียนทับ
5. ระบบวิจัยเดิมผูกกับหนังเดิมและชุดข้อสอบ 14 ข้อ ขณะที่ภารกิจใช้ข้อสอบ 10 ข้อของตัวเอง (`content.ts`) ซึ่งยังไม่ได้ลงทะเบียนเป็น instrument
6. ไม่มีการแยกบัญชีทดสอบของ Developer ออกจากผู้เข้าร่วมจริง

---

## 2. หลักการออกแบบ

1. **ต่อยอด ไม่สร้างซ้ำ**: ใช้ `research_private.participants / consent_decisions / demographics / instruments / assessments`, `public.play_sessions`, `public.player_responses`, `research_private.gameplay_events` ที่มีอยู่ เพิ่มคอลัมน์/ค่า enum เท่าที่จำเป็น
2. **Hybrid**: ข้อมูลที่ query บ่อย (ใคร เมื่อไร อะไร ถูก/ผิด เวลาตอบ) เป็นคอลัมน์ relational; รายละเอียดเฉพาะเกมอยู่ใน `jsonb` ที่มี `event_type + schema_version` และ validate ด้วยฟังก์ชันในฐานข้อมูล
3. **Meaningful events เท่านั้น**: ส่ง event ตอนผู้เล่นทำสิ่งที่มีความหมาย (เลือก, ส่ง, เปิดคำใบ้, เข้า/ออกหน้าจอ, play/pause/seek) ไม่ส่งตอน render หรือ state เปลี่ยน
4. **แยก PII**: ชื่อ อีเมล อยู่ใน `auth.users` / `profiles` เท่านั้น ข้อมูลวิจัยอ้าง `participant_id` (UUID สุ่ม) ผู้วิจัยเห็นแค่ export views
5. **ข้อมูลผู้เล่นทำ vs ระบบคำนวณ**: ตารางดิบเก็บสิ่งที่เกิดขึ้น; คะแนน, สรุปเวลา, path อยู่ใน view (`derived`) เท่านั้น
6. **ไม่เติม 0 แทนข้อมูลหาย**: ใช้ `NULL` + คอลัมน์สถานะ (`data_status`, `completion_time_source`)

---

## 3. สถาปัตยกรรมที่เสนอ

### 3.1 ชั้นข้อมูล

| ชั้น | ตาราง | สถานะ |
|---|---|---|
| Identity (PII) | `auth.users`, `public.profiles` | มีอยู่ ไม่เปลี่ยน |
| Participant | `research_private.participants` (+ `is_test`), `consent_decisions`, `demographics`, `guardian_approvals` | มีอยู่ + เพิ่มคอลัมน์ |
| Instrument | `research_private.instruments`, `items` (+ รองรับ item id `Q01–Q10` ของภารกิจ) | มีอยู่ + ปรับ check |
| Playthrough | `public.play_sessions` (+ mode `final_flow`, `replay_number`, `exit_screen`) | มีอยู่ + เพิ่มคอลัมน์ |
| Session (การเข้าใช้แต่ละครั้ง) | `research_private.visits` | **ใหม่** |
| Progress | `public.final_flow_progress` (snapshot), `public.final_flow_milestones` | snapshot มีอยู่, milestones **ใหม่** |
| Structured responses | `public.player_responses` (+ `presented_options`, `presented_order`, `response_time_ms` ใช้จริง, `hint_used`, `visit_id`) ใช้สำหรับทั้งตัวเลือกในเรื่อง ภารกิจ มินิเกม และ pre/post | มีอยู่ + เพิ่มคอลัมน์ |
| Event stream | `research_private.gameplay_events` (+ `schema_version`, `visit_id`, `client_seq`, `received_at`, `source`, kind ใหม่) | มีอยู่ + เพิ่มคอลัมน์ |
| Event schema registry | `research_private.event_schemas` | **ใหม่** |
| Export | views `research_private.export_final_*` | **ใหม่** |

ไม่ต้องสร้าง `choice_responses` / `minigame_attempts` เป็นตารางแยก เพราะ `player_responses` มี `interaction_type`, `attempt_number`, `is_correct`, `response_data`, `result_data` ครบแล้ว จึงทำเป็น **view** ชื่อเดียวกันใน export แทน

### 3.2 ER Diagram (ที่เสนอ)

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : "PII (ชื่อ อายุ)"
    AUTH_USERS ||--o| PARTICIPANTS : "mapping ลับ"
    AUTH_USERS ||--o{ CONSENT_DECISIONS : decides
    INSTRUMENTS ||--o{ PARTICIPANTS : version
    INSTRUMENTS ||--o{ ITEMS : defines
    PARTICIPANTS ||--|| DEMOGRAPHICS : has
    PARTICIPANTS ||--o{ ASSESSMENTS : "pre / post"
    AUTH_USERS ||--o{ PLAY_SESSIONS : "playthrough"
    AUTH_USERS ||--o| FINAL_FLOW_PROGRESS : "resume snapshot"
    PLAY_SESSIONS ||--o{ VISITS : "session"
    PLAY_SESSIONS ||--o{ FINAL_FLOW_MILESTONES : "episode completed"
    PLAY_SESSIONS ||--o{ PLAYER_RESPONSES : "choices / missions / mini-games"
    ASSESSMENTS o|--o{ PLAYER_RESPONSES : "pre/post answers"
    PARTICIPANTS o|--o{ PLAYER_RESPONSES : attributes
    VISITS o|--o{ PLAYER_RESPONSES : during
    PARTICIPANTS ||--o{ GAMEPLAY_EVENTS : produces
    PLAY_SESSIONS ||--o{ GAMEPLAY_EVENTS : contextualizes
    VISITS o|--o{ GAMEPLAY_EVENTS : during
    EVENT_SCHEMAS ||--o{ GAMEPLAY_EVENTS : validates
```

### 3.3 Playthrough / Session / Replay

- **Playthrough** = แถว `play_sessions` (mode `final_flow`) สร้างเมื่อเริ่ม S3 ครั้งแรก หรือเมื่อผู้เล่นกด "เล่นใหม่" (ฟีเจอร์ในอนาคต) `replay_number` = 1, 2, … ต่อผู้ใช้ ไม่เขียนทับครั้งก่อน
- **Visit (Session)** = ทุกครั้งที่เปิด `/watch?flow=final` (หรือกลับมาจาก tab ที่ hidden > 30 นาที) `resumed = true` ถ้า playthrough เดิมยังไม่จบ
- **Active duration**: client นับเวลาเฉพาะช่วงที่ tab visible และมี interaction ภายใน 60 วินาทีล่าสุด (idle cutoff) ส่งเป็น `heartbeat` ทุก 60 วินาทีเฉพาะตอน active และตอน `pagehide` ไม่ใช้ `ended_at - started_at` แทน active time
- **Unlock แยกจาก Replay**: สถานะตอนบนหน้าหลักยึด playthrough ที่ดีที่สุด (มี milestone) ไม่ถูก reset เมื่อเล่นซ้ำ

### 3.4 Event pipeline (ความน่าเชื่อถือ)

1. Client สร้าง `event_id = crypto.randomUUID()` + `client_seq` (เพิ่มทีละ 1 ต่อ visit) + `occurred_at` (UTC ISO)
2. เข้า outbox ใน `localStorage` (มีโค้ดต้นแบบแล้ว: `src/lib/movie-data/outbox.ts`) แล้วส่งเป็น batch ไป `/api/research` ทุก 5 วินาที, เมื่อ batch ถึง 20, และ `navigator.sendBeacon` ตอน `pagehide`
3. Server ตรวจ session ผู้ใช้ + consent → เรียก RPC (service key ฝั่ง server เท่านั้น)
4. DB: PK `(participant_id, event_id)` กันซ้ำ (`on conflict do nothing`), validate payload ด้วย `event_schemas`, เติม `received_at = now()`
5. Retry: exponential backoff 1 → 30 วินาที; 4xx ถาวรถูก mark `rejected` ไม่วนส่ง; ข้อมูลหลัง consent ถอนถูกทิ้งที่ server
6. ช่องว่าง `client_seq` ที่ขาดถูกรายงานใน `export_final_sessions.missing_event_count` (บอกว่าข้อมูลไม่สมบูรณ์ แทนการเดา)

---

## 4. Research Analysis Readiness

| คำถามวิจัย | แหล่งข้อมูล / view |
|---|---|
| ผู้เล่นแต่ละกลุ่มเลือกตัวเลือกต่างกันหรือไม่ | `export_final_choices` join `export_final_participants` (age_group, gender, china_visits) |
| เคยไปจีน vs ไม่เคย | `demographics.china_visits` (0 / 1 / 2_3 / 4_plus) |
| เวลาตัดสินใจในแต่ละสถานการณ์ | `player_responses.response_time_ms` (เวลาจาก `screen_enter` ถึงการส่งคำตอบ ไม่นับช่วง tab hidden) |
| Mini-game ไหนตอบผิด/เล่นซ้ำสูง | `export_final_mission_attempts` (attempt_number, is_correct, hint_used) |
| หยุดเล่นที่ Episode / Scene ไหน | `export_final_sessions.exit_screen` + `play_sessions.exit_screen` ของ playthrough ที่ไม่จบ; map screen → episode ด้วย `final_episode_map` |
| รูปแบบการเลือกเส้นทาง | `export_final_playthroughs.route` (เช่น `P1A>WANG>NANLUO`) |
| อัตราการเล่นจบ | `export_final_playthroughs.completion_status` |
| ย้อนดูฉากไหนบ่อย | `export_final_video` (seek_backward, replay ต่อ screen) |
| ครั้งแรก vs เล่นซ้ำ | `replay_number` ใน playthrough summary |
| ความรู้ก่อน-หลัง | `export_final_prepost` (pre_score, post_score, gain) **ต้องอนุมัติ instrument ก่อน** |

### Pre-test / Post-test

ภารกิจมีชุดคำถาม 10 ข้อ (`content.ts` `questions`) ที่ใช้ทั้ง PRE และ POST อยู่แล้วตาม Figma ข้อเสนอคือ **ลงทะเบียนชุดนี้เป็น instrument ใหม่** (item id `Q01–Q10`) เพื่อให้ผลก่อน/หลังเข้า export ได้ ทั้งนี้ไม่สร้างคำถามหรือแบบวัดทัศนคติใหม่ ผู้รับผิดชอบงานวิจัยต้องยืนยันว่า (ก) ใช้ชุด 10 ข้อนี้หรือชุด 14 ข้อ (K/C/P/A) ที่ระบบเดิมรองรับ และ (ข) ต้องการแบบวัดทัศนคติเพิ่มหรือไม่

---

## 5. ตัวอย่าง Research Dataset (ข้อมูลสมมติ ไม่ใช่ข้อมูลจริง)

`export_final_playthroughs.csv`

| participant_id | playthrough_id | replay_number | content_version | started_at | completed_at | completion_status | active_minutes | route | missions_passed_first_try | pre_score | post_score |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 7f3c…a1 | 2b91…0e | 1 | final-2026.12 | 2026-12-20T02:11:04Z | 2026-12-20T03:02:41Z | completed | 38.5 | P1A>WANG>NANLUO | 7 | 4 | 9 |
| 7f3c…a1 | 9c02…77 | 2 | final-2026.12 | 2026-12-22T09:00:12Z | | abandoned | 6.1 | P1B>SUMMER | 2 | | |
| c4d8…19 | 51aa…3f | 1 | final-2026.12 | 2026-12-20T05:40:00Z | | in_progress | 12.0 | P1A | 1 | 6 | |

`export_final_mission_attempts.csv`

| participant_id | playthrough_id | interaction_id | attempt_number | presented_order | selected | is_correct | response_time_ms | hint_used | answered_at |
|---|---|---|---|---|---|---|---|---|---|
| 7f3c…a1 | 2b91…0e | L01 | 1 | [0,1,2,3,4] | [0,1] | false | 8420 | false | 2026-12-20T02:19:51Z |
| 7f3c…a1 | 2b91…0e | L01 | 2 | [0,1,2,3,4] | [1,3] | true | 5110 | true | 2026-12-20T02:20:09Z |

## 6. ตัวอย่าง SQL สำหรับวิเคราะห์ (หลัง migration)

```sql
-- อัตราตอบผิดครั้งแรก และจำนวนครั้งเฉลี่ยต่อภารกิจ
select interaction_id,
       avg((attempt_number = 1 and not is_correct)::int) as first_try_error_rate,
       avg(max_attempt) as mean_attempts
from (select participant_id, playthrough_id, interaction_id, attempt_number, is_correct,
             max(attempt_number) over (partition by playthrough_id, interaction_id) as max_attempt
      from research_private.export_final_mission_attempts) a
group by interaction_id order by first_try_error_rate desc;

-- เคยไปจีน vs ไม่เคย: การเลือกที่ C2
select p.china_visits, c.selected_option_id, count(*)
from research_private.export_final_choices c
join research_private.export_final_participants p using (participant_id)
where c.interaction_id = 'C2' and c.replay_number = 1
group by 1, 2 order by 1, 2;

-- จุดที่ผู้เล่นหยุด (playthrough ที่ไม่จบ)
select episode_id, exit_screen, count(*) from research_private.export_final_playthroughs
where completion_status <> 'completed' group by 1, 2 order by 3 desc;

-- เวลาตัดสินใจ (median) ต่อทางแยก
select interaction_id, percentile_cont(0.5) within group (order by response_time_ms) as median_ms
from research_private.export_final_choices group by 1;
```

---

## 7. Privacy & Security

| ข้อกำหนด | การออกแบบ |
|---|---|
| ใช้ Participant ID แทนชื่อ/อีเมล | export ทุกตัวมีแค่ `participant_id` (UUID สุ่มใน `research_private.participants`) |
| แยก PII | `profiles` / `auth.users` ไม่ถูก join ใน export view ใด; ข้อความพร (E2) ไม่ถูกส่งขึ้นเซิร์ฟเวอร์เลย |
| RLS ทุกตาราง | ตาราง public เปิด RLS + policy "เจ้าของเท่านั้น"; `research_private` ไม่มี policy (ปฏิเสธ `anon`/`authenticated`); schema ไม่อยู่ใน exposed schemas ของ PostgREST |
| ผู้เล่นทั่วไปเข้าถึง research dataset ไม่ได้ | export views revoke จาก `public, anon, authenticated`; ให้สิทธิ์ผ่าน role `researcher` ที่สร้างแยก (`grant usage on schema` + `select` เฉพาะ `export_*`) |
| Service Role Key | ใช้เฉพาะ server runtime (`SUPABASE_RESEARCH_SERVER_KEY`) ไม่มีใน `NEXT_PUBLIC_*` (ตรวจแล้วในโค้ดปัจจุบัน) |
| ไม่เก็บรหัสผ่าน/token | event payload ผ่าน schema validation ที่ reject key ที่ไม่อยู่ในรายการ |
| ให้/ถอนความยินยอม | ใช้ `set_research_consent` เดิม: ถอนแล้วหยุดเก็บทันทีและถูกตัดออกจาก export; ข้อเสนอเพิ่ม: ปุ่ม "ขอลบข้อมูลวิจัย" ที่ทำ soft-delete (`withdrawn_and_erase_requested_at`) ให้ผู้วิจัยลบจริงตามนโยบาย |
| แยกข้อมูลทดสอบ | `participants.is_test` + ตาราง `research_private.test_accounts(user_id)`; export views กรอง `is_test = false` เสมอ; โดเมนอีเมลทดสอบ (`*.test`) ถูก mark อัตโนมัติ |

### Data Retention Policy (ข้อเสนอให้ผู้รับผิดชอบงานวิจัยพิจารณา)

| ข้อมูล | เก็บนาน | เมื่อครบ |
|---|---|---|
| Raw events (`gameplay_events`) | จนจบโครงการ + 1 ปี | ลบ เหลือ export ที่ de-identified |
| Responses / assessments | ตามระยะที่จริยธรรมวิจัยกำหนด (เช่น 5 ปีหลังตีพิมพ์) | ลบ mapping `participants.user_id` ก่อน (anonymize) |
| Mapping participant ↔ user | จนปิดการเก็บข้อมูล | ลบ / ตัดลิงก์ ทำให้ข้อมูลเป็น anonymous |
| Consent ledger | ตามข้อกำหนดจริยธรรม (มักนานกว่าข้อมูล) | เก็บไว้เป็นหลักฐาน |
| Developer test data | 30 วัน | ลบอัตโนมัติ (scheduled job) |

---

## 8. ประเด็นที่ต้องได้รับการอนุมัติก่อน Implement

1. Apply migration ตาม [DATABASE_MIGRATION_PLAN.md](DATABASE_MIGRATION_PLAN.md) (schema change บน DB จริง)
2. ชุด Pre/Post ที่ใช้จริง: 10 ข้อของภารกิจ หรือ 14 ข้อ (K/C/P/A) และมีแบบวัดทัศนคติหรือไม่
3. ข้อความยินยอม, เวอร์ชัน, นโยบายผู้เยาว์ (ระบบเดิมบังคับให้อนุมัติก่อนเปิด enrollment)
4. Retention policy และรายชื่อผู้วิจัยที่ได้สิทธิ์ export
5. นิยาม "เล่นจบ" สำหรับงานวิจัย: ถึง P4 (ดูเรื่องจบ) หรือ POST10 (ทำแบบทดสอบหลังครบ) — ปัจจุบันหน้าหลักนับ EP6 ที่ P4 และ `completed` ที่ POST10
