# Implementation Report

22 ธ.ค. 2026 · Branch `claude/project-thread-5nkqar`

**สถานะ: เขียนโค้ดแล้ว ยังไม่ได้ Build และยังไม่ได้ทดสอบในเว็บจริง** เครื่องนี้ไม่มี Node.js และ package ของโครงการ จึงยังไม่ถือว่าหน้าใดเสร็จ

## ตัวเลข

| รายการ | จำนวน |
|---|---|
| หน้าจอ Final UI ที่อ่าน | 102 หน้าจอหลัก + วิธีเล่น 4 + เกมห่อ v3 8 เฟรม + ชุดประกอบอีก 4 กลุ่ม |
| Asset ที่ Export รอบนี้ | 77 (WebP 64, SVG 13) |
| Asset ที่ใช้บนเว็บ | 70 |
| Export แล้วแต่ยังไม่ใช้ | 7: dragon, knife, chop-burst, speaker-jade, corner-cloud, corner-lattice, corner-ruyi |
| หน้าใหม่ | 4 (T01–T04) รวมเป็น 106 หน้าใน state machine |
| Component ใหม่ | `GoldCorners`, `Tutorial` |
| Component ที่เขียนใหม่ | `Wrap` |
| Component ที่แก้ | `FinalFlow`, `Temple`, `HomeDecorations` |

รายชื่อทั้งหมดอยู่ใน `ASSET_MANIFEST.json`

## ภาพต้นฉบับที่ไม่ได้เพิ่มไฟล์

- วัตถุดิบก่อนหั่น 8 ภาพ มีอยู่แล้วที่ `public/final/27–34.webp`
- ภาพนิ่งจากหนังและพื้นหลังบัตร มีอยู่แล้วใน `public/final` และ `public/figma`
- ภาพใน Archive Kit v3 ซึ่ง Figma ระบุว่าเป็นแบบก่อนแก้

ไม่มีภาพใดที่ Export ไม่ได้

## สิ่งที่เปลี่ยนในเส้นทาง

1. เพิ่มหน้าวิธีเล่นก่อน D1, L01, E1 และ F01 ข้ามได้ ไม่คิดคะแนน
2. เกมห่อเกี๊ยวเปลี่ยนเป็นลาก พับ จีบ กดค้าง และผ่า ใช้คีย์บอร์ดได้
3. ลำดับอื่น คะแนน เฉลย และ Schema ฐานข้อมูลไม่เปลี่ยน

## ผลตรวจ

| การตรวจ | ผล |
|---|---|
| ไฟล์ภาพเปิดได้ใน Chrome | ผ่าน ทุกไฟล์ `.webp` และ `.svg` ใน `public/figma` |
| `ASSET_MANIFEST.json` อ่านได้ และทุก path มีไฟล์จริง | ผ่าน 77/77 |
| หน้าจำลอง HTML นิ่งกับ CSS จริง ที่ 1440 px | ดูแล้ว T01–T03, WRAP1–5, PRE1, ตั๋วชิชาไห่, D1, แถบช่วยภารกิจ และเลเยอร์หน้าหลัก |
| หน้าจำลองที่ 500 px | ดูแล้ว WRAP1, T03, PRE1 |
| TypeScript, ESLint, Vitest, Playwright, Build | **ยังไม่ได้รัน** |
| การเล่นจริง เสียง การบันทึก เล่นซ้ำ ออกแล้วเล่นต่อ console error | **ยังไม่ได้ทดสอบ** |

หน้าจำลองช่วยให้พบและแก้แล้ว 4 จุด: พื้นดำหลังกรอบมุม พื้นดำหลังลายเส้นบนหน้าตั๋ว ไส้เกี๊ยวเล็กเกินไป และเมฆทับหน้าหมวย ภาพอยู่ใน `docs/figma/preview/` เป็น HTML จำลอง ไม่ใช่ภาพจากเว็บจริง ฟอนต์จึงไม่ตรง ภาพก่อนแก้ของบางหน้าอยู่ใน `docs/audit/`

แก้ชุดทดสอบให้ตรงกับหน้าใหม่แล้ว (`tests/final.test.ts`, `telemetry.test.ts`, `wrap.test.ts`, `final.spec.ts`) แต่ยังไม่ได้รัน

## ยังไม่ตรงหรือยังค้าง

- ต้องยืนยันการแทนเกม `wrap-2` ด้วย `wrap-3` เพราะข้อมูลการตัดสินใจตอนห่อจะไม่ถูกเก็บอีก รายละเอียดใน `DESIGN_CONFLICTS.md`
- ไส้ผสมนอก 6 สูตรไม่มีภาพใน Figma จึงแสดงแป้งกับวัตถุดิบที่ผู้เล่นเลือก
- ภาพ Screenshot ก่อนและหลังจากเว็บจริงครบทุกกลุ่ม รอ Build
- แท็บเบราว์เซอร์ที่เปิดโค้ดเก่าค้างไว้ต้องโหลดใหม่หลัง deploy จึงจะรู้จักหน้า T01–T04

## ไฟล์ที่เปลี่ยน

`src/features/final/{Wrap,FinalFlow,Temple,Tutorial}.tsx`, `src/features/final/{content,telemetry,wrap-legacy}.ts`, `src/data/figma-art.ts`, `src/components/ui/GoldCorners.tsx`, `src/components/home/HomeDecorations.tsx`, `src/app/{figma-kit,globals,scenes,home,final}.css`, `tests/*` 4 ไฟล์, `docs/*`, `public/figma/*`
