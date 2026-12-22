# Research Data Dictionary

ครอบคลุมตารางที่มีอยู่ (✅ live) และที่เสนอ (🆕 รออนุมัติ) · เวลาเป็น `timestamptz` มาตรฐาน UTC ทั้งหมด
**Missing value**: `NULL` = ไม่มีข้อมูล/ไม่เกี่ยวข้อง (ไม่ใช่ศูนย์); ค่า 0 หมายถึงวัดได้และเป็นศูนย์จริงเท่านั้น
ใน CSV export `NULL` เขียนเป็นช่องว่าง

## 1. Participant

### `research_private.participants` ✅ (+🆕 `is_test`)
| Column | Type | Description | Allowed values | Unit | Missing | Source | Research purpose |
|---|---|---|---|---|---|---|---|
| id | uuid | Participant ID (pseudonymous) | UUID | – | never | `set_research_consent` | key ของทุก export |
| user_id | uuid | mapping ไป auth (ลับ ห้าม export) | – | – | never | consent | re-identification สำหรับถอนตัว |
| instrument_version | text | เวอร์ชันชุดเครื่องมือ | FK instruments | – | never | consent | แยกรุ่นข้อมูล |
| content_version | text | เวอร์ชันเนื้อหาตอนสมัคร | เช่น `final-2026.12` | – | never | instrument | เปรียบเทียบรุ่นเนื้อหา |
| form_order | text | ลำดับฟอร์ม | `AB`, `BA` | – | never | ระบบสุ่ม | counterbalancing |
| status | text | สถานะ | `active`,`completed`,`withdrawn` | – | never | consent / submit | คัดกรอง |
| started_at / completed_at | timestamptz | เริ่ม/จบการเข้าร่วม | – | UTC | completed_at NULL = ยังไม่จบ | ระบบ | ระยะเวลาเข้าร่วม |
| is_test 🆕 | boolean | บัญชีทดสอบของทีม | true/false | – | default false | `test_accounts` | ตัดออกจาก export |

### `research_private.demographics` ✅
| Column | Type | Description | Allowed values | Missing | Source | Purpose |
|---|---|---|---|---|---|---|
| gender | text | เพศ | `female`,`male`,`other`,`undisclosed` | NULL = ไม่ตอบ | ฟอร์มยินยอม | เปรียบเทียบกลุ่ม |
| age_group | text | ช่วงอายุ | `under_15`,`15_17`,`18_22`,`23_30`,`31_plus` | บังคับ | ฟอร์ม | กลุ่มอายุ / ผู้เยาว์ |
| china_visits | text | จำนวนครั้งที่เคยไปจีน | `0`,`1`,`2_3`,`4_plus` | บังคับ | ฟอร์ม | เคยไป vs ไม่เคย |
| chinese_study | text | ระยะเวลาเรียนภาษาจีน | `none`,`under_1`,`1_3`,`over_3` (ปี) | บังคับ | ฟอร์ม | ตัวแปรควบคุม |

### `research_private.consent_decisions` ✅
| Column | Type | Allowed | Purpose |
|---|---|---|---|
| decision | text | `accepted`,`declined`,`withdrawn` | Consent status (ใช้แถวล่าสุด) |
| consent_version | text | ตาม instrument | Consent version |
| decided_at | timestamptz | UTC | หลักฐานการยินยอม |

## 2. Playthrough / Session / Progress

### `public.play_sessions` ✅ (+🆕) = Playthrough
| Column | Type | Description | Allowed | Unit | Missing | Source | Purpose |
|---|---|---|---|---|---|---|---|
| id | uuid | Playthrough ID | – | – | never | client | key |
| user_id | uuid | เจ้าของ (ไม่ export) | – | – | never | auth | RLS |
| content_version | text | เวอร์ชันเนื้อหา | regex id | – | never | client const | แยกรุ่น |
| mode | text | ชนิด | `main`,`episode_replay`,`checkpoint_replay`,🆕`final_flow` | – | never | client | แยกหนังเดิม/ภารกิจ/เล่นซ้ำ |
| status | text | Completion status | `in_progress`,`completed`,`abandoned` | – | never | RPC | อัตราเล่นจบ |
| started_at / completed_at | timestamptz | เริ่ม/จบ | – | UTC | completed_at NULL ถ้ายังไม่จบ | client/RPC | ระยะเวลา |
| last_activity_at | timestamptz | กิจกรรมล่าสุด | – | UTC | never | RPC | หา abandoned |
| replay_number 🆕 | int | ครั้งที่เล่น (ต่อคน) | ≥1 | ครั้ง | NULL สำหรับ mode หนังเดิม | ระบบ | ครั้งแรก vs ซ้ำ |
| exit_screen 🆕 | text | หน้าจอสุดท้าย | screen id | – | NULL = ยังเล่นอยู่ | visit end | จุดที่หยุด |

