# Final UI Inventory

แหล่งอ้างอิงคือ Figma ไฟล์ `5HEQRAR5ZINAaKBDpUQiov` Section **Final UI** (`894:3739`) อ่านครบ 7 กลุ่ม 13,283 layer เมื่อ 22 ธ.ค. 2026 Node ID ทุกตัวอ่านจาก Figma โดยตรง

**วิธีอ่านสถานะ** คอลัมน์ "ก่อนแก้" คือผลเทียบโค้ดเดิมกับ Figma ส่วน "Implementation Status" คือสถานะปัจจุบัน ทุกหน้าเป็น `NEEDS REVIEW` เพราะโค้ดใหม่ยังไม่ผ่าน Build และยังไม่ได้เปิดเว็บจริงดู (เครื่องยังไม่มี Node.js) จะเปลี่ยนเป็น `MATCHED` ได้หลังตรวจใน Browser เท่านั้น

ลำดับก่อนและหลังมาจากเส้นเชื่อม 76 เส้นและโน้ต "ไปต่อ" ใน Figma บอร์ดนี้ไม่มี prototype interaction เลย การแยก Episode เป็นข้อสรุปจาก `src/features/final/episodes.ts` ไม่ได้ระบุใน Figma (inferred) ตำแหน่งแทรก T01–T04 ก็เป็นข้อสรุปจากชื่อหน้าวิธีเล่น (inferred)

## 1. หน้าจอในการเล่น (102 หน้าจอหลัก + วิธีเล่น 4 หน้า)

