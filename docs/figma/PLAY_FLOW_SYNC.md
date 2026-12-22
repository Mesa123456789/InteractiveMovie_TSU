# Play Flow Sync

แหล่งอ้างอิงหลัก: section "หมวย · Play Flow รวมแบบทดสอบ · ยึดสำเนา 2 · ฉบับแก้ครบ" (`762:2234`) · asset เสริม: section "asset" (`816:3689`)
วันที่ตรวจ: 22 ธันวาคม 2026 · ขนาดอ้างอิง 1440 × 810

- Frame ทั้งหมด 102 · VERIFIED 94 · BLOCKED 4 · ใช้แบบเดิมตามที่ Mesa ขอภายหลัง 4 (S2, D5, E5, G6)
- ทุกหน้าเปิดในเบราว์เซอร์จริง (Chrome) บนฐานข้อมูลจำลอง แล้ววางเทียบกับภาพ Figma ที่ขนาดเดียวกัน
- ภาพเทียบ Figma | ก่อนแก้ | หลังแก้ อยู่ที่ `docs/figma/screenshots/play-flow/<ชื่อ Frame>.webp`
- คอลัมน์สุดท้ายคือร้อยละของพิกเซลที่ต่างจาก Figma เกิน 32/255 (ก่อน → หลัง) เฉลี่ย 32.3 → 12.7 (วัดก่อนคืน 4 หน้านี้) ส่วนที่เหลือมาจากภาพหนังจริง ข้อมูลผู้เล่นจริง สถานะก่อนเลือก และรายการใน `DESIGN_CONFLICTS.md`
- VERIFIED หมายถึงตรงกับ Figma ยกเว้นจุดที่จดไว้ใน `DESIGN_CONFLICTS.md` หน้าคลิปทุกหน้าใช้ซับไตเติลเดิมของเว็บ จึงไม่มีกรอบคำพูดแบบใน Figma
- T01–T04 (หน้าวิธีเล่น) ไม่มีใน Play Flow มาจากชุด Final UI และคงไว้ตามรอบก่อน

