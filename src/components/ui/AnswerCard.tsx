"use client";

import { Check } from "lucide-react";
import { ZhText } from "./Zh";

/**
 * Shared answer option for every quiz (PRE, POST, REVIEW, F03). Number on the left, the option text on one natural
 * horizontal line (Chinese with pinyin underneath), height follows the content. Selected stays cream with dark text,
 * so contrast never depends on the state. Correct/wrong marks are passed in only after the answer is submitted.
 */
export function AnswerCard({ index, text, meaning, selected, disabled, marks, onSelect }: {
  index: number;
  text: string;
  meaning?: string;
  selected: boolean;
  disabled?: boolean;
  marks?: string[];
  onSelect: () => void;
}) {
  return (
    <button type="button" className="answer-card" aria-pressed={selected} disabled={disabled} onClick={onSelect}>
      <b className="answer-num" aria-hidden="true">{index}</b>
      <span className="answer-body">
        <span className="answer-text">
          <ZhText interactive={false}>{text}</ZhText>
        </span>
        {meaning && <small className="answer-meaning">{meaning}</small>}
        {marks?.length ? <em className="answer-marks">{marks.join(" · ")}</em> : null}
      </span>
      <span className="answer-check" aria-hidden="true">
        <Check size={16} strokeWidth={3} />
      </span>
    </button>
  );
}
