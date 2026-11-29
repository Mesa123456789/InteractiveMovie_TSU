"use client";

import { useState } from "react";
import type { z } from "zod";
import { assessmentState, type researchRequest } from "@/lib/research/contracts";
import styles from "./auth.module.css";
import { AuthFeedback } from "./AuthPanel";

type Assessment = z.infer<typeof assessmentState>;
type Request = Exclude<z.infer<typeof researchRequest>, { action: "events" }>;

export function ResearchAssessment() {
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const item = assessment?.items[index];
  const response = assessment?.responses.find((row) => row.item_id === item?.item_id && row.answer_state !== "skipped");
  const rating = Boolean(item?.item_id.startsWith("A"));

  async function request(data: Request) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await fetch("/api/research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!result.ok) {
        setError(result.status === 403 ? "This assessment is unavailable at this stage." : result.status === 422 && data.action === "submit"
          ? "Answer all required items before submitting." : "Could not save this assessment. Please try again.");
        return;
      }
      const updated = assessmentState.parse(await result.json());
      setAssessment(updated);
      if (data.action === "begin") {
        setChoice("");
        setIndex(Math.max(0, updated.items.findIndex((entry) => !updated.responses.some((row) => row.item_id === entry.item_id && row.answer_state !== "skipped"))));
      }
      if (data.action === "answer") { setChoice(""); setIndex((previous) => Math.min(previous + 1, updated.items.length - 1)); }
    } catch { setError("Could not load or save this assessment. Please try again."); }
    finally { setBusy(false); }
  }

  function answer(state: "answered" | "unknown" | "skipped") {
    if (!assessment || !item) return;
    void request({ action: "answer", assessment: assessment.id, item: item.item_id, event: crypto.randomUUID(), state,
      answer: state === "answered" ? rating ? Number(choice) : choice : null });
  }

  return <section className="mt-8" aria-label="Research assessments">
    <h2 className="text-xl font-semibold">Research assessments</h2>
    <div className="my-2 flex flex-wrap gap-2">
      {(["pre", "post", "review"] as const).map((kind) => <button className="action secondary" key={kind} disabled={busy}
        onClick={() => { void request({ action: "begin", kind, attempt: crypto.randomUUID() }); }}>
        {kind === "pre" ? "Pre-test" : kind === "post" ? "Post-test" : "Review"}
      </button>)}
    </div>
    {assessment && item && <div className={styles.fields}>
      <p>{index + 1} / {assessment.items.length} · {assessment.status === "submitted" ? "Submitted" : "In progress"}</p>
      <p>{item.prompt}</p>
      {response && <p>{response.answer_state === "unknown" ? "I don’t know" : `Saved answer: ${item.options[String(response.response_data.value)] ?? response.response_data.value}`}</p>}
      {assessment.status === "submitted" && item.answer_key && <p>Correct answer: {item.options[item.answer_key]} {item.explanation}</p>}
      {assessment.status === "in_progress" && !response && <>
        <label className={styles.field}>Answer<select value={choice} onChange={(event) => setChoice(event.currentTarget.value)}>
          <option value="">Select an answer</option>
          {Object.entries(rating ? { 1: "1", 2: "2", 3: "3", 4: "4", 5: "5" } : item.options).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select></label>
        <div className="flex flex-wrap gap-2">
          <button className="action primary" disabled={busy || !choice} onClick={() => answer("answered")}>Save answer</button>
          {!rating && <button className="action text" disabled={busy} onClick={() => answer("unknown")}>I don’t know</button>}
          <button className="action text" disabled={busy} onClick={() => answer("skipped")}>Skip for now</button>
        </div>
      </>}
      <div className="flex flex-wrap gap-2">
        <button className="action text" disabled={busy || index === 0} onClick={() => { setIndex(index - 1); setChoice(""); }}>Previous</button>
        <button className="action text" disabled={busy || index + 1 === assessment.items.length} onClick={() => { setIndex(index + 1); setChoice(""); }}>Next</button>
        {assessment.status === "in_progress" && <button className="action secondary" disabled={busy}
          onClick={() => { void request({ action: "submit", assessment: assessment.id }); }}>Submit assessment</button>}
      </div>
    </div>}
    <AuthFeedback error={error} />
  </section>;
}