| Figma Frame | Node ID | Screen Type | Episode | Scene | Content | Required Assets | Interaction | Previous Screen | Next Screen | Existing Web Component | ก่อนแก้ | Implementation Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 763:2488 | บัญชี | ก่อนเริ่มเรื่อง | - | เข้าสู่ระบบ | ภาพค้างเดิม + กรอบทอง | เข้าสู่ระบบ สมัคร กู้รหัส | - | S2 | AuthExperience.tsx | NEEDS REVIEW | NEEDS REVIEW |
| S2 | 763:2528 | หน้าหลัก | ก่อนเริ่มเรื่อง | - | หน้าเส้นทางและดูต่อ | ชายคา โคมไฟ เส้นขอบฟ้า เมฆ น้ำ | เล่นต่อ เลือกตอน | S1 | S3 | Home.tsx + HomeDecorations.tsx | PARTIAL | NEEDS REVIEW |
| S3 | 763:2701 | เตรียมพร้อม | ก่อนเริ่มเรื่อง | - | เตรียมจอและเสียง | journey-memory | ตรวจจอและเสียง เริ่ม | S2 | PRE1 | FinalFlow (S3) | PARTIAL | NEEDS REVIEW |
| PRE1 | 763:2234 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 1 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | S3 | PRE2 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE2 | 763:2361 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 2 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE1 | PRE3 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE3 | 763:2747 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 3 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE2 | PRE4 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE4 | 763:2874 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 4 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE3 | PRE5 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE5 | 763:3001 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 5 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE4 | PRE6 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE6 | 763:3128 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 6 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE5 | PRE7 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE7 | 763:3255 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 7 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE6 | PRE8 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE8 | 763:3382 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 8 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE7 | PRE9 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE9 | 763:3509 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 9 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE8 | PRE10 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| PRE10 | 763:4651 | แบบทดสอบก่อนเดินทาง | ก่อนเริ่มเรื่อง | - | ก่อนเดินทาง ข้อ 10 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | PRE9 | S5 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| S5 | 763:4778 | รางวัลฉายา | ก่อนเริ่มเรื่อง | - | รับฉายาประจำทริป | journey-memory | เลือกและเก็บฉายา | PRE10 | S6 | TitleReward.tsx | PARTIAL | NEEDS REVIEW |
| S6 | 763:4833 | บัตรนักเดินทาง Lv.1 | ก่อนเริ่มเรื่อง | - | รับบัตร Lv.1 | journey-memory | เริ่มตอน 1 | S5 | P1 | Card.tsx | PARTIAL | NEEDS REVIEW |
| P1 | 763:4927 | วิดีโอ | EP1–2 | ร้านมื้อเช้า | เปิดคลิปร้านอาหาร | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | S6 | C1 | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| C1 | 763:4962 | ทางเลือกเรื่อง | EP1–2 | ร้านมื้อเช้า | เลือกมื้อเช้า | ภาพทางเลือก ลายเส้น | เลือก 1 ใน 2 | P1 | P1A หรือ P1B | FinalFlow (choice) | PARTIAL | NEEDS REVIEW |
| P1A | 763:4988 | วิดีโอ | EP3 | ร้านมื้อเช้า | คลิปชิมตามแบบคนปักกิ่ง | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | C1 | ST1 | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| P1B | 763:5023 | วิดีโอ | EP3 | ร้านมื้อเช้า | คลิปลองอาหารอีกชุด | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | C1 | ST1 | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| ST1 | 763:5058 | บทพูดหมวย | EP3 | ร้านมื้อเช้า | หมวยอยากลองสั่งเอง | ลายเส้นประจำฉาก | แตะประโยคเพื่อฟัง | P1A, P1B | T01 | FinalFlow (dialog) | PARTIAL | NEEDS REVIEW |
| T01 | 852:3740 | วิธีเล่น | EP3 | ร้านมื้อเช้า | เลือกอาหารและจำนวน | ภาพสาธิต ไอคอนท่าทาง ลายเส้น | ข้าม หรือ เริ่มเล่น ไม่คิดคะแนน | ST1 | D1 | Tutorial.tsx | MISSING | NEEDS REVIEW |
| D1 | 763:5092 | ลองเลือกจำนวน | EP3 | ร้านมื้อเช้า | เลือกจำนวนปาท่องโก๋ | youtiao-1/2/3 | แตะเลือก 1–3 แท่ง ฟังเสียง | T01 | K_LANG | FinalFlow (D1) | OUTDATED | NEEDS REVIEW |
| K_LANG | 763:5179 | ความรู้ | EP3 | ร้านมื้อเช้า | เกร็ดภาษาก่อนช่วยสั่ง | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | D1 | T02 | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| T02 | 852:3822 | วิธีเล่น | EP3 | ร้านมื้อเช้า | เรียงประโยคภาษาจีน | ภาพสาธิต ไอคอนท่าทาง ลายเส้น | ข้าม หรือ เริ่มเล่น ไม่คิดคะแนน | K_LANG | L01 | Tutorial.tsx | MISSING | NEEDS REVIEW |
| L01 | 763:3636 | ภารกิจภาษา | EP3 | ร้านมื้อเช้า | ทักทายเถ้าแก่ตอนเช้า | ลายเส้น speaker-gold hint | ลากคำเรียงประโยค ฟังตัวอย่าง ขอคำใบ้ | T02 | L02 (ผิด: D3) | WordOrder.tsx | PARTIAL | NEEDS REVIEW |
| L02 | 763:3799 | ภารกิจภาษา | EP3 | ร้านมื้อเช้า | สั่งปาท่องโก๋หนึ่งแท่ง | ลายเส้น speaker-gold hint | ลากคำเรียงประโยค ฟังตัวอย่าง ขอคำใบ้ | L01 | L03 (ผิด: D3) | WordOrder.tsx | PARTIAL | NEEDS REVIEW |
| L03 | 763:3962 | ภารกิจภาษา | EP3 | ร้านมื้อเช้า | เปลี่ยนเป็นสองแท่ง | ลายเส้น speaker-gold hint | ลากคำเรียงประโยค ฟังตัวอย่าง ขอคำใบ้ | L02 | D5 (ผิด: D3) | WordOrder.tsx | PARTIAL | NEEDS REVIEW |
| D3 | 763:4125 | คำใบ้และลองใหม่ | EP3 | ร้านมื้อเช้า | ตอบยังไม่ตรง เปิดคำใบ้และลองใหม่ | - | ลองใหม่ | L01–L05 | กลับข้อเดิม | FinalFlow (help) | NEEDS REVIEW | NEEDS REVIEW |
| D5 | 763:4210 | รับตรา 言 Lv.2 | EP3 | ร้านมื้อเช้า | รับตรา 言 และบัตร Lv.2 | language-scroll | เก็บและดูต่อ | L03 | P2 | CompletionScreen.tsx | PARTIAL | NEEDS REVIEW |
| P2 | 763:4398 | วิดีโอ | EP3 | วัดลามะ | คลิปมาถึงวัดลามะ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | D5 | K5 | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| K5 | 763:4433 | ความรู้ | EP3 | วัดลามะ | เกร็ดวัดลามะก่อนขอพร | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | P2 | K_SOC | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| K_SOC | 763:4511 | ความรู้ | EP3 | วัดลามะ | เกร็ดการเข้าร่วมและเคารพผู้อื่น | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | K5 | ST2 | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| ST2 | 763:4589 | บทพูดหมวย | EP3 | วัดลามะ | หมวยอยากฝากความหวัง | ลายเส้นประจำฉาก | แตะประโยคเพื่อฟัง | K_SOC | V01 | FinalFlow (dialog) | PARTIAL | NEEDS REVIEW |
| V01 | 763:4623 | ภารกิจมารยาท | EP3 | วัดลามะ | ไม่แน่ใจวิธีปฏิบัติ ควรทำอย่างไร | lama-temple | เลือกคำตอบ ผิดมีเหตุผลและลองใหม่ | ST2 | V02 | FinalFlow (choice) | PARTIAL | NEEDS REVIEW |
| V02 | 764:4593 | ภารกิจมารยาท | EP3 | วัดลามะ | เพื่อนไม่อยากเขียนพร | lama-temple | เลือกคำตอบ ผิดมีเหตุผลและลองใหม่ | V01 | T03 | FinalFlow (choice) | PARTIAL | NEEDS REVIEW |
| T03 | 852:3914 | วิธีเล่น | EP3 | วัดลามะ | ขอพรและหมุนกงล้อ | ภาพสาธิต ไอคอนท่าทาง ลายเส้น | ข้าม หรือ เริ่มเล่น ไม่คิดคะแนน | V02 | E1 | Tutorial.tsx | MISSING | NEEDS REVIEW |
| E1 | 764:4621 | เลือกหมวดพร | EP3 | วัดลามะ | เลือกหมวดพร | ป้ายพร lama-temple | แตะป้ายพร | T03 | E2 หรือ E3 (เก็บไว้ในใจ) | Temple.tsx | PARTIAL | NEEDS REVIEW |
| E2 | 764:4809 | เขียนพร | EP3 | วัดลามะ | เขียนพรหรือเก็บเป็นส่วนตัว | lama-temple | พิมพ์หรือเก็บเป็นส่วนตัว | E1 | E3 | FinalFlow (E2) | PARTIAL | NEEDS REVIEW |
| E3 | 764:4897 | หมุนกงล้อ | EP3 | วัดลามะ | แตะค้างหมุนกงล้อ | กรอบทอง | กดค้าง | E1, E2 | P2_CONT | Temple.tsx | PARTIAL | NEEDS REVIEW |
| P2_CONT | 764:4962 | วิดีโอ | EP3 | วัดลามะ | คลิปหมวยหมุนกงล้อและออกจากวัด | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | E3 | E5 | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| E5 | 764:4997 | รับตรา 愿 Lv.3 | EP3 | วัดลามะ | รับตรา 愿 และบัตร Lv.3 | lama-temple | เก็บและดูต่อ | P2_CONT | C2 | CompletionScreen.tsx | PARTIAL | NEEDS REVIEW |
| C2 | 764:5270 | ทางเลือกเรื่อง | EP4 | - | เลือกหวังฝูจิงหรือ Summer Palace | ภาพทางเลือก ลายเส้น | เลือก 1 ใน 2 | E5 | WANG_PRE หรือ SUMMER_PRE | FinalFlow (choice) | PARTIAL | NEEDS REVIEW |
| WANG_PRE | 764:5296 | วิดีโอ | EP5 | หวังฝูจิง | คลิปเกริ่น หวังฝูจิง | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | C2 | WANG_K | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| WANG_K | 764:5331 | ความรู้ | EP5 | หวังฝูจิง | หยุดให้ความรู้ · หวังฝูจิง | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | WANG_PRE | WANG_CONT | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| WANG_CONT | 764:5383 | วิดีโอ | EP5 | หวังฝูจิง | ดูคลิปหวังฝูจิงต่อ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | WANG_K | WANG_TICKET | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| WANG_TICKET | 764:3714 | รับตั๋ว | EP5 | หวังฝูจิง | รับตั๋ว หวังฝูจิง | ลายเส้นสถานที่ รูปตั๋ว | เก็บลงบัตร | WANG_CONT | C3 | FinalFlow (ticket) | PARTIAL | NEEDS REVIEW |
| SUMMER_PRE | 764:3745 | วิดีโอ | EP5 | พระราชวังฤดูร้อน | คลิปเกริ่น Summer Palace | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | C2 | SUMMER_K | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| SUMMER_K | 764:3780 | ความรู้ | EP5 | พระราชวังฤดูร้อน | หยุดให้ความรู้ · Summer Palace | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | SUMMER_PRE | SUMMER_CONT | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| SUMMER_CONT | 764:3832 | วิดีโอ | EP5 | พระราชวังฤดูร้อน | ดูคลิปSummer Palaceต่อ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | SUMMER_K | SUMMER_TICKET | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| SUMMER_TICKET | 764:3867 | รับตั๋ว | EP5 | พระราชวังฤดูร้อน | รับตั๋ว Summer Palace | ลายเส้นสถานที่ รูปตั๋ว | เก็บลงบัตร | SUMMER_CONT | C3 | FinalFlow (ticket) | PARTIAL | NEEDS REVIEW |
| C3 | 764:3898 | ทางเลือกเรื่อง | EP5 | - | เลือกหนานหลัวกู่เซี่ยงหรือชิงหัว | ภาพทางเลือก ลายเส้น | เลือก 1 ใน 2 | WANG_TICKET, SUMMER_TICKET | NANLUO_PRE หรือ TSINGHUA_PRE | FinalFlow (choice) | PARTIAL | NEEDS REVIEW |
| NANLUO_PRE | 764:3924 | วิดีโอ | EP6 | หนานหลัวกู่เซี่ยง | คลิปเกริ่น หนานหลัวกู่เซี่ยง | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | C3 | NANLUO_K | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| NANLUO_K | 764:3959 | ความรู้ | EP6 | หนานหลัวกู่เซี่ยง | หยุดให้ความรู้ · หนานหลัวกู่เซี่ยง | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | NANLUO_PRE | NANLUO_CONT | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| NANLUO_CONT | 764:4010 | วิดีโอ | EP6 | หนานหลัวกู่เซี่ยง | ดูคลิปหนานหลัวกู่เซี่ยงต่อ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | NANLUO_K | NANLUO_TICKET | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| NANLUO_TICKET | 764:4045 | รับตั๋ว | EP6 | หนานหลัวกู่เซี่ยง | รับตั๋ว หนานหลัวกู่เซี่ยง | ลายเส้นสถานที่ รูปตั๋ว | เก็บลงบัตร | NANLUO_CONT | SHICHAHAI_PRE | FinalFlow (ticket) | PARTIAL | NEEDS REVIEW |
| TSINGHUA_PRE | 764:4076 | วิดีโอ | EP6 | ชิงหัว | คลิปเกริ่น มหาวิทยาลัยชิงหัว | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | C3 | TSINGHUA_K | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| TSINGHUA_K | 764:4111 | ความรู้ | EP6 | ชิงหัว | หยุดให้ความรู้ · มหาวิทยาลัยชิงหัว | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | TSINGHUA_PRE | TSINGHUA_CONT | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| TSINGHUA_CONT | 764:4162 | วิดีโอ | EP6 | ชิงหัว | ดูคลิปมหาวิทยาลัยชิงหัวต่อ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | TSINGHUA_K | TSINGHUA_TICKET | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| TSINGHUA_TICKET | 764:4197 | รับตั๋ว | EP6 | ชิงหัว | รับตั๋ว มหาวิทยาลัยชิงหัว | ลายเส้นสถานที่ รูปตั๋ว | เก็บลงบัตร | TSINGHUA_CONT | SHICHAHAI_PRE | FinalFlow (ticket) | PARTIAL | NEEDS REVIEW |
| SHICHAHAI_PRE | 764:4228 | วิดีโอ | EP6 | ชิชาไห่ | สองเส้นทางมารวมที่ชิชาไห่ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | NANLUO_TICKET, TSINGHUA_TICKET | SHICHAHAI_K | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| SHICHAHAI_K | 764:4263 | ความรู้ | EP6 | ชิชาไห่ | หยุดให้ความรู้ · ชิชาไห่ | ลายเส้นประจำสถานที่ | กดไปทีละบทสนทนา | SHICHAHAI_PRE | SHICHAHAI_CONT | KnowledgeDialogue.tsx | PARTIAL | NEEDS REVIEW |
| SHICHAHAI_CONT | 764:4314 | วิดีโอ | EP6 | ชิชาไห่ | ดูคลิปชิชาไห่ต่อ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | SHICHAHAI_K | SHICHAHAI_TICKET | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| SHICHAHAI_TICKET | 764:4349 | รับตั๋ว | EP6 | ชิชาไห่ | รับตั๋วชิชาไห่ | ลายเส้นสถานที่ รูปตั๋ว | เก็บลงบัตร | SHICHAHAI_CONT | P3 | FinalFlow (ticket) | PARTIAL | NEEDS REVIEW |
| P3 | 764:4380 | วิดีโอ | EP6 | สายจากแม่ | สายจากแม่ · ฉากอารมณ์ | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | SHICHAHAI_TICKET | L04 | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| L04 | 764:4425 | ภารกิจภาษา | EP6 | ร้านเกี๊ยว | หมวยกลับมาสั่งเกี๊ยว | ลายเส้น speaker-gold hint | ลากคำเรียงประโยค ฟังตัวอย่าง ขอคำใบ้ | P3 | ST3 (ผิด: D3) | WordOrder.tsx | PARTIAL | NEEDS REVIEW |
| ST3 | 766:6729 | บทพูดหมวย | EP6 | ร้านเกี๊ยว | หมวยอยากลองห่อเกี๊ยว | ลายเส้นประจำฉาก | แตะประโยคเพื่อฟัง | L04 | G1 | FinalFlow (dialog) | PARTIAL | NEEDS REVIEW |
| G1 | 766:6763 | ความรู้เกี๊ยว | EP6 | ร้านเกี๊ยว | เกร็ดเกี๊ยวและภาพห่อครบ 5 ขั้น | ภาพ 5 ขั้น | อ่านและฟังเสียง | ST3 | T04 | FinalFlow (G1) | PARTIAL | NEEDS REVIEW |
| T04 | 852:3998 | วิธีเล่น | EP6 | ร้านเกี๊ยว | ห่อเกี๊ยวด้วยตัวเอง | ภาพสาธิต ไอคอนท่าทาง ลายเส้น | ข้าม หรือ เริ่มเล่น ไม่คิดคะแนน | G1 | F01 | Tutorial.tsx | MISSING | NEEDS REVIEW |
| F01 | 766:6875 | เลือกไส้เกี๊ยว | EP6 | ร้านเกี๊ยว | เลือกส่วนผสมสูตรหมู–กะหล่ำปลี | วัตถุดิบก่อนหั่นและหลังหั่น | แตะเลือกวัตถุดิบ | T04 | F02 (ผิด: ลองใหม่) | FinalFlow (food) | PARTIAL | NEEDS REVIEW |
| F02 | 766:6980 | เลือกไส้เกี๊ยว | EP6 | ร้านเกี๊ยว | เลือกส่วนผสมสูตรไก่–ข้าวโพด | วัตถุดิบก่อนหั่นและหลังหั่น | แตะเลือกวัตถุดิบ | F01 | G2_FREE (ผิด: ลองใหม่) | FinalFlow (food) | PARTIAL | NEEDS REVIEW |
| G2_FREE | 766:7085 | เลือกไส้เกี๊ยว | EP6 | ร้านเกี๊ยว | ลองสร้างไส้ของตัวเอง | วัตถุดิบก่อนหั่นและหลังหั่น | แตะเลือกวัตถุดิบ | F02 | WRAP1 | FinalFlow (food) | PARTIAL | NEEDS REVIEW |
| WRAP1 | 766:7190 | มินิเกมห่อเกี๊ยว | EP6 | ร้านเกี๊ยว | ฝึกห่อ · วางไส้ | ภาพเกี๊ยวตามสูตร ไอคอนท่าทาง | ลากไส้วางบนแป้ง | G2_FREE | WRAP2 | Wrap.tsx | OUTDATED | NEEDS REVIEW |
| WRAP2 | 766:7238 | มินิเกมห่อเกี๊ยว | EP6 | ร้านเกี๊ยว | ฝึกห่อ · เริ่มพับ | ภาพเกี๊ยวตามสูตร ไอคอนท่าทาง | ลากขอบแป้งขึ้น | WRAP1 | WRAP3 | Wrap.tsx | OUTDATED | NEEDS REVIEW |
| WRAP3 | 766:7291 | มินิเกมห่อเกี๊ยว | EP6 | ร้านเกี๊ยว | ฝึกห่อ · จีบ | ภาพเกี๊ยวตามสูตร ไอคอนท่าทาง | แตะจีบ 4 จุด | WRAP2 | WRAP4 | Wrap.tsx | OUTDATED | NEEDS REVIEW |
| WRAP4 | 766:7344 | มินิเกมห่อเกี๊ยว | EP6 | ร้านเกี๊ยว | ฝึกห่อ · ปิดขอบ | ภาพเกี๊ยวตามสูตร ไอคอนท่าทาง | กดค้าง 3 จุด | WRAP3 | F03 | Wrap.tsx | OUTDATED | NEEDS REVIEW |
| F03 | 764:5418 | ภารกิจตรวจขอบ | EP6 | ร้านเกี๊ยว | ตรวจขอบเกี๊ยวก่อนนำไปปรุง | cloud-scroll | เลือกคำตอบ ผิดกลับไปปิดขอบ | WRAP4 | WRAP5 (ผิด: WRAP4) | FinalFlow (quiz) | PARTIAL | NEEDS REVIEW |
| WRAP5 | 766:7397 | มินิเกมห่อเกี๊ยว | EP6 | ร้านเกี๊ยว | ฝึกห่อ · ผ่าดูไส้ | ภาพเกี๊ยวตามสูตร ไอคอนท่าทาง | ลากลงเพื่อผ่า | F03 | G5 หรือ G4 (สูตรทดลอง) | Wrap.tsx | OUTDATED | NEEDS REVIEW |
| G4 | 764:5529 | ผลสูตรทดลอง | EP6 | ร้านเกี๊ยว | ผลสูตรทดลอง เก็บไว้หรือห่อใหม่ | ภาพผ่าตามสูตร result-bad | เก็บไว้หรือห่อใหม่ | WRAP5 | L05 หรือ G2_FREE | FinalFlow (G4) | PARTIAL | NEEDS REVIEW |
| G5 | 764:5590 | ผลห่อสำเร็จ | EP6 | ร้านเกี๊ยว | เกี๊ยวห่อสำเร็จ | result-good | ไปต่อ | WRAP5 | L05 | FinalFlow (G5) | PARTIAL | NEEDS REVIEW |
| L05 | 764:5634 | ภารกิจภาษา | EP6 | ร้านเกี๊ยว | ขอบคุณเถ้าแก่ | ลายเส้น speaker-gold hint | ลากคำเรียงประโยค ฟังตัวอย่าง ขอคำใบ้ | G4, G5 | G6 (ผิด: D3) | WordOrder.tsx | PARTIAL | NEEDS REVIEW |
| G6 | 764:5802 | รับตรา 味 | EP6 | ร้านเกี๊ยว | รับตรา 味 ครบ 3 ตรา | dumpling-kitchen | เก็บและดูต่อ | L05 | P4 | CompletionScreen.tsx | PARTIAL | NEEDS REVIEW |
| P4 | 764:6056 | วิดีโอ | EP6 | ร้านเกี๊ยว | คลิปลาเถ้าแก่และเครดิต | ภาพค้างเดิม + กรอบทอง | เล่น หยุด ข้าม ซับสองภาษา | G6 | R5 | StoryClip.tsx | PARTIAL | NEEDS REVIEW |
| R5 | 764:6092 | บัตร Lv.4 | EP6 | - | บัตรเลื่อนเป็น Lv.4 | shichahai | เก็บลงบัตร | P4 | POST_START | CompletionScreen.tsx | PARTIAL | NEEDS REVIEW |
| POST_START | 764:6421 | เปิดแบบทดสอบหลัง | หลังจบเรื่อง | - | ชวนลองนำทางเอง | journey-memory | เริ่ม | R5 | POST1 | FinalFlow (POST_START) | PARTIAL | NEEDS REVIEW |
| POST1 | 764:6467 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 1 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST_START | POST2 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST2 | 764:6598 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 2 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST1 | POST3 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST3 | 766:7450 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 3 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST2 | POST4 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST4 | 766:7581 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 4 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST3 | POST5 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST5 | 766:7712 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 5 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST4 | POST6 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST6 | 766:7843 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 6 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST5 | POST7 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST7 | 766:7974 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 7 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST6 | POST8 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST8 | 766:8105 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 8 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST7 | POST9 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST9 | 766:8236 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 9 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST8 | POST10 | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| POST10 | 766:8367 | แบบทดสอบหลังเดินทาง | หลังจบเรื่อง | - | ลองนำทางเอง ข้อ 10 | cloud-scroll, corner-gold | เลือก 1 ใน 4 แตะภาษาจีนมีเสียง | POST9 | RESULT | FinalFlow (quiz) + AnswerCard | PARTIAL | NEEDS REVIEW |
| RESULT | 766:8498 | สรุปผล | หลังจบเรื่อง | - | ตอบครบ เปิดดูสิ่งที่เรียนรู้ | journey-memory | ดูสิ่งที่เรียนรู้ | POST10 | REVIEW1 | FinalFlow (RESULT) | PARTIAL | NEEDS REVIEW |
| REVIEW1 | 766:8552 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 1 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | RESULT | REVIEW2 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW2 | 766:8684 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 2 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW1 | REVIEW3 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW3 | 766:8816 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 3 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW2 | REVIEW4 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW4 | 766:8948 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 4 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW3 | REVIEW5 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW5 | 766:9080 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 5 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW4 | REVIEW6 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW6 | 766:9212 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 6 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW5 | REVIEW7 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW7 | 766:9344 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 7 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW6 | REVIEW8 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW8 | 766:9476 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 8 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW7 | REVIEW9 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW9 | 766:9608 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 9 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW8 | REVIEW10 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| REVIEW10 | 766:9740 | เฉลย | หลังจบเรื่อง | - | คำตอบและเหตุผล ข้อ 10 | cloud-scroll, corner-gold | อ่านเหตุผล แตะฟังเสียง | REVIEW9 | X2 | FinalFlow (quiz review) | PARTIAL | NEEDS REVIEW |
| X2 | 766:9872 | บัตรและความทรงจำ | หลังจบเรื่อง | - | บัตรและความทรงจำ บันทึก–แชร์ | journey-memory | บันทึก แชร์ กลับหน้าหลัก | REVIEW10 | S2 | Card.tsx | PARTIAL | NEEDS REVIEW |

