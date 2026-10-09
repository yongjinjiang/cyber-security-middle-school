import { useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  checkCount,
  inspectNumber,
  matchingNumbers,
  remainderPuzzle,
} from "../data/funMath";
import "../fun-math.css";

const steps: { title: string; content: ReactNode }[] = [
  {
    title: "A remainder is what is left over",
    content: (
      <>
        <p>
          Imagine putting 25 counters into groups of 9. You can make 2 full
          groups (18 counters), with 7 left over.
        </p>
        <div className="math-equation">25 = 9 × 2 + 7</div>
        <p>
          Our mystery number must leave{" "}
          <strong>7 counters after making groups of 9</strong>, and{" "}
          <strong>2 after making groups of 5</strong>. It must pass both tests.
          A three-digit number is a whole number from{" "}
          <strong>100 to 999</strong>.
        </p>
      </>
    ),
  },
  {
    title: "Find the first three-digit match",
    content: (
      <>
        <p>
          A number that leaves 2 after division by 5 is 2 more than a multiple
          of 5. So it ends in <strong>2 or 7</strong>. Start at 102 and add 5
          each time. Test each candidate against the other clue:
        </p>
        <div
          className="math-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Candidate remainder table"
        >
          <table>
            <caption>Every candidate from 102 up to the first match</caption>
            <thead>
              <tr>
                <th scope="col">Candidate</th>
                <th scope="col">Divide by 9</th>
                <th scope="col">Remainder</th>
              </tr>
            </thead>
            <tbody>
              {[102, 107, 112, 117, 122, 127, 132, 137, 142].map((n) => (
                <tr key={n} className={n === 142 ? "math-match" : ""}>
                  <th scope="row">{n}</th>
                  <td>
                    {n} = 9 × {Math.floor(n / 9)} + {n % 9}
                  </td>
                  <td>
                    {n % 9}
                    {n === 142 ? " ✓ Both clues!" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>142 is the first match.</strong> We checked every smaller
          three-digit candidate that passes the “divide by 5” clue.
        </p>
        <div className="math-equation">
          142 = 9 × 15 + 7<br />
          142 = 5 × 28 + 2
        </div>
      </>
    ),
  },
  {
    title: "Find a jump that keeps BOTH remainders",
    content: (
      <>
        <p>
          Adding 9 keeps the first remainder, but can change the second. Adding
          5 keeps the second, but can change the first. We need a jump that is a
          multiple of <strong>both 9 and 5</strong>.
        </p>
        <p>
          Multiples of 9: 9, 18, 27, 36, <strong>45</strong>.<br />
          Multiples of 5: 5, 10, 15, 20, 25, 30, 35, 40, <strong>45</strong>.
        </p>
        <div className="math-equation">45 = 9 × 5 = 5 × 9</div>
        <p>
          Adding 45 adds exactly 5 groups of 9 or 9 groups of 5, with no extra
          leftovers. This is the <strong>least common multiple</strong>: the
          smallest positive multiple they share.
        </p>
        <p>
          <strong>Why won't we skip a match?</strong> Look at the table: all
          nine possible remainders (0 through 8) appear exactly once. The next
          candidate, 147, leaves remainder 3 again, just like 102. Adding 5
          repeats the same remainder pattern. So the matching remainder 7
          returns once every nine candidates: <strong>9 × 5 = 45 apart</strong>.
        </p>
        <div className="math-equation">
          142 → 187 → 232 → 277 → …<small>Add 45 each time.</small>
        </div>
      </>
    ),
  },
  {
    title: "Stop at the last three-digit match",
    content: (
      <>
        <p>
          There is room for <strong>999 − 142 = 857</strong> more before we pass
          999. How many whole jumps of 45 fit?
        </p>
        <div className="math-equation">
          45 × 19 = 855 ≤ 857
          <br />
          45 × 20 = 900 &gt; 857
        </div>
        <p>
          So we can make <strong>19 jumps</strong>. That lands on{" "}
          <strong>142 + 855 = 997</strong>. One more jump gives 1042, which has
          four digits.
        </p>
        <p>
          Double-check: 997 = 9 × 110 + 7, and 997 = 5 × 199 + 2. Both clues
          still work!
        </p>
      </>
    ),
  },
  {
    title: "Count the numbers, not just the jumps",
    content: (
      <>
        <p>
          Picture stepping stones: <strong>3 stones have 2 gaps</strong>. In the
          same way, 19 jumps connect 20 numbers, because we must include the
          starting number.
        </p>
        <div className="math-equation math-answer">
          19 jumps + 1 starting number = 20 numbers
        </div>
        <p>
          The answer is <strong>20</strong>. Check the full list below. Each
          number is 45 more than the one before it.
        </p>
        <ol className="math-number-list" aria-label="All 20 matching numbers">
          {matchingNumbers.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ol>
        <details>
          <summary>Another way to check</summary>
          <p>
            From 100 through 999 there are 999 − 100 + 1 = 900 numbers. Split
            them into 20 blocks of 45: 100–144, 145–189, and so on, ending at
            955–999. The repeating pattern puts exactly one match in each block.
            So 900 ÷ 45 = 20 matches!
          </p>
        </details>
        <p className="math-tip">
          Common mix-up: 142 is the first matching number. 20 is{" "}
          <em>how many</em> matching numbers there are.
        </p>
      </>
    ),
  },
];

export function FunMathView() {
  const [candidate, setCandidate] = useState("100");
  const [count, setCount] = useState("");
  const [feedback, setFeedback] = useState<ReturnType<
    typeof checkCount
  > | null>(null);
  const [shown, setShown] = useState(0);
  const [jump, setJump] = useState(0);
  const jumpReset = useRef<HTMLButtonElement>(null);
  const solutionTitle = useRef<HTMLHeadingElement>(null);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const inspected = inspectNumber(candidate);
  const matches = inspected?.divisions.every((d) => d.matches);
  const reveal = (all = false) => {
    const next = all ? steps.length : Math.min(steps.length, shown + 1);
    setShown(next);
    requestAnimationFrame(() => {
      const step = stepRefs.current[shown];
      step?.focus({ preventScroll: true });
      step?.scrollIntoView({ block: "start" });
    });
  };

  return (
    <main className="math-page">
      <header className="math-hero">
        <div>
          <span className="math-kicker">
            <Sparkles size={16} /> FUN MATH · PUZZLE 01
          </span>
          <h1>Small clues. Big discoveries.</h1>
          <p>
            Explore the patterns behind cybersecurity, one puzzle at a time.
          </p>
        </div>
        <span className="math-level">Grades 6–7 · Remainders</span>
      </header>
      <div className="math-layout">
        <section
          className="math-card math-challenge"
          aria-labelledby="puzzle-title"
        >
          <span className="math-kicker">YOUR CHALLENGE</span>
          <h2 id="puzzle-title">{remainderPuzzle.title}</h2>
          <p className="math-question">{remainderPuzzle.question}</p>
          <div className="math-clues">
            <span>
              ÷ 9 <ArrowRight size={16} /> remainder <strong>7</strong>
            </span>
            <span>
              ÷ 5 <ArrowRight size={16} /> remainder <strong>2</strong>
            </span>
          </div>
          <p>
            We are counting numbers, not finding just one. Try a guess,
            experiment in the number lab, or open the guided solution.
          </p>
          <details className="math-hint">
            <summary>
              <Lightbulb size={16} /> A small hint
            </summary>
            <p>
              Hint: show that the smallest three-digit match is{" "}
              <strong>142</strong>. Then look for a jump that keeps both
              remainders the same.
            </p>
          </details>
          <form
            className="math-form"
            onSubmit={(e) => {
              e.preventDefault();
              setFeedback(checkCount(count));
            }}
            noValidate
          >
            <label htmlFor="math-count">How many numbers fit?</label>
            <div>
              <input
                id="math-count"
                inputMode="numeric"
                value={count}
                onChange={(e) => {
                  setCount(e.target.value);
                  setFeedback(null);
                }}
                placeholder="Your count"
                autoComplete="off"
              />
              <button className="primary-button" type="submit">
                Check my answer
              </button>
            </div>
          </form>
          <div
            role="status"
            className={
              feedback
                ? `math-feedback ${feedback.correct ? "is-correct" : ""}`
                : ""
            }
          >
            {feedback?.message}
          </div>
        </section>
        <section
          className="math-card math-lab"
          aria-labelledby="number-lab-title"
        >
          <span className="math-kicker">EXPERIMENT</span>
          <h2 id="number-lab-title">The number lab</h2>
          <p>Does your number pass both clues?</p>
          <label htmlFor="math-number">
            Try any whole number from 100 to 999
          </label>
          <input
            id="math-number"
            inputMode="numeric"
            autoComplete="off"
            value={candidate}
            onChange={(e) => setCandidate(e.target.value)}
            aria-describedby="math-number-verdict"
          />
          <div id="math-number-result">
            {inspected ? (
              <>
                <div className="math-division-list">
                  {inspected.divisions.map((d) => (
                    <div
                      className={`math-division ${d.matches ? "is-match" : ""}`}
                      key={d.divisor}
                    >
                      <div>
                        <strong>Groups of {d.divisor}</strong>
                        <span>
                          {d.matches ? (
                            <>
                              <Check size={15} /> Clue matched
                            </>
                          ) : (
                            "Not a match yet"
                          )}
                        </span>
                      </div>
                      <p>
                        {inspected.number} = {d.divisor} × {d.quotient} +{" "}
                        <strong>{d.remainder}</strong>
                      </p>
                      <p>
                        {d.quotient} full groups,{" "}
                        <strong>{d.remainder} left over</strong>
                      </p>
                      <div className="math-counters" aria-hidden="true">
                        {Array.from({ length: d.remainder }, (_, i) => (
                          <span key={i} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            <p
              className="math-lab-verdict"
              id="math-number-verdict"
              aria-live="polite"
            >
              {!inspected
                ? "Enter a whole number from 100 to 999. Try 142, for example."
                : matches
                  ? "Both clues match! This number belongs in our collection."
                  : "Keep exploring. A number must pass BOTH clues to count."}
            </p>
          </div>
        </section>
        <section
          className="math-card math-solution"
          aria-labelledby="solution-title"
        >
          <span className="math-kicker">THINK IT THROUGH</span>
          <h2 id="solution-title" ref={solutionTitle} tabIndex={-1}>
            A solution, one discovery at a time
          </h2>
          <p>
            No algebra needed. Read at your own pace, and try each idea in the
            number lab.
          </p>
          {steps.slice(0, shown).map((s, i) => (
            <div
              role="group"
              className="math-step"
              key={s.title}
              tabIndex={-1}
              ref={(el) => {
                stepRefs.current[i] = el;
              }}
              aria-labelledby={`math-step-${i}`}
            >
              <h3 id={`math-step-${i}`}>
                <span>{i + 1}</span>
                {s.title}
              </h3>
              {s.content}
            </div>
          ))}
          {shown >= 3 && (
            <section className="math-jump" aria-label="Jump explorer">
              <h3>Try the 45-jump pattern</h3>
              <p aria-live="polite">
                <strong>{matchingNumbers[jump]}</strong> · {jump}{" "}
                {jump === 1 ? "jump" : "jumps"} · {jump + 1}{" "}
                {jump === 0 ? "number" : "numbers"} visited
              </p>
              <p>
                {matchingNumbers[jump]} = 9 ×{" "}
                {Math.floor(matchingNumbers[jump] / 9)} + 7<br />
                {matchingNumbers[jump]} = 5 ×{" "}
                {Math.floor(matchingNumbers[jump] / 5)} + 2
              </p>
              <div className="math-actions">
                <button
                  className="secondary-button"
                  disabled={jump === 19}
                  onClick={() => {
                    setJump((n) => Math.min(matchingNumbers.length - 1, n + 1));
                    if (jump === matchingNumbers.length - 2)
                      requestAnimationFrame(() => jumpReset.current?.focus());
                  }}
                >
                  Next match (+45)
                </button>
                <button
                  ref={jumpReset}
                  className="secondary-button"
                  onClick={() => setJump(0)}
                >
                  <RotateCcw size={15} /> Back to 142
                </button>
              </div>
              {jump === 19 && (
                <p>The next jump is 1042. Stop here: 1042 has four digits!</p>
              )}
            </section>
          )}
          <div className="math-actions">
            {shown < steps.length && (
              <>
                <button className="primary-button" onClick={() => reveal()}>
                  {shown
                    ? `Show step ${shown + 1}`
                    : "Start the guided solution"}
                  <ArrowRight size={16} />
                </button>
                <button
                  className="secondary-button"
                  onClick={() => reveal(true)}
                >
                  Show all steps
                </button>
              </>
            )}
            {shown > 0 && (
              <button
                className="math-text-button"
                onClick={() => {
                  setShown(0);
                  setJump(0);
                  requestAnimationFrame(() => solutionTitle.current?.focus());
                }}
              >
                Hide solution
              </button>
            )}
          </div>
        </section>
        <section className="math-card math-connection">
          <span className="math-kicker">
            <ShieldCheck size={16} /> CYBER CONNECTION
          </span>
          <h2>Is this cryptography?</h2>
          <p>
            It is a{" "}
            <strong>
              number puzzle using math that also appears in cryptography
            </strong>
            , the study of protecting messages.
          </p>
          <p>
            Mathematicians call remainder math{" "}
            <strong>modular arithmetic</strong>. “142 mod 9 = 7” simply says
            “142 divided by 9 leaves 7.”
          </p>
          <p>
            Combining remainder clues is an example of the{" "}
            <strong>Chinese Remainder Theorem</strong>. A more advanced version
            helps computers perform some RSA cryptography calculations
            efficiently.
          </p>
          <p className="math-tip">
            This puzzle is not an encryption method. Real cryptography needs
            much more than small-number patterns to protect information.
          </p>
          <details>
            <summary>For curious learners & teachers</summary>
            <p>
              Because 9 and 5 share no factor greater than 1, the two clues pick
              out one repeating position in every block of 45 numbers. Our
              matches are 142, 142 + 45, 142 + 2 × 45, and so on.
            </p>
            <a
              href="https://www.rfc-editor.org/rfc/rfc8017.html#section-3.2"
              target="_blank"
              rel="noreferrer"
            >
              Technical source: RSA specification (advanced; opens in a new tab)
            </a>
          </details>
        </section>
      </div>
      <p className="math-footer">
        Explore freely. This activity does not change your Academy missions or
        XP.
      </p>
    </main>
  );
}
