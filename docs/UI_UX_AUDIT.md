# รายงานตรวจและปรับ UI/UX โดยอ้างอิง Open UI (24 ธ.ค. 2026)

ฐานโค้ด: commit `39b942e` · Open UI ใช้เป็นตัวอย่างอ้างอิงเท่านั้น ไม่มีไฟล์หรือโค้ดจาก Open UI อยู่ในเว็บ และไม่ได้เพิ่ม dependency

## 1. สรุปการตรวจ

เปิดทุกหน้าด้วยเบราว์เซอร์จริง 4 ขนาด (1440×810, 820×1180, 390×844, 844×390) รวม 328 ภาพก่อนแก้ (ถ่ายจาก commit `66efa81` ก่อนหน้าฐานหนึ่ง commit) และอ่านโค้ดของปุ่ม การ์ด หน้าต่าง และ animation โครงหน้าบนคอมตรงกับ Figma อยู่แล้ว ปัญหาส่วนใหญ่อยู่ที่มือถือ จังหวะเปลี่ยนหน้า และ feedback

## 2. ปัญหาที่พบ

| # | ปัญหา | ที่ |
|---|---|---|
| 1 | จอดับแล้วสว่างใหม่ทุกข้อ ทั้งที่อยู่ในแผงเดิม | PRE, POST, REVIEW, L01–L05, WRAP |
| 2 | Toast "เกือบแล้ว!" และการ์ดสายเรียกเข้าไถลจากด้านข้าง เพราะ animation ทับค่าที่ใช้จัดกึ่งกลาง | L01–L05, F01–F03, P3 |
| 3 | จานใหญ่ดันวัตถุดิบตกจอ และตัวหนังสือบนการ์ดเล็กถึง 6.8px | F01, F02, G2_FREE มือถือ |
| 4 | ป้ายฉายาหายไปบนมือถือ | RESULT |
| 5 | คำไทยถูกตัดกลางคำ ("ห / มวย", "แนว / นอน") | C2, S3 มือถือ |
| 6 | ตัวเลือกบางข้อชิดซ้าย บางข้ออยู่กลาง | แบบทดสอบ มือถือ |
| 7 | รายการข้อมูลสถานที่ต่อกันเป็นบรรทัดเดียว | หน้าสถานที่ มือถือ |
| 8 | โฟกัสจากคีย์บอร์ดหน้าตาเหมือน hover และหลุดหายเมื่อเปลี่ยนหน้า | ทั้งเส้นเรื่อง |
| 9 | hover ค้างหลังแตะบนจอสัมผัส | ทั้งเส้นเรื่อง |
| 10 | จอว่างหรือข้อความเปล่าระหว่างโหลด ปุ่มเข้าสู่ระบบขึ้น "Please wait…" | เข้าเว็บ, เข้าสู่ระบบ |
| 11 | หน้าลืมรหัสผ่าน ยืนยันอีเมล และข้อความผิดพลาดเป็นภาษาอังกฤษ และอีเมลหายเมื่อใส่รหัสผิด | บัญชี |
| 12 | ปุ่ม "ยังไม่ปลดล็อก" ดูหม่นเหมือนปุ่มเสีย | การเดินทาง |
| 13 | หน้า `/research` ไม่มีระยะห่างและลิงก์เยื้อง | /research |
| 14 | พื้นที่แตะเล็ก: เส้นเวลาวิดีโอ 16px จุดเลื่อนตอน 8px คำจีน 18–24px | มือถือ |
| 15 | hover และ press มีหลายชุดแข่งกัน และใส่เวลาเป็นตัวเลขเอง 0.19–0.26s | CSS หลายไฟล์ |

## 3. สิ่งที่ปรับ

