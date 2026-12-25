import { useEffect, useRef, useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { PracticeQuestion } from "@/lib/queries";
import { BookmarkButton, DifficultyBadge, Pill } from "@/components/app/bits";
import { Markdown } from "@/components/app/markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export interface AnswerResult {
  selectedIndex: number;
  isCorrect: boolean;
  seconds: number;
}

/** One multiple-choice question: pick, submit, then see the right answer and its explanation. */
export function QuestionCard({
  question,
  number,
  previous,
  onAnswered,
}: {
  question: PracticeQuestion;
  number: number;
  previous?: { selected_index: number | null; is_correct: boolean } | undefined;
  onAnswered: (result: AnswerResult) => void;
}) {
  const [selected, setSelected] = useState<number | null>(previous?.selected_index ?? null);
  const [revealed, setRevealed] = useState(previous !== undefined);
  const startedAt = useRef(Date.now());
  useEffect(() => {
    startedAt.current = Date.now();
  }, [question.id]);

  const submit = () => {
    if (selected === null) return;
    setRevealed(true);
    onAnswered({
      selectedIndex: selected,
      isCorrect: selected === question.correct_index,
      seconds: Math.min(1800, Math.round((Date.now() - startedAt.current) / 1000)),
    });
  };
  const retry = () => {
    setSelected(null);
    setRevealed(false);
    startedAt.current = Date.now();
  };
  const correct = revealed && selected === question.correct_index;

  return (
    <article className="rounded-2xl border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-muted-foreground">Q{number}</span>
          <DifficultyBadge level={question.difficulty} />
          {question.origin === "generated" ? <Pill tone="violet">Auto-generated</Pill> : null}
          {!question.verified ? <Pill tone="warning">Unverified</Pill> : null}
          {revealed ? (
            correct ? (
              <Pill tone="success">
                <CheckCircle2 className="size-3" /> Correct
              </Pill>
            ) : (
              <Pill tone="warning">
                <XCircle className="size-3" /> Incorrect
              </Pill>
            )
          ) : null}
        </div>
        <BookmarkButton type="question" id={question.id} />
      </div>
      <Markdown className="font-medium">{question.question}</Markdown>
      <div className="mt-3 grid gap-2" role="radiogroup" aria-label={`Options for question ${number}`}>
        {question.options.map((option, i) => {
          const isRight = revealed && i === question.correct_index;
          const isWrongPick = revealed && i === selected && i !== question.correct_index;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={selected === i}
              disabled={revealed}
              onClick={() => setSelected(i)}
              className={cn(
                "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-default",
                !revealed && selected === i && "border-primary bg-primary-soft",
                !revealed && selected !== i && "hover:border-ring hover:bg-muted/60",
                isRight && "border-success bg-success-soft",
                isWrongPick && "border-destructive bg-danger-soft",
              )}
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full border text-xs font-bold",
                  selected === i && !revealed && "border-primary bg-primary text-primary-foreground",
                  isRight && "border-success bg-success text-card",
                  isWrongPick && "border-destructive bg-destructive text-destructive-foreground",
                )}
              >
                {LETTERS[i] ?? i + 1}
              </span>
              <span className="min-w-0 break-words">{option}</span>
            </button>
          );
        })}
      </div>
      {revealed ? (
        <div className="mt-4 rounded-xl bg-muted/70 p-3.5">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Answer: {LETTERS[question.correct_index]} — explanation
          </p>
          <Markdown>{question.explanation || "No explanation has been added for this question yet."}</Markdown>
          {question.source ? <p className="mt-2 text-xs text-muted-foreground">Source: {question.source}</p> : null}
          <Button variant="outline" size="sm" className="mt-3" onClick={retry}>
            <RotateCcw /> Try again
          </Button>
        </div>
      ) : (
        <Button className="mt-4" onClick={submit} disabled={selected === null}>
          Submit answer
        </Button>
      )}
    </article>
  );
}
