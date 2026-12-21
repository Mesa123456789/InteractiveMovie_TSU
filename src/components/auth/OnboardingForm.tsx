"use client";

import { startTransition, useActionState, useState } from "react";
import { motion } from "motion/react";
import { saveProfile } from "@/lib/auth/actions";
import { avatarOptions, maxNameLength } from "@/lib/auth/profile-schema";
import { AuthField } from "./AuthForm";
import { AuthFeedback, authItem, AuthPanel, AuthSubmit } from "./AuthPanel";
import styles from "./auth.module.css";

type ProfileFields = { display_name: string };

export function OnboardingForm({ initial, privacy }: { initial: ProfileFields; privacy: string | null }) {
  const [result, action, pending] = useActionState(saveProfile, {});
  const [accepted, setAccepted] = useState(false);

  return <AuthPanel heading="ก่อนเริ่มการเดินทาง" subtitle="ตั้งชื่อและเลือกรูปประจำตัวสำหรับการเดินทาง"
    action={action} busy={pending} onSubmit={(event) => {
      // React's form action resets selects even when the server returns a recoverable error.
      event.preventDefault();
      if (!pending && accepted) {
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }
    }}>
    <div className={styles.fields}>
      <AuthField name="display_name" defaultValue={initial.display_name} label="ชื่อที่แสดง" autoComplete="nickname"
        placeholder="ใช้ชื่อเล่นได้" maxLength={maxNameLength} invalid={result.field === "display_name"} />
      <motion.div className={styles.field} variants={authItem}>
        <label htmlFor="onboarding-avatar">รูปประจำตัว</label>
        <select id="onboarding-avatar" name="avatar_id" defaultValue="" required
          aria-invalid={result.field === "avatar_id" || undefined} aria-describedby={result.field === "avatar_id" ? "auth-feedback" : undefined}>
          <option value="" disabled>เลือกรูปประจำตัว</option>
          {Object.entries(avatarOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </motion.div>
    </div>
    <motion.aside className={styles.privacy} aria-labelledby="privacy-heading" variants={authItem}>
      <h2 id="privacy-heading">ความเป็นส่วนตัวของผู้เล่น</h2>
      <p>เราบันทึกชื่อเล่น รูปประจำตัว และความคืบหน้าเพื่อให้คุณกลับมาเล่นต่อได้ การเข้าร่วมวิจัยเป็นความสมัครใจ คุณรับชมภาพยนตร์ได้โดยไม่ต้องเข้าร่วมวิจัย</p>
      {privacy && <a className={styles.link} href={privacy} target="_blank" rel="noopener noreferrer">ข้อมูลความเป็นส่วนตัวของโครงการ (เปิดแท็บใหม่)</a>}
      <label className={styles.acknowledgment}>
        <input type="checkbox" name="privacy_acknowledged" value="yes" required checked={accepted}
          onChange={(event) => setAccepted(event.currentTarget.checked)} />
        <span>ฉันอ่านและยอมรับการใช้ข้อมูลตามที่ระบุไว้</span>
      </label>
    </motion.aside>
    <motion.div className={styles.actions} variants={authItem}>
      <AuthSubmit pending={pending} disabled={!accepted}>บันทึกและดำเนินการต่อ</AuthSubmit>
      <AuthFeedback error={result.error} />
    </motion.div>
  </AuthPanel>;
}