- **เปลี่ยนข้อในแผงเดิม**: แผงและฉากอยู่กับที่ เฉพาะโจทย์และตัวเลือกเลื่อนเข้า จุดบอกข้อเด้งลงตำแหน่งครั้งเดียว
- **Feedback**: toast ลงจากขอบบนแล้วนิ่ง คำใบ้เลื่อนขึ้นตาม เครื่องหมายถูกลงตำแหน่งครั้งเดียว ปุ่มค่อย ๆ สว่างเมื่อกดได้
- **ปุ่มและการ์ด**: ใช้ขอบทองจาก Figma ชุดเดียว โฟกัสคีย์บอร์ดมีเส้นครีมเพิ่ม hover ทำงานเฉพาะเครื่องที่มีเมาส์
- **รอโหลด**: จุดสามจุดขึ้นหลัง 300ms ปุ่มที่รอผลคงขนาดเดิม
- **บัญชี**: ข้อความเป็นภาษาไทยที่ชั้นแสดงผล และอีเมลคงอยู่เมื่อใส่รหัสผิด ไม่ได้แก้ระบบเข้าสู่ระบบ
- **มือถือ**: แก้ข้อ 3–7 และ 14
- **คีย์บอร์ด**: เปลี่ยนหน้าแล้วโฟกัสย้ายไปหน้าใหม่
- **โทเคน**: เพิ่ม `--dur-exit`, `--ease-settle`, `--state-hover`, `--state-press` และให้ hover ทุกหน้าใช้ `--dur-button` ดู `ANIMATION_GUIDELINES.md`

ไม่ได้แตะ: ลำดับเรื่อง วิดีโอ ซับไตเติล กลไกมินิเกม การให้คะแนน การบันทึกคำตอบ Supabase ข้อความจีนและพินอิน ภาพจาก Figma

## 4. ไฟล์ที่แก้

- `docs/ANIMATION_GUIDELINES.md`
- `src/app/base.css`
- `src/app/breakfast.css`
- `src/app/figma-kit.css`
- `src/app/final.css`
- `src/app/home.css`
- `src/app/journey.css`
- `src/app/motion.css`
- `src/app/play-flow.css`
- `src/app/prayer.css`
- `src/app/research/page.tsx`
- `src/app/tokens.css`
- `src/app/watch.css`
- `src/components/auth/AuthForm.tsx`
- `src/components/auth/AuthPanel.tsx`
- `src/components/auth/auth.module.css`
- `src/components/layout/PlayerSession.tsx`
- `src/components/ui/Modal.tsx`
- `src/features/final/FinalFlow.tsx`
- `src/features/final/Step.tsx`
- `src/lib/motion.ts`
- `tests/auth.spec.ts`
- `docs/UI_UX_AUDIT.md`
- `src/components/auth/auth-copy.ts`
- `src/components/ui/Loading.tsx`

## 5. ตัวอย่างอ้างอิงจาก Open UI

ดูลำดับภาพ 12 เฟรมต่อคลิป พร้อมคำอธิบายใน DESIGN.md ของแต่ละรหัส