### `research_private.visits` 🆕 = Session
| Column | Type | Description | Unit | Missing | Purpose |
|---|---|---|---|---|---|
| id | uuid | Session ID | – | never | key |
| session_id | uuid | Playthrough | – | never | FK |
| started_at / ended_at | timestamptz | เปิด/ปิด | UTC | ended_at NULL = ไม่ได้รับสัญญาณปิด (ข้อมูลไม่สมบูรณ์) | ความถี่การกลับมา |
| last_activity_at | timestamptz | Last activity | UTC | never | ประมาณจุดปิดเมื่อ ended_at หาย |
| active_ms | bigint | Active duration (visible + มี input ≤60 วิ) | ms | NULL = ไม่มี heartbeat | engagement จริง |
| entry_screen / exit_screen | text | Entry / Exit point | – | exit NULL = ไม่ทราบ | drop-off |
| resumed | boolean | Resume status | – | never | การเล่นต่อ |
| end_reason | text | `pagehide`,`idle_timeout`,`completed`,`navigated_home` | – | NULL = ไม่ทราบ | |

### `public.final_flow_progress` ✅ (snapshot ล่าสุด ไม่ใช่ข้อมูลวิจัยหลัก)
| Field ใน `snapshot` | Type | Description | Allowed |
|---|---|---|---|
| screen | text | หน้าจอปัจจุบัน | `screens` ใน `content.ts` |
| revision | int | ตัวนับการบันทึก | ≥1 |
| pre / post | int[] | index ตัวเลือกต่อข้อ (ลำดับต้นฉบับ) | 0–3, ยาว ≤10 |
| results.{L01..L05,V01,V02,F01..F03} | object | `firstAttempt` int[], `attempts` int, `hintUsed` bool, `passed` bool | – |
| breakfast | text | ทางแยก C1 | `P1A`,`P1B` |
| quantity | int | D1 | 1–3 |
| wish | int | หมวดพร E1 | 0–5 |
| tickets | text[] | สถานที่ที่ไป | `WANG`,`SUMMER`,`NANLUO`,`TSINGHUA`,`SHICHAHAI` |
| filling | int[] | ไส้อิสระ G2_FREE | 0–8 |
| title | int | ฉายา S5 | 0–2 |
| completed | date | วันที่ส่ง POST10 | YYYY-MM-DD |
| completedAt | timestamptz | เวลาที่ส่ง POST10 (ตั้งแต่ 17 ธ.ค. 2026) | ISO UTC; ไม่มีใน snapshot เก่า = missing |

| contentVersion | text | เวอร์ชันเนื้อหาตอนเริ่มทริป (ตั้งแต่ 18 ธ.ค.) | เช่น `final-2026.12.18` | ไม่มี = `final-2026.12.17` |
| telemetry.{screen} | object | พฤติกรรมต่อหน้าจอ (ดูตารางถัดไป) เขียนเมื่อออกจาก/ส่งหน้าจอ | – | ไม่มี key = ไม่ได้วัด (ไม่ใช่ศูนย์) |

#### `snapshot.telemetry.{screen}` ✅ (18 ธ.ค. 2026, `src/features/final/telemetry.ts`)
| Field | Type | Description | Unit | Missing |
|---|---|---|---|---|
| contentVersion / minigameVersion | text | เวอร์ชันเนื้อหา/เกมที่ตอบหน้าจอนี้ | – | minigameVersion ไม่มี = หน้าจอไม่ใช่มินิเกม |
| visits | int | จำนวนครั้งที่ออกจาก/ส่งหน้าจอนี้ | ครั้ง | – |
| before / after | object | พฤติกรรม **ก่อน** และ **หลัง** เห็น feedback/คำใบ้ครั้งแรก | – | after ไม่มี = ไม่เคยเห็น feedback |
| ↳ activeMs | int | เวลาที่ tab เปิดและมี interaction (idle ตัดที่ 60 วิ) | ms | ไม่มี = วัดไม่ได้ |
| ↳ audio | object {itemKey: int} | จำนวนครั้งที่กดฟังเสียงจีนต่อคำ/ตัวเลือก/ประโยค | ครั้ง | ไม่มี = ไม่ได้กด หรือถูกตัดเพราะขนาด snapshot |
| ↳ picks | int[] | ลำดับการเลือกชิ้นส่วน/ตัวเลือก (index ต้นฉบับ) | – | |
| ↳ changes | int | จำนวนครั้งที่เอาออก/เปลี่ยนก่อนส่ง | ครั้ง | ไม่มี = 0 ครั้ง หรือไม่ได้วัด (ดู visits) |
| ↳ submissions | int[][] | ทุกคำตอบที่ส่ง เรียงตามเวลา; คำตอบแรก = before.submissions[0] | – | |
| feedbackViews | int | จำนวนครั้งที่ feedback/คำใบ้ปรากฏ | ครั้ง | |
| actions / outcome | text[] / text | ลำดับ action และผลลัพธ์มินิเกม (เช่น ห่อเกี๊ยว) | – | ไม่มี = ไม่ใช่มินิเกม |