## 2. กลุ่มประกอบ

| Figma Frame | Node ID | ใช้ทำอะไร | บนเว็บไซต์ | Implementation Status |
|---|---|---|---|---|
| Word · Default / Hover-Focus / Pressed / Selected | 846:3682, 846:3716, 846:3750, 846:3784 | สถานะการ์ดคำ | `figma-kit.css` ใช้สีและแสงที่วัดจาก Figma | NEEDS REVIEW |
| Primary button 4 สถานะ | 846:3699, 846:3733, 846:3767, 846:3801 | สถานะปุ่มหลัก | `figma-kit.css` | NEEDS REVIEW |
| DEV · UI Kit v2 | 852:4076 | มุม cloud, lattice, ruyi และปุ่ม | Export แล้ว หน้าเว็บเลือกใช้มุมทองจากชุด Beijing | NEEDS REVIEW |
| Game / WRAP1-A | 856:3740 | วางไส้ | `Wrap.tsx` ขั้น 1 | NEEDS REVIEW |
| Game / WRAP2-A, WRAP2-B | 856:3800, 856:3862 | พับแป้ง และพับสำเร็จ | `Wrap.tsx` ขั้น 2 | NEEDS REVIEW |
| Game / WRAP3-A | 856:3917 | จีบ 4 จุด | `Wrap.tsx` ขั้น 3 | NEEDS REVIEW |
| Game / WRAP4-A | 856:3987 | กดปิดขอบ | `Wrap.tsx` ขั้น 4 ปรับถ้อยคำไม่ให้เฉลย F03 | NEEDS REVIEW |
| Game / F03 | 856:4050 | ตรวจขอบ | `FinalFlow.tsx` (quiz) | NEEDS REVIEW |
| Game / WRAP5-A, WRAP5-B | 856:4097, 856:4157 | ผ่าดูไส้ และสำเร็จ | `Wrap.tsx` ขั้น 5 | NEEDS REVIEW |
| Archive · Decorative Asset Kit v3 (แบบก่อนแก้) | 856:4214, 856:4219, 856:4276 | แบบเก่าที่ Figma ระบุว่าเลิกใช้ | ตั้งใจไม่ใช้ | ไม่อยู่ในขอบเขต |
| Beijing Illustrated UI Assets 01–10 | 865:3740–865:3767 | ลายเส้นทอง 10 ชิ้น | ใช้ 9 ชิ้น มังกร (863:3736) Export แล้วแต่ไม่มีหน้าใดใน Figma วางไว้ | NEEDS REVIEW |
| 11 ชิ้นมุมสี่ทิศ, 12 ตัวอย่างประกอบกรอบ | 865:3770, 865:3781 | วิธีประกอบมุม | `GoldCorners.tsx` | NEEDS REVIEW |
| Journey & Motion Asset Kit v4 (PNG) | 873:3739–873:3760, 879:3773 | ภาพฉาก เลเยอร์หน้าหลัก แผ่นแป้งเปล่า | `figma-art.ts`, `HomeDecorations.tsx`, `Wrap.tsx` | NEEDS REVIEW |
| Journey & Motion Asset Kit v4 (SVG) | 873:3767–873:3827, 884:3892, 884:3894 | ไอคอนท่าทาง 8 + ลำโพง 2 | ใช้ 9 ตัว speaker-jade Export แล้วแต่ยังไม่ใช้ | NEEDS REVIEW |
| DEV / Composition rules, Motion / dev handoff | 873:3763, 873:3841 | กติกาวางภาพและการเคลื่อนไหว | ใช้เป็นข้อกำหนด ไม่แสดงบนเว็บ | ไม่อยู่ในขอบเขต |