| Interaction | รหัสอ้างอิง | สิ่งที่นำมาปรับใช้ |
|---|---|---|
| เปลี่ยนข้อ / ขั้นตอน | [0234 Babbel quiz · 1155399520](https://github.com/21ar/open-ui/blob/main/guides/references/1155399520/DESIGN.md)<br>[1100 Bevel continue · 1912445398](https://github.com/21ar/open-ui/blob/main/guides/references/1912445398/DESIGN.md)<br>[1427 Duolingo stepper · 1488237605](https://github.com/21ar/open-ui/blob/main/guides/references/1488237605/DESIGN.md)<br>[1897 Adidas stepper · 1333912452](https://github.com/21ar/open-ui/blob/main/guides/references/1333912452/DESIGN.md) | แผงและแถบความคืบหน้าอยู่กับที่ เนื้อหาเท่านั้นที่เปลี่ยน |
| Toast และคำตอบผิด | [1127 Numo toast · 1948942812](https://github.com/21ar/open-ui/blob/main/guides/references/1948942812/DESIGN.md)<br>[1864 Duolingo toast · 1564132383](https://github.com/21ar/open-ui/blob/main/guides/references/1564132383/DESIGN.md)<br>[1347 Duolingo incorrect · 1013467536](https://github.com/21ar/open-ui/blob/main/guides/references/1013467536/DESIGN.md)<br>[1889 Elevate wrong · 1630284011](https://github.com/21ar/open-ui/blob/main/guides/references/1630284011/DESIGN.md) | feedback มาจากขอบของมันแล้วนิ่ง พร้อมปุ่มลองใหม่ |
| เลือกถูก / ปุ่มพร้อมกด | [1890 Elevate correct · 1708496120](https://github.com/21ar/open-ui/blob/main/guides/references/1708496120/DESIGN.md)<br>[0687 Duolingo drag · 1893192386](https://github.com/21ar/open-ui/blob/main/guides/references/1893192386/DESIGN.md)<br>[1238 Family password · 1024169388](https://github.com/21ar/open-ui/blob/main/guides/references/1024169388/DESIGN.md) | จุดบอกข้อขยับครั้งเดียว ปุ่มเปลี่ยนสถานะเมื่อคำตอบครบ |
| ปุ่มรอผลและผิดพลาด | [0823 CRED loading · 1064151540](https://github.com/21ar/open-ui/blob/main/guides/references/1064151540/DESIGN.md)<br>[2187 Plasma error · 1349471702](https://github.com/21ar/open-ui/blob/main/guides/references/1349471702/DESIGN.md) | ปุ่มคงขนาด ใช้จุดแทนข้อความ |

ดูแล้วแต่ไม่ได้นำมาใช้ เพราะ animation เดิมของเว็บทำงานดีอยู่: 0046 Must, 0461 Agora (หน้าต่างรายละเอียดตอน), 1356 Family, 1910 JioHotstar (แท็บและการ์ดเลื่อน), 0482 SoundCloud (เปิดหน้าเข้าสู่ระบบ), 0687 Duolingo ส่วนการลาก (เกมเรียงคำ)

## 6. ผลทดสอบ

| รายการ | ผล |
|---|---|
| `next build`, `tsc`, `eslint` | ผ่าน |
| Unit test | ผ่าน 57/57 |
| ทดสอบด้วยเบราว์เซอร์ (เล่นครบเรื่อง ทุกทางเลือก มินิเกม มือถือ บัญชี) | ผ่าน 12/12 |
| เปิดทุกหน้า 4 ขนาดบน production build | ไม่มีหน้าล้นแนวนอน ไม่มี JavaScript error (แก้ตัวหนังสือ G1, การตัดคำ C1–C3 และป้าย RESULT หลังรอบนี้ แล้วเปิดตรวจเฉพาะหน้าที่เกี่ยวข้องอีกครั้ง) |

ทดสอบกับฐานข้อมูลจำลอง ไม่ได้แตะข้อมูลจริง ทดสอบใน Chrome เท่านั้น แก้ข้อความที่คาดหวังใน `tests/auth.spec.ts` ให้ตรงกับภาษาไทย ไม่ได้ลดการตรวจ

## 7. สิ่งที่ยังเหลือ

- ตอนเปิดทุกหน้าพร้อมกันหลายจอ REVIEW1 และ X2 โหลดไม่ทัน 30 วินาทีอย่างละครั้ง เปิดซ้ำในขนาดเดียวกันหลังจากนั้นสำเร็จทุกครั้ง (หน้าละ 3 ครั้ง) ยังไม่ทราบสาเหตุ
- ทุกหน้าหลังเข้าสู่ระบบมี console error 503 หนึ่งรายการ มีมาก่อนแก้ คาดว่าเพราะฐานข้อมูลจำลองไม่มีส่วนงานวิจัย ยังไม่ได้ยืนยันกับฐานข้อมูลจริง
- หน้าต่าง "เสียงและคำบรรยาย" ของเครื่องเล่นเดิมเพิ่ม animation ตอนปิด ไม่มีชุดทดสอบครอบคลุม
- `/research` ยังเป็นภาษาอังกฤษ เพราะเกี่ยวกับข้อความยินยอมของงานวิจัย ต้องให้เจ้าของงานกำหนดคำ
- ซับไตเติลบนมือถือยังตัดคำ "หมวย" กลางคำบางบรรทัด เพราะห้ามแก้ซับไตเติล
- ตัวหนังสือบางจุดยังเล็กกว่า 12px ตามขนาดใน Figma เช่น รหัสตอนบนหน้าแรก และตัวหนังสือในบัตรนักเดินทาง