มินิเกมห่อเกี๊ยว `wrap-3` (contentVersion `final-2026.12.22` ขึ้นไป) ใช้นิยามเดียวกับ `wrap-2`: `amount-N`, `place-N`, `fold-N`, `pinch` ทุกครั้งที่จีบ, `pleat-N` ตอนไปต่อ, `seal-N` และ outcome `sealed` / `plump` / `light` / `too_full` / `open_edge` ค่าล่าสุดของแต่ละตัวคือคำตอบสุดท้าย · ส่วนที่เพิ่มคือท่าทางหลังตัดสินใจ: `w3-fill`, `w3-fold`, `w3-seal-1..3`, `w3-cut`, `w3-miss` (ลากพลาด) · หน้าวิธีเล่น T01–T04: `skip` / `start` · จำนวนจีบ: `wrap-3` มีจุดนำทาง 4 จุดแรก `wrap-2` ไม่มี จึงควรแยกเวอร์ชันเมื่อวิเคราะห์

`final-2026.12.22b`: ทุกหน้าจัดวางตาม Figma Play Flow หน้าความรู้เหลือหน้าเดียวจึงไม่มี action `page-N` อีก (เสียงที่แตะยังบันทึกเป็น `fact1..3` และ `muay`) และ REVIEW แสดงเฉพาะคำตอบที่ถูก คำถาม ตัวเลือก เกณฑ์ และตัวแปรวิจัยไม่เปลี่ยน

ข้อควรระวังในการวิเคราะห์: จำนวนครั้งฟังเสียงเป็นข้อมูลพฤติกรรม ไม่ใช่ตัวชี้วัดความรู้

### `public.final_flow_milestones` 🆕
| Column | Type | Description | Allowed | Missing | Purpose |
|---|---|---|---|---|---|
| session_id | uuid | Playthrough | – | never | FK |
| episode_id | smallint | ตอนบนหน้าหลัก | 1–6 | never | สถานะตอน |
| milestone_screen | text | หน้าจอที่ผ่าน | ตาม `final_episode_map` | never | ตรวจย้อน |
| completed_at | timestamptz | เวลาผ่าน | UTC | never | ระยะเวลาต่อตอน |
| source | text | ที่มา | `event`, `snapshot_backfill` (เวลา = ขอบบน) | never | คุณภาพข้อมูล |

## 3. Story Interaction / Mini-game

### `public.player_responses` ✅ (+🆕)
| Column | Type | Description | Allowed | Unit | Missing | Purpose |
|---|---|---|---|---|---|---|
| session_id | uuid | Playthrough | – | – | NULL ได้เฉพาะ assessment ที่ทำก่อนเล่น | FK |
| research_participant_id | uuid | Participant | – | – | NULL = ไม่ใช่ข้อมูลวิจัย | export |
| phase | text | ช่วง | `pack`,`journey`,`guide`,`review` | – | NULL = legacy | pre/journey/post |
| interaction_id | text | Interaction ID (screen) | เช่น `C2`, `L01`, `PRE3` | – | never | key |
| episode_id / scene_id / shot_id | text | Episode / Scene / Shot | – | – | scene/shot NULL สำหรับภารกิจ (ไม่มี shot) | ตำแหน่งในเรื่อง |
| interaction_type | text | ชนิด | `single_choice`,`multiple_choice`,`sentence_arrangement`,`matching`,`ordering` | – | never | วิเคราะห์ตามชนิด |
| response_schema_version | smallint | เวอร์ชัน payload | ≥1 | – | never | อ่าน jsonb ถูกต้อง |
| selected_option_id | text | Choice ID ที่เลือก | stable id | – | NULL สำหรับหลายตัวเลือก | การเลือก |
| response_data | jsonb | คำตอบเต็ม (ตาม contract) | – | – | never | Selected answers / sequence |
| presented_options 🆕 | jsonb array | ตัวเลือกที่แสดงตามลำดับ | – | – | NULL = ไม่ได้บันทึก (ข้อมูลก่อน migration) | ผลของลำดับตัวเลือก |
| is_correct | boolean | ถูกหรือไม่ | true/false | – | **NULL = เกมไม่มีถูกผิด** (G2_FREE, C1–C3) | correctness |
| attempt_number | int | ครั้งที่ตอบใน interaction นี้ | ≥1 | ครั้ง | never | retry |
| response_time_ms | int | เวลาตั้งแต่เห็นจนส่ง (ไม่นับ hidden) | ≥0 | ms | NULL = วัดไม่ได้ | เวลาตัดสินใจ |
| hint_used 🆕 | boolean | เปิดคำใบ้ก่อนส่งครั้งนี้ | – | – | NULL = ไม่มีคำใบ้ในเกมนี้ | hint usage |
| shown_at 🆕 / answered_at | timestamptz | เห็น / ตอบ | – | UTC | shown_at NULL = ไม่ทราบ | timestamp |
| visit_id 🆕 | uuid | Session | – | – | NULL = ข้อมูลก่อน migration | แยก session |
| client_event_id | uuid | กันซ้ำ | – | – | never | dedupe |

