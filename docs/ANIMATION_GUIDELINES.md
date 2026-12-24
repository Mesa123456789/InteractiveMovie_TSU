# Animation Guidelines

เอกสารนี้กำหนดว่าองค์ประกอบแต่ละแบบเคลื่อนไหวอย่างไรและเพราะอะไร ค่าทั้งหมดมาจากแหล่งกลางสองไฟล์ที่ต้องตรงกันเสมอ

- CSS: `src/app/motion.css` (custom properties `--dur-*`, `--ease-*`, `--stagger` และ keyframes ทั้งหมด)
- JS: `src/lib/motion.ts` (`timing`, `ease`, `cinemaEase`, `travelEase`, `spring`, `cardHover`, `prefersReducedMotion()` (ใช้เฉพาะหยุด halo ที่วนไม่จบ))

> สถานะ: ระบบนี้ออกแบบจากบริบทของเกมและโค้ดปัจจุบัน ยังไม่ได้เทียบกับ Prototype/Smart Animate ใน Figma เพราะยังไม่มี Figma เชื่อมต่อ เมื่อได้ Figma แล้วให้ปรับ Duration/Easing ในสองไฟล์ด้านบนให้ตรงกับ Prototype

## Library ที่ใช้ (มีอยู่แล้วในโปรเจกต์ ไม่ได้ติดตั้งเพิ่ม)

| Library | ใช้กับ | เหตุผล |
|---|---|---|
| CSS keyframes/transitions | Page transition, Final flow ทั้งหมด, hover, light sweep, unlock reveal | เบาที่สุด ไม่ต้อง re-render React, ปิดได้ทั้งหมดด้วย media query เดียว |
| Motion (`motion/react`) | Episode card hover/tap, Episode detail dialog, Player controls, Choice, Mini-game feedback | ต้องการ `AnimatePresence` (exit animation) และ spring ที่ผูกกับ state |
| GSAP + `@gsap/react` | Episode rail reveal, Choice timeline, Blessing reveal | Timeline หลายขั้นที่ต้องควบคุมลำดับและ reverse ได้ |
| tsParticles | ละอองแสงตอนขอพร | มีอยู่แล้ว ใช้เฉพาะช่วง flash |

## Tokens

| Token | ค่า | ใช้กับ |
|---|---|---|
| `--dur-feedback` / `timing.feedback` | 150ms | กด, toggle, เลือก |
| `--dur-ui` / `timing.ui` | 280ms | hover, controls, entrance ของตัวเลือก |
| `--dur-panel` / `timing.panel` | 460ms | panel, dialog, page fade, staggered content |
| `--dur-cinema` / `timing.cinema` | 880ms | ฉากรางวัล, การ์ดปรากฏ |
| `--dur-button` / `duration.button` | 200ms | hover, focus, กด, เปิดใช้/ปิดใช้ ของปุ่มและการ์ดทุกแบบ |
| `--dur-card` / `duration.card` | 320ms | เนื้อหาใหม่ในแผงเดิม, toast, เครื่องหมายถูก |
| `--dur-exit` / `duration.exit` | 180ms | หน้าต่างปิด (ออกเร็วกว่าเข้าเสมอ) |
| `--ease-settle` | cubic-bezier(.3,1.3,.5,1) | feedback ที่ลงตำแหน่งแล้วนิ่ง: toast, เครื่องหมายถูก, จุดบอกข้อ |
| `--ease-out` / `ease` | cubic-bezier(.22,1,.36,1) | สิ่งที่เข้ามา (ช้าลงตอนจบ) |
| `--ease-in-out` | cubic-bezier(.65,0,.35,1) | แสงกวาด (light sweep) |
| `--ease-cinema` / `cinemaEase` | cubic-bezier(.35,0,.25,1) | page/scene fade |
| `--stagger` | 60ms | ระยะห่างการเรียงเข้า |

## แต่ละ Component

