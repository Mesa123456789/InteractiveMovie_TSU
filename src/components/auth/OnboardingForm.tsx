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

  return <AuthPanel heading="Before Your Journey" subtitle="Tell us a little about yourself before we begin."
    action={action} busy={pending} onSubmit={(event) => {
      // React's form action resets selects even when the server returns a recoverable error.
      event.preventDefault();
      if (!pending && accepted) {
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }
    }}>
    <div className={styles.fields}>
      <AuthField name="display_name" defaultValue={initial.display_name} label="Display name" autoComplete="nickname"
        placeholder="You can use a nickname" maxLength={maxNameLength} invalid={result.field === "display_name"} />
      <motion.div className={styles.field} variants={authItem}>
        <label htmlFor="onboarding-avatar">Avatar</label>
        <select id="onboarding-avatar" name="avatar_id" defaultValue="" required
          aria-invalid={result.field === "avatar_id" || undefined} aria-describedby={result.field === "avatar_id" ? "auth-feedback" : undefined}>
          <option value="" disabled>Select an avatar</option>
          {Object.entries(avatarOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </motion.div>
    </div>
    <motion.aside className={styles.privacy} aria-labelledby="privacy-heading" variants={authItem}>
      <h2 id="privacy-heading">Player privacy</h2>
      <p>We save your nickname, avatar, and gameplay progress so you can resume your journey. Taking part in research is a separate choice.
        You can play the movie without joining the study.</p>
      {privacy && <a className={styles.link} href={privacy} target="_blank" rel="noopener noreferrer">Project privacy information (opens in a new tab)</a>}
      <label className={styles.acknowledgment}>
        <input type="checkbox" name="privacy_acknowledged" value="yes" required checked={accepted}
          onChange={(event) => setAccepted(event.currentTarget.checked)} />
        <span>I’ve read and accept how my information will be used.</span>
      </label>
    </motion.aside>
    <motion.div className={styles.actions} variants={authItem}>
      <AuthSubmit pending={pending} disabled={!accepted}>Save and Continue</AuthSubmit>
      <AuthFeedback error={result.error} />
    </motion.div>
  </AuthPanel>;
}
