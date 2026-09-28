import { useState } from "react";
import { Check, Lightbulb } from "lucide-react";
import type { Question } from "../data/lessons";
export function Quiz({
  question,
  onCorrect,
  completed = false,
  label = "QUICK CHECK",
}: {
  question: Question;
  onCorrect: () => void;
  completed?: boolean;
  label?: string;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [solved, setSolved] = useState(completed);
  return (
    <section className="quiz">
      <div className="eyebrow">
        <Lightbulb size={16} />
        {label}
        {solved && (
          <span className="earned">
            <Check size={14} /> Learned
          </span>
        )}
      </div>
      <h3>{question.prompt}</h3>
      <div className="answers">
        {question.options.map((option, i) => (
          <button
            key={option}
            disabled={solved}
            className={`answer ${selected === i ? (i === question.answer ? "correct" : "incorrect") : ""} ${solved && i === question.answer ? "correct" : ""}`}
            onClick={() => {
              setSelected(i);
              if (i === question.answer) {
                setSolved(true);
                onCorrect();
              }
            }}
          >
            <span>{String.fromCharCode(65 + i)}</span>
            {option}
          </button>
        ))}
      </div>
      {(selected !== null || solved) && (
        <p
          className={`quiz-feedback ${solved ? "positive" : ""}`}
          role="status"
        >
          {solved
            ? question.why
            : "Not quite. Think about what changes and what stays the same, then try again."}
        </p>
      )}
    </section>
  );
}
