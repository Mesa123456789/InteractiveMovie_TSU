"use client";

import { useActionState, useEffect } from "react";
import { genderOptions } from "@/lib/auth/profile-schema";
import { saveResearchChoice } from "@/lib/research/actions";
import type { ResearchStatus } from "@/lib/research/contracts";
import { AuthFeedback } from "./AuthPanel";
import styles from "./auth.module.css";

const age = { under_15: "Under 15", "15_17": "15–17", "18_22": "18–22", "23_30": "23–30", "31_plus": "31 or older" };
const visits = { "0": "Never", "1": "Once", "2_3": "2–3 visits", "4_plus": "4 or more visits" };
const study = { none: "None", under_1: "Under 1 year", "1_3": "1–3 years", over_3: "Over 3 years" };

function Field({ name, label, options, initial = "", required = true }: {
  name: string; label: string; options: Record<string, string>; initial?: string; required?: boolean;
}) {
  return <label className={styles.field}>
    {label}<select name={name} defaultValue={initial} required={required}>
      <option value="">{required ? "Select one" : "Optional"}</option>
      {Object.entries(options).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select>
  </label>;
}

export function ResearchEnrollment({ status }: { status: ResearchStatus }) {
  const [result, action, pending] = useActionState(saveResearchChoice, {});
  useEffect(() => {
    if (result.saved && typeof BroadcastChannel === "function") {
      const channel = new BroadcastChannel("muay-research-choice");
      channel.postMessage("changed");
      channel.close();
    }
  }, [result]);
  const canWithdraw = status.status === "active" || status.status === "completed";
  return <form action={action} className={styles.form}>
    {status.eligible || canWithdraw ? <p className="mt-4">You can withdraw and continue playing the movie.</p>
      : <p className="my-4 whitespace-pre-wrap">{status.consent_text}</p>}
    <input type="hidden" name="consent_version" value={status.consent_version ?? ""} />
    {status.available && !status.eligible && <>
      <div className={styles.fields}>
        <Field name="age_group" label="Age group" options={age} initial={status.legacy_defaults?.age_group ?? ""} />
        <Field name="china_visits" label="Visits to China" options={visits} initial={status.legacy_defaults?.china_visits ?? ""} />
        <Field name="chinese_study" label="Time spent studying Chinese" options={study} />
        <Field name="gender" label="Gender" options={genderOptions} required={false} />
      </div>
      <button className="action primary mt-4" name="decision" value="accepted" disabled={pending}>Join the study</button>
      <button className="action text mt-4" name="decision" value="declined" disabled={pending} formNoValidate>Decline</button>
    </>}
    {canWithdraw && <button className="action text mt-4" name="decision" value="withdrawn" disabled={pending} formNoValidate>Withdraw from the study</button>}
    <AuthFeedback error={result.error} message={result.saved ? "Your choice was saved." : undefined} />
  </form>;
}