| Figma Frame | Node ID | Web Component | Previous State | Next State | UI Status | Flow Status | Asset Status | Verified | ต่างจาก Figma (%) |
|---|---|---|---|---|---|---|---|---|---|
| S1 | 763:2488 | AuthExperience | – | S2 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | – → 4.4 |
| S2 | 763:2528 | Home, EpisodeCarousel, MovieTitleLogo | S1 | S3 | ใช้แบบเดิมตามที่ Mesa ขอ | VERIFIED | VERIFIED | ไม่เทียบกับ Figma | – |
| S3 | 763:2701 | Step | S2 | PRE1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 12 → 2 |
| PRE1 | 763:2234 | Step · AnswerCard | S3 | PRE2 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 3 |
| PRE2 | 763:2361 | Step · AnswerCard | PRE1 | PRE3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.4 → 2.6 |
| PRE3 | 763:2747 | Step · AnswerCard | PRE2 | PRE4 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 2.8 |
| PRE4 | 763:2874 | Step · AnswerCard | PRE3 | PRE5 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.7 → 2.7 |
| PRE5 | 763:3001 | Step · AnswerCard | PRE4 | PRE6 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 2.8 |
| PRE6 | 763:3128 | Step · AnswerCard | PRE5 | PRE7 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.2 → 2.4 |
| PRE7 | 763:3255 | Step · AnswerCard | PRE6 | PRE8 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.1 → 2.5 |
| PRE8 | 763:3382 | Step · AnswerCard | PRE7 | PRE9 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.5 → 2.6 |
| PRE9 | 763:3509 | Step · AnswerCard | PRE8 | PRE10 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 3.2 |
| PRE10 | 763:4651 | Step · AnswerCard | PRE9 | S5 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.7 → 3.2 |
| S5 | 763:4778 | Step · StampReward | PRE10 | S6 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20 → 8 |
| S6 | 763:4833 | Step · TravelerCard | S5 | P1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 24.2 → 9.3 |
| P1 | 763:4927 | StoryClip | S6 | C1 | BLOCKED | VERIFIED | VERIFIED | BLOCKED | 78.6 → 78.6 |
| C1 | 763:4962 | Step | P1 | หน้าจบตอน 1–2 → P1A / P1B | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 25.1 → 2.2 |
| P1A | 763:4988 | StoryClip | C1 | ST1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 14.4 → 14.4 |
| P1B | 763:5023 | StoryClip | C1 | ST1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 10.2 → 10.2 |
| ST1 | 763:5058 | Step | P1A / P1B | T01 → D1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 10.1 → 1.5 |
| D1 | 763:5092 | Step | T01 | K_LANG | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 35.3 → 2.7 |
| K_LANG | 763:5179 | Step | D1 | T02 → L01 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 43.7 → 12 |
| L01 | 763:3636 | Step · WordOrder | T02 | L02 (ผิด: D3) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 27.6 → 5.7 |
| L02 | 763:3799 | Step · WordOrder | L01 | L03 (ผิด: D3) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 27.8 → 5.6 |
| L03 | 763:3962 | Step · WordOrder | L02 | D5 (ผิด: D3) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 27.7 → 5.7 |
| D3 | 763:4125 | Step · WordOrder | L01–L05 เมื่อตอบผิด | ภารกิจเดิม | VERIFIED | VERIFIED | BLOCKED (ไม่มีภาพมาสคอต) | VERIFIED | – → 8.6 |
| D5 | 763:4210 | CompletionScreen · TravelerCard | L03 | P2 | ใช้แบบเดิมตามที่ Mesa ขอ | VERIFIED | VERIFIED | ไม่เทียบกับ Figma | – |
| P2 | 763:4398 | StoryClip | D5 | K5 | BLOCKED | VERIFIED | VERIFIED | BLOCKED | 74.5 → 74.5 |
| K5 | 763:4433 | Step | P2 | K_SOC | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 63.6 → 11.8 |
| K_SOC | 763:4511 | Step | K5 | ST2 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 63.7 → 11.9 |
| ST2 | 763:4589 | Step | K_SOC | V01 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 34 → 20.4 |
| V01 | 763:4623 | Step | ST2 | V02 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 42.3 → 18.3 |
| V02 | 764:4593 | Step | V01 | T03 → E1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 42.2 → 18.4 |
| E1 | 764:4621 | Step | T03 | E2 (เก็บไว้ในใจ: E3) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 34.4 → 18.3 |
| E2 | 764:4809 | Step | E1 | E3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 40.5 → 18.2 |
| E3 | 764:4897 | Temple | E1 / E2 | P2_CONT | VERIFIED | VERIFIED | BLOCKED (ไม่มีภาพมาสคอต) | VERIFIED | 40.6 → 38.3 |
| P2_CONT | 764:4962 | StoryClip | E3 | E5 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 15.5 → 15.5 |
| E5 | 764:4997 | CompletionScreen · TravelerCard | P2_CONT | C2 | ใช้แบบเดิมตามที่ Mesa ขอ | VERIFIED | VERIFIED | ไม่เทียบกับ Figma | – |
| C2 | 764:5270 | Step | E5 | หน้าจบตอน 4 → WANG_PRE / SUMMER_PRE | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 39.3 → 21.4 |
| WANG_PRE | 764:5296 | StoryClip | C2 | WANG_K | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 21.5 → 21.4 |
| WANG_K | 764:5331 | Step | WANG_PRE | WANG_CONT | VERIFIED | VERIFIED | BLOCKED (ไม่มีภาพมาสคอต) | VERIFIED | 51.9 → 1.8 |
| WANG_CONT | 764:5383 | StoryClip | WANG_K | WANG_TICKET | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 79.5 → 79.5 |
| WANG_TICKET | 764:3714 | Step | WANG_CONT | C3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 32.2 → 8 |
| SUMMER_PRE | 764:3745 | StoryClip | C2 | SUMMER_K | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 19.8 → 19.7 |
| SUMMER_K | 764:3780 | Step | SUMMER_PRE | SUMMER_CONT | VERIFIED | VERIFIED | BLOCKED (ไม่มีภาพมาสคอต) | VERIFIED | 66.3 → 2.8 |
| SUMMER_CONT | 764:3832 | StoryClip | SUMMER_K | SUMMER_TICKET | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 67.2 → 67.2 |
| SUMMER_TICKET | 764:3867 | Step | SUMMER_CONT | C3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 35.1 → 8.5 |
| C3 | 764:3898 | Step | WANG_TICKET / SUMMER_TICKET | หน้าจบตอน 5 → NANLUO_PRE / TSINGHUA_PRE | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 43.4 → 26.9 |
| NANLUO_PRE | 764:3924 | StoryClip | C3 | NANLUO_K | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 14.5 → 14.5 |
| NANLUO_K | 764:3959 | Step | NANLUO_PRE | NANLUO_CONT | VERIFIED | VERIFIED | BLOCKED (ไม่มีภาพมาสคอต) | VERIFIED | 34.1 → 3 |
| NANLUO_CONT | 764:4010 | StoryClip | NANLUO_K | NANLUO_TICKET | BLOCKED | VERIFIED | VERIFIED | BLOCKED | 62.3 → 62.3 |
| NANLUO_TICKET | 764:4045 | Step | NANLUO_CONT | SHICHAHAI_PRE | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 32.4 → 8 |
| TSINGHUA_PRE | 764:4076 | StoryClip | C3 | TSINGHUA_K | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 17.7 → 17.7 |
| TSINGHUA_K | 764:4111 | Step | TSINGHUA_PRE | TSINGHUA_CONT | VERIFIED | VERIFIED | BLOCKED (ไม่มีภาพมาสคอต) | VERIFIED | 48.4 → 2.9 |
| TSINGHUA_CONT | 764:4162 | StoryClip | TSINGHUA_K | TSINGHUA_TICKET | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 72.6 → 72.6 |
| TSINGHUA_TICKET | 764:4197 | Step | TSINGHUA_CONT | SHICHAHAI_PRE | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 34.3 → 7.7 |
| SHICHAHAI_PRE | 764:4228 | StoryClip | NANLUO_TICKET / TSINGHUA_TICKET | SHICHAHAI_K | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 20.9 |
| SHICHAHAI_K | 764:4263 | Step | SHICHAHAI_PRE | SHICHAHAI_CONT | VERIFIED | VERIFIED | BLOCKED (ไม่มีภาพมาสคอต) | VERIFIED | 44.9 → 2.5 |
| SHICHAHAI_CONT | 764:4314 | StoryClip | SHICHAHAI_K | SHICHAHAI_TICKET | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 72.7 → 72.7 |
| SHICHAHAI_TICKET | 764:4349 | Step | SHICHAHAI_CONT | P3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 33.2 → 8 |
| P3 | 764:4380 | StoryClip, CallCard | SHICHAHAI_TICKET | L04 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 18.2 → 15.4 |
| L04 | 764:4425 | Step · WordOrder | P3 | ST3 (ผิด: D3) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 27.2 → 5.8 |
| ST3 | 766:6729 | Step | L04 | G1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 7.8 → 1.5 |
| G1 | 766:6763 | Step | ST3 | T04 → F01 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 43.2 → 5.4 |
| F01 | 766:6875 | Step | T04 | F02 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 38.4 → 7.2 |
| F02 | 766:6980 | Step | F01 | G2_FREE | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 38.3 → 7.1 |
| G2_FREE | 766:7085 | Step | F02 / G4 | WRAP1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 38.9 → 9 |
| WRAP1 | 766:7190 | Wrap | G2_FREE | WRAP2 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 22.2 → 9.3 |
| WRAP2 | 766:7238 | Wrap | WRAP1 | WRAP3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 22.2 → 8.9 |
| WRAP3 | 766:7291 | Wrap | WRAP2 | WRAP4 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 22.6 → 10.5 |
| WRAP4 | 766:7344 | Wrap | WRAP3 / F03 ผิด | F03 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 21.7 → 9 |
| F03 | 764:5418 | Step · AnswerCard | WRAP4 | WRAP5 (ผิด: WRAP4) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 18.2 → 2.6 |
| WRAP5 | 766:7397 | Wrap | F03 | G5 (สูตรทดลอง: G4) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 21.3 → 8.2 |
| G4 | 764:5529 | Step | WRAP5 | L05 (ห่อใหม่: G2_FREE) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 14.7 → 3.8 |
| G5 | 764:5590 | Step | WRAP5 | L05 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 11.7 → 3.3 |
| L05 | 764:5634 | Step · WordOrder | G4 / G5 | G6 (ผิด: D3) | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 26.8 → 5.6 |
| G6 | 764:5802 | CompletionScreen · TravelerCard | L05 | P4 | ใช้แบบเดิมตามที่ Mesa ขอ | VERIFIED | VERIFIED | ไม่เทียบกับ Figma | – |
| P4 | 764:6056 | StoryClip | G6 | R5 | BLOCKED | VERIFIED | VERIFIED | BLOCKED | 49.5 → 49.5 |
| R5 | 764:6092 | Step · TravelerCard | P4 | POST_START | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 38 → 18.7 |
| POST_START | 764:6421 | Step | R5 | POST1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 18.9 → 5.3 |
| POST1 | 764:6467 | Step · AnswerCard | POST_START | POST2 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 3 |
| POST2 | 764:6598 | Step · AnswerCard | POST1 | POST3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.4 → 2.6 |
| POST3 | 766:7450 | Step · AnswerCard | POST2 | POST4 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 2.8 |
| POST4 | 766:7581 | Step · AnswerCard | POST3 | POST5 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.7 → 2.7 |
| POST5 | 766:7712 | Step · AnswerCard | POST4 | POST6 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 21 → 2.8 |
| POST6 | 766:7843 | Step · AnswerCard | POST5 | POST7 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.2 → 2.4 |
| POST7 | 766:7974 | Step · AnswerCard | POST6 | POST8 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.2 → 2.5 |
| POST8 | 766:8105 | Step · AnswerCard | POST7 | POST9 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.5 → 2.6 |
| POST9 | 766:8236 | Step · AnswerCard | POST8 | POST10 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.9 → 3.2 |
| POST10 | 766:8367 | Step · AnswerCard | POST9 | RESULT | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 20.7 → 3.2 |
| RESULT | 766:8498 | Step · StampReward | POST10 | REVIEW1 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 21 → 7.3 |
| REVIEW1 | 766:8552 | Step · AnswerCard | RESULT | REVIEW2 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 38.1 → 2.7 |
| REVIEW2 | 766:8684 | Step · AnswerCard | REVIEW1 | REVIEW3 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 34.1 → 2.2 |
| REVIEW3 | 766:8816 | Step · AnswerCard | REVIEW2 | REVIEW4 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 33 → 2.6 |
| REVIEW4 | 766:8948 | Step · AnswerCard | REVIEW3 | REVIEW5 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 33.8 → 2.2 |
| REVIEW5 | 766:9080 | Step · AnswerCard | REVIEW4 | REVIEW6 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 32 → 2.2 |
| REVIEW6 | 766:9212 | Step · AnswerCard | REVIEW5 | REVIEW7 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 29 → 1.6 |
| REVIEW7 | 766:9344 | Step · AnswerCard | REVIEW6 | REVIEW8 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 27.8 → 1.6 |
| REVIEW8 | 766:9476 | Step · AnswerCard | REVIEW7 | REVIEW9 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 28.9 → 1.8 |
| REVIEW9 | 766:9608 | Step · AnswerCard | REVIEW8 | REVIEW10 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 29 → 2 |
| REVIEW10 | 766:9740 | Step · AnswerCard | REVIEW9 | X2 | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 29.6 → 1.9 |
| X2 | 766:9872 | Step · TravelerCard | REVIEW10 | จบ | VERIFIED | VERIFIED | VERIFIED | VERIFIED | 40.9 → 8.7 |