### `research_private.assessments` ✅
`kind` (`pre`,`post`,`review`), `form` (`A`,`B`), `started_at`, `submitted_at` (NULL = ยังไม่ส่ง), `status` (generated `in_progress`/`submitted`)

### `research_private.items` ✅ (+🆕 `Q01–Q10`)
`item_id`, `prompt`, `options` (jsonb), `answer_key` (NULL สำหรับข้อทัศนคติ A1–A4), `explanation`

## 4. Event stream

### `research_private.gameplay_events` ✅ (+🆕)
| Column | Type | Description | Allowed | Missing | Purpose |
|---|---|---|---|---|---|
| participant_id | uuid | Participant | – | never | key |
| session_id | uuid | Playthrough | – | never | FK |
| visit_id 🆕 | uuid | Session | – | NULL = legacy | session |
| event_id | uuid | Unique event ID | – | never | dedupe |
| kind | text | Event type | ดู EVENT_TRACKING_MAP | never | – |
| schema_version 🆕 | smallint | Payload version | ≥1 | default 1 | validation |
| target_id | text | screen / interaction | – | never | – |
| event_data | jsonb | payload ตาม `event_schemas` | ≤4 KB | `{}` | รายละเอียด |
| phase | text | `pack`,`journey`,`guide`,`review` | – | never | – |
| client_seq 🆕 | int | ลำดับใน visit | ≥0 | NULL = legacy | ตรวจ event หาย |
| occurred_at | timestamptz | เวลาเกิด (client) | UTC | never | timeline |
| received_at 🆕 | timestamptz | เวลา DB รับ | UTC | never | ตรวจ delay/clock skew |
| source 🆕 | text | `player` / `system` | – | default player | แยกสิ่งที่ผู้เล่นทำ vs ระบบคำนวณ |

### `research_private.event_schemas` 🆕
`kind`, `schema_version`, `allowed_keys[]`, `required_keys[]`, `description`, `active`

## 5. Export views (🆕 อ่านได้เฉพาะ role ผู้วิจัย)

| View | 1 แถวต่อ | คอลัมน์หลัก |
|---|---|---|
| `export_final_participants` | participant | participant_id, age_group, gender, china_visits, chinese_study, consent_version, playthrough_count |
| `export_final_playthroughs` | playthrough | playthrough_id, replay_number, started_at, completed_at, completion_status, completion_time_source, active_ms, route, episodes_completed, exit_screen, missions_passed_first_try, pre_score, post_score |
| `export_final_sessions` | visit | visit_id, playthrough_id, started_at, ended_at, active_ms, entry_screen, exit_screen, resumed, event_count, missing_event_count |
| `export_final_choices` | การเลือก | interaction_id, selected_option_id, presented_options, response_time_ms, replay_number |
| `export_final_mission_attempts` | ความพยายาม | interaction_id, attempt_number, response_data, is_correct, hint_used, response_time_ms |
| `export_final_video` | screen หนัง × playthrough | screen, plays, pauses, seek_forward, seek_backward, watched_ms, covered_ms, replays |
| `export_final_prepost` | participant × ข้อ | phase, item_id, selected, is_correct, response_time_ms |
| `export_final_events` | event | ทุกฟิลด์ยกเว้น user_id |

ค่าที่ **คำนวณ** (score, route, active_ms รวม, completion_time_source) มีเฉพาะใน view ไม่ถูกเก็บในตารางดิบ
