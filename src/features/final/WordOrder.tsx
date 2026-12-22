"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { motion } from "motion/react";
import { Zh } from "@/components/ui/Zh";

export type Word = { zh: string; py: string; meaning?: string };
type Move = { kind: "place" | "move" | "remove"; word: number };

/** Where the pointer is wins (the bank is wide and would otherwise swallow drops); keyboard-free fallback by area. */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

const spring = { type: "spring", stiffness: 520, damping: 34, mass: 0.7 } as const;

/**
 * Sentence ordering (sentence-2). Drag word cards into the answer slots, between slots, or back to the bank.
 * A tap only plays the word (it never moves the card). Keyboard: Enter/Space on a card places it in the first empty
 * slot, or takes it back out. Nothing is checked or coloured until the player submits.
 * `slots[k]` is the content index of the word in slot k, or -1 when empty.
 */
export function WordOrder({ words, order, slots, onChange, onListen, disabled, showMeaning, state, answer }: {
  words: Word[];
  order: number[];
  slots: number[];
  onChange: (next: number[], move: Move) => void;
  onListen: (word: number) => void;
  disabled?: boolean;
  showMeaning?: boolean;
  state?: "correct" | "wrong";
  /** Given only after a wrong submission: marks each slot right or wrong and dims the words that are not needed. */
  answer?: number[];
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  // A small move threshold keeps taps as taps (audio) and turns real movement into a drag.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const placed = new Set(slots.filter((v) => v >= 0));

  const place = (word: number, target: number | "bank") => {
    const from = slots.indexOf(word);
    const next = [...slots];
    if (target === "bank") {
      if (from < 0) return;
      next[from] = -1;
      return onChange(next, { kind: "remove", word });
    }
    const occupant = next[target];
    if (from === target) return;
    next[target] = word;
    // Swap: the word that was there goes to the dragged card's old slot, or back to the bank.
    if (from >= 0) next[from] = occupant;
    onChange(next, { kind: from >= 0 ? "move" : "place", word });
  };
  const keyboard = (word: number) => {
    const from = slots.indexOf(word);
    if (from >= 0) return place(word, "bank");
    const empty = slots.indexOf(-1);
    if (empty >= 0) place(word, empty);
  };
  const end = (e: DragEndEvent) => {
    setDragging(null);
    const word = Number(String(e.active.id).slice(2));
    const over = e.over?.id;
    if (over === undefined) return;
    place(word, over === "bank" ? "bank" : Number(String(over).slice(2)));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={(e) => {
        const word = Number(String(e.active.id).slice(2));
        setDragging(word);
        onListen(word);
      }}
      onDragCancel={() => setDragging(null)}
      onDragEnd={end}
    >
      <div className="wo-slots" data-state={state} role="list" aria-label="ช่องคำตอบ">
        {slots.map((word, k) => (
          <Slot key={k} index={k} label={"ช่อง " + (k + 1)} next={slots.indexOf(-1) === k} mark={answer && (answer[k] === word ? "right" : "wrong")}>
            {word >= 0 && (
              <Card
                word={word}
                data={words[word]}
                disabled={disabled}
                showMeaning={showMeaning}
                hidden={dragging === word}
                onListen={onListen}
                onKeyboard={keyboard}
              />
            )}
          </Slot>
        ))}
        {state === "correct" && (
          <span className="wo-sparkles" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}
          </span>
        )}
      </div>
      <Bank>
        {order.map((word) =>
          placed.has(word) ? (
            <span key={word} className="wo-ghost" aria-hidden="true" />
          ) : (
            <Card
              key={word}
              word={word}
              data={words[word]}
              disabled={disabled}
              showMeaning={showMeaning}
              hidden={dragging === word}
              unused={answer && !answer.includes(word)}
              onListen={onListen}
              onKeyboard={keyboard}
            />
          ),
        )}
      </Bank>
      {typeof document !== "undefined" && createPortal(
      <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(0.2, 0.9, 0.3, 1.2)" }}>
        {dragging !== null && (
          <div className="wo-card wo-lifted">
            <Zh zh={words[dragging].zh} py={words[dragging].py} inline size="md" />
          </div>
        )}
      </DragOverlay>,
      document.body,
      )}
    </DndContext>
  );
}

function Slot({ index, label, next, mark, children }: {
  index: number; label: string; next: boolean; mark?: "right" | "wrong"; children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "s-" + index });
  return (
    <div ref={setNodeRef} className="wo-slot" role="listitem" data-over={isOver} data-filled={!!children} data-next={next || undefined} data-mark={mark} aria-label={label}>
      {children || <span className="wo-slot-label">{label}</span>}
    </div>
  );
}

function Bank({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "bank" });
  return (
    <div ref={setNodeRef} className="wo-bank" data-over={isOver} aria-label="บัตรคำ">
      {children}
    </div>
  );
}

function Card({ word, data, disabled, showMeaning, hidden, unused, onListen, onKeyboard }: {
  word: number;
  data: Word;
  disabled?: boolean;
  showMeaning?: boolean;
  hidden: boolean;
  unused?: boolean;
  onListen: (word: number) => void;
  onKeyboard: (word: number) => void;
}) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id: "w-" + word, disabled });
  return (
    <motion.button
      layout
      layoutId={"word-" + word}
      transition={spring}
      ref={setNodeRef}
      type="button"
      className="wo-card"
      data-word={word}
      data-hidden={hidden}
      data-unused={unused || undefined}
      disabled={disabled}
      {...attributes}
      {...listeners}
      aria-roledescription="บัตรคำ ลากได้"
      aria-label={`${data.zh} ${data.py}`}
      onClick={(e) => {
        // Pointer tap: listen only. Keyboard activation (detail 0): place or take back.
        onListen(word);
        if (e.detail === 0) onKeyboard(word);
      }}
    >
      <Zh zh={data.zh} py={data.py} inline size="md" />
      {showMeaning && data.meaning && <small>{data.meaning}</small>}
    </motion.button>
  );
}