| Component | Animation | ไฟล์ | เหตุผล |
|---|---|---|---|
| Page transition | Cinematic fade, opacity อย่างเดียว 460ms | `motion.css` `.page-enter` | ไม่ขยับ layout และไม่รบกวนวิดีโอ |
| Final flow screen | Fade ทั้งฉาก แล้วเนื้อหาไหลขึ้นตามลำดับการอ่าน (stagger 60ms, สูงสุด 4 ขั้น) | `.ff-stage > *` | เดิมทุกชิ้นขึ้นพร้อมกันแบบเดียวกัน |
| Dialogue / narration | Soft reveal, opacity อย่างเดียว | `.ff-dialog`, `.ff-speech`, `.ff-film p` | ข้อความต้องอ่านได้ทันที ไม่ขยับ |
| Interactive choice | Staggered entrance ทีละตัวเลือก 40ms | `.ff-quiz/.ff-choice/... > .ff-paper` | กดได้ตลอดเวลา ไม่มี pointer-events ปิด |
| Selected choice | Pulse scale 1.035 หนึ่งครั้ง บนสีที่เลือกเดิม | `.ff-paper[aria-pressed=true]` | ยืนยันการเลือกโดยไม่เปลี่ยน layout |
| Incorrect answer | Nudge แนวนอน 360ms ครั้งเดียว บนกล่อง hint | `.ff-hint:has(strong)` | Subtle ไม่ใช้สีแดงกระพริบ |
| Correct answer (sentence game) | Success emblem scale-in (เดิม) | `SentenceGame.tsx` | คงไว้ |
| Reward / completion | Fade ช้าระดับ cinema | `.ff-glow > *` | ฉากรางวัลต้องรู้สึกพิเศษกว่าหน้าปกติ |
| Traveler card | Reveal จากตรงกลาง (scale .9 → 1) + แสงทองกวาดหนึ่งครั้ง, hover scale 1.015 + glow | `.ff-card` | แทนระบบพลิกการ์ดที่ถูกยกเลิก |
| Episode card | Staggered reveal (GSAP เดิม), hover scale 1.03 + glow ทอง, tap 0.98 | `Home.tsx`, `useEpisodeReveal.ts`, `motion.css` | ตามตารางในสเปก |
| Episode unlock | แสงกวาด + กรอบทองเรืองครั้งเดียว สำหรับตอนที่ปลดล็อกใหม่นับจากการเข้าหน้าหลักครั้งก่อน | `Home.tsx` (`data-just-unlocked`), `motion.css` | จำเฉพาะใน localStorage `tsu-seen-unlocked:<player>` เป็น UI memory ไม่ใช่ progress |
| Blessing card | Flash ทอง + การ์ดขยายจากกลาง (GSAP เดิม) + แสงทองกวาดหลังการ์ดนิ่ง | `PrayerGame.tsx`, `motion.css` | ไม่มีการพลิก ตามสเปก |
| Movie controls | Fade 260ms (เดิม) | `PlayerControls.tsx` | คงไว้ ไม่บังวิดีโอ |
| Episode detail | Slide-up + blur scrim (เดิม) | `EpisodeDetail.tsx` | คงไว้ |
| Loading | จุดสามจุด + ข้อความ ขึ้นหลังรอ 300ms (`ui/Loading.tsx`) ปุ่มที่รอผลใช้จุดชุดเดียวกันและคงขนาดปุ่ม | `motion.css` `.loading-state`, `.action-pending` | โหลดเร็วจะไม่กะพริบ จุดวนซ้ำได้เพราะบอกว่ากำลังทำงาน |
| ข้อถัดไปในแผงเดิม (PRE, POST, REVIEW, L01–L05, WRAP) | แผงและฉากอยู่กับที่ เฉพาะโจทย์และตัวเลือกเลื่อนเข้าจากขวา 28px | `FinalFlow.tsx` `data-same-panel`, `play-flow.css` | เดิมทั้งจอดับแล้วสว่างใหม่ทุกข้อ |
| Toast และสายเรียกเข้า | เลื่อนลงจากขอบบนแล้วนิ่ง | `play-flow.css` `drop-in` | ใช้ `transform` เพราะ `translate` ใช้จัดกึ่งกลางอยู่ |
| Hover / focus / กด | ขอบทองจาก Figma ชุดเดียว (`--state-hover`, `--state-press`) โฟกัสจากคีย์บอร์ดมีเส้นครีมเพิ่ม | `figma-kit.css` | hover ทำงานเฉพาะอุปกรณ์ที่มีเมาส์ |

## Reduced motion (นโยบาย 18 ธ.ค. 2026)

อนิเมชั่นของเว็บเป็นส่วนหนึ่งของการเล่าเรื่อง จึง**เล่นเต็มทุกกรณี** แม้ระบบปฏิบัติการจะเปิด "ลดการเคลื่อนไหว" อยู่

เหตุผล: เครื่อง Windows ที่ใช้ทดสอบปิด Settings › Accessibility › Visual effects › Animation effects ไว้ ทำให้เบราว์เซอร์รายงาน `prefers-reduced-motion: reduce` และอนิเมชั่นทั้งเว็บหายไปหลังเพิ่มการรองรับ reduced motion เมื่อ 17 ธ.ค. จึงย้อนกลับ

- Motion: `MotionConfig reducedMotion="never"` (`components/layout/Providers.tsx`)
- CSS: ไม่มีบล็อกตัดอนิเมชั่นใน `motion.css` เหลือแค่ปิด hover scale ของบัตรนักเดินทาง
- GSAP: Episode rail และ flash ของการ์ดพรเล่นปกติ
- ข้อยกเว้นเดียว: แสง halo ของการ์ดพรที่วนไม่จบจะหยุดเมื่อ reduced motion (`PrayerGame.tsx`)
- e2e `position animations run automatically under no-preference / reduce` ยืนยันว่าอนิเมชั่นเล่นทั้งสองโหมด

## กฎสำหรับเพิ่ม Animation ใหม่

1. ใช้ token จาก `motion.css`/`motion.ts` เท่านั้น ห้ามใส่ตัวเลขเอง
2. Animate แค่ `opacity`, `transform`/`translate`/`scale` เพื่อไม่ให้เกิด layout reflow
3. ห้ามปิดการกดปุ่มระหว่าง entrance ยกเว้นกรณีที่ต้องรอผลจริง (เช่น ขอพร)
4. GSAP ต้องอยู่ใน `useGSAP({ scope })` หรือ `gsap.context()` และ revert ตอน unmount เพื่อกัน memory leak; Motion ใช้ `AnimatePresence` สำหรับ exit
5. Animation วนซ้ำ (infinite) ห้ามใช้ยกเว้นแสง ambient และควรหยุดเมื่อ reduced motion
6. อย่าใส่ Animation ทับบริเวณวิดีโอขณะเล่น

## Story clip (ฉากหนังในเส้นทางภารกิจ)

`features/final/StoryClip.tsx` เล่นช็อตจริงจาก `data/scenes` ตามแผนที่ใน `features/final/clips.ts` ภาพเปลี่ยนด้วย `AnimatePresence` ตาม transition ของช็อต (cut / dissolve 0.34s / fade 0.6s) ซับไตเติลจางเข้า-ออก 0.2s นาฬิกาใช้ `requestAnimationFrame` และยกเลิกใน cleanup ของ effect ส่วนเสียงพูดจีนจะยกเลิก (`speechSynthesis.cancel`) เมื่อออกจากช็อต
