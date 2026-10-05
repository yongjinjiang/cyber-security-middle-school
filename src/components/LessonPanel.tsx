import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import { type Lesson } from "../data/lessons";
import { Quiz } from "./Quiz";
import { Rich } from "./Rich";
export function LessonPanel({
  index,
  lessons,
  mastered,
  onSelect,
  onMaster,
}: {
  index: number;
  lessons: Lesson[];
  mastered: string[];
  onSelect: (n: number) => void;
  onMaster: (command: string) => void;
}) {
  const lesson = lessons[index];
  return (
    <>
      <div className="section-kicker">
        <BookOpen size={16} /> COMMAND LAB{" "}
        <span>
          {index + 1} / {lessons.length}
        </span>
      </div>
      <div className="command-selector" aria-label="Choose a command lesson">
        {lessons.map((l, i) => (
          <button
            className={index === i ? "selected" : ""}
            key={l.command}
            onClick={() => onSelect(i)}
            aria-pressed={index === i}
          >
            {l.command}
            {mastered.includes(l.command) && <CheckCircle2 size={12} />}
          </button>
        ))}
      </div>
      <div className="lesson-identity">
        <code>{lesson.command}</code>
        <span>{lesson.meaning}</span>
      </div>
      <h2 className="lesson-title">{lesson.title}</h2>
      <p>
        <Rich text={lesson.concept} />
      </p>
      <div className="syntax-box">
        <span>SYNTAX</span>
        <code>{lesson.syntax}</code>
      </div>
      <div className="examples">
        <span className="eyebrow">TRY IT IN THE TERMINAL</span>
        {lesson.examples.map((e, i) => {
          // "pwd → /home/sam": the part after → is what you'll see, not what to type.
          const [command, note] = e.split(" → ");
          return (
            <div key={i} className="example-line">
              <code>{command}</code>
              {note && <span>→ {note}</span>}
            </div>
          );
        })}
      </div>
      <div className="insight">
        <h3>What changes?</h3>
        <p>
          <Rich text={lesson.change} />
        </p>
      </div>
      <div className="mistake">
        <h3>Watch out for this</h3>
        <p>
          <Rich text={lesson.mistake} />
        </p>
      </div>
      <Quiz
        key={lesson.command}
        question={lesson.quiz}
        completed={mastered.includes(lesson.command)}
        onCorrect={() => onMaster(lesson.command)}
      />
      {index < lessons.length - 1 && (
        <button
          className="text-button next-lesson"
          onClick={() => onSelect(index + 1)}
        >
          Next: {lessons[index + 1].command}
          <ArrowRight size={16} />
        </button>
      )}
    </>
  );
}