## สิ่งที่ค้าง

| Frame | เรื่อง | ต้องการ |
|---|---|---|
| P1, P2, P4, NANLUO_CONT | ภาพในคลิปเป็นช็อตของหนังจริงบนเว็บ ไม่ใช่ภาพนิ่งใน Figma ไม่ได้เปลี่ยนเพราะวิดีโอและซับไตเติลเป็นส่วนที่ห้ามแก้ | Mesa ยืนยันว่าจะใช้หนังจริงหรือเปลี่ยนเป็นภาพใน Figma |
| E3, D3, *_K | Figma มีเพียงกล่องเขียนว่า "มาสคอต" ไม่มีภาพ | ไฟล์ภาพมาสคอต เว็บเว้นที่ไว้ |

## การทดสอบ

- `tests/final.spec.ts` เล่นครบเส้นทางหลัก (ตอบผิดแล้วลองใหม่ ลากคำ ห่อเกี๊ยว เล่นต่อหลังรีโหลด) และอีกการทดสอบหนึ่งตรวจทางแยกที่เหลือ: P1B, SUMMER, TSINGHUA, V01/V02 ผิด, เก็บพรไว้ในใจ, F03 ผิด, G4 เก็บสูตรและห่อใหม่
- ตรวจจอ 1440×810 และ 390×844 ครบทุกหน้า ไม่มีข้อความล้นหรือ error ใน console
