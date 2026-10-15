import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Clock3, RotateCcw, TerminalSquare, X } from "lucide-react";
import { FINAL_TEST_BANK } from "../data/finalTest";
import { formatTestTime } from "../data/finalTestState";
import type { FinalTestController } from "../hooks/useFinalTest";
import { useSandbox } from "../hooks/useSandbox";
import type { UserProfile } from "../profile/profile";
import { Rich } from "./Rich";
import { Terminal } from "./Terminal";
import { TestCountdown } from "./TestCountdown";
import "../final-test.css";

export function FinalTestHomeCard({ test, onOpen }: { test: FinalTestController; onOpen: () => void }) {
  const { attempt } = test;
  const result = attempt.result;
  return <section className="test-home-card" aria-label="Final test result">
    <span className="test-home-icon"><ClipboardCheck size={24} /></span>
    <div>
      <h2>{result ? "Your final test result" : "Command final test"}</h2>
      {result ? <p><strong>Score {result.correct}/{result.total} · {Math.round(result.correct / result.total * 100)}%</strong><span>Time spent {formatTestTime(result.usedMs)}</span></p>
        : attempt.status === "running" ? <p>In progress · <TestCountdown attempt={attempt} /> left. Your answers are saved.</p>
          : <p>20 questions · 30 minutes · Use your learning resources. Start when you are ready.</p>}
    </div>
    <button className="secondary-button" onClick={onOpen}>{result ? "View test result" : attempt.status === "running" ? "Resume test" : "Open final test"}<ArrowRight size={16} /></button>
  </section>;
}

export function FinalTestView({ test, profile, visible }: { test: FinalTestController; profile: UserProfile; visible: boolean }) {
  const { attempt, questions, dispatch } = test;
  const [confirm, setConfirm] = useState(false);
  const [helperOpened, setHelperOpened] = useState(false);
  const [helperVisible, setHelperVisible] = useState(false);
  const sandbox = useSandbox(profile);
  const heading = useRef<HTMLHeadingElement>(null);
  const helper = useRef<HTMLDivElement>(null);
  const helperButton = useRef<HTMLButtonElement>(null);
  const confirmation = useRef<HTMLElement>(null);
  const index = Math.max(0, questions.findIndex(q => q.id === attempt.questionId));
  const question = questions[index];
  const selected = attempt.answers[question.id];
  const answered = Object.keys(attempt.answers).length;
  const submitted = attempt.status === "submitted";
  const reviewAvailable = attempt.bankVersion === FINAL_TEST_BANK;
  const showingQuestions = attempt.status !== "idle" && attempt.screen === "questions" && reviewAvailable;

  useEffect(() => {
    if (visible) heading.current?.focus({ preventScroll: true });
  }, [visible, attempt.questionId, attempt.screen, attempt.status]);
  useEffect(() => {
    if (attempt.status !== "running") setConfirm(false);
  }, [attempt.status]);
  useEffect(() => {
    if (confirm && visible) confirmation.current?.focus();
  }, [confirm, visible]);
  const navigate = (id: string) => dispatch({ type: "navigate", questionId: id });

  return <main className="test-page" hidden={!visible}>
    <header className="test-hero">
      <span className="test-kicker"><ClipboardCheck size={17} /> YOUR COMMAND CHECKPOINT</span>
      <h1>Final test</h1>
      <p>Think it through. Try a command. Show what you have learned.</p>
    </header>
    {test.notice && <p className="test-notice" role="status">{test.notice}</p>}
    {test.storageError && <p className="test-notice" role="alert">Test saving unavailable — keep this browser tab open. Your test stays here while you explore the app.</p>}

    {attempt.status === "idle" && <section className="test-card test-start">
      <span className="test-start-icon"><Clock3 size={30} /></span>
      <h2 ref={heading} tabIndex={-1}>Ready when you are, {profile.displayName}.</h2>
      <p>You have <strong>30 minutes for {questions.length} multiple-choice questions</strong>. Each question has one correct answer and is worth one point.</p>
      <ul>
        <li>Read one question at a time. Use the numbered buttons to jump around and change any answer before submitting.</li>
        <li>Visit Academy, Command slides, Keyboard tricks, Fun math, or the Field guide anytime. Your question and answers stay in place.</li>
        <li>Open the practice REPL below a question to experiment. Your learning files and XP stay safe.</li>
        <li>The clock keeps running while you explore, switch learners, or close the page. At 30 minutes, your saved answers are submitted automatically.</li>
        <li>Unanswered questions score zero. You can review every question after submitting. One final attempt is saved for this learner on this device.</li>
      </ul>
      <button className="primary-button" onClick={test.start}>Begin 30-minute test <ArrowRight size={17} /></button>
    </section>}

    {submitted && (attempt.screen === "summary" || !reviewAvailable) && <section className="test-card test-result" aria-label="Test summary">
      <span className="test-start-icon"><ClipboardCheck size={30} /></span>
      <h2 ref={heading} tabIndex={-1}>Your final test result</h2>
      <p>{attempt.result!.reason === "timeout" ? "Time is up. Your saved answers were submitted automatically." : "Test submitted. Your result is saved."}</p>
      <div className="test-result-numbers">
        <div><strong>{attempt.result!.correct}/{attempt.result!.total}</strong><span>Score · {Math.round(attempt.result!.correct / attempt.result!.total * 100)}%</span></div>
        <div><strong>{formatTestTime(attempt.result!.usedMs)}</strong><span>Time spent</span></div>
      </div>
      <p>You can also find this result on the Academy home page.</p>
      {reviewAvailable ? <button className="primary-button" onClick={() => dispatch({ type: "review" })}>Review answers <ArrowRight size={17} /></button>
        : <p>The question bank has changed since this test. Your original score and time are preserved; review of this older paper is unavailable.</p>}
    </section>}

    <div className="test-layout" hidden={!showingQuestions}>
      <aside className="test-card test-navigation">
        <span className="test-kicker">{submitted ? "REVIEW YOUR ANSWERS" : "YOUR PROGRESS"}</span>
        <h2>{submitted ? `${attempt.result!.correct}/${attempt.result!.total} correct` : `${answered}/${questions.length} answered`}</h2>
        {!submitted && <div className="test-progress"><span style={{ width: `${answered / questions.length * 100}%` }} /></div>}
        <p>Jump to any question</p>
        <nav className="test-question-grid" aria-label="Question navigation">
          {questions.map((q, i) => {
            const answer = attempt.answers[q.id];
            const status = answer === undefined ? "unanswered" : submitted ? answer === q.answer ? "correct" : "incorrect" : "answered";
            return <button key={q.id} onClick={() => navigate(q.id)}
              className={`test-jump is-${status}`} aria-current={q.id === attempt.questionId ? "step" : undefined}
              aria-label={`Question ${i + 1}, ${status}`}>
              {i + 1}<span aria-hidden="true">{status === "correct" ? "✓" : status === "incorrect" ? "×" : status === "answered" ? "•" : ""}</span>
            </button>;
          })}
        </nav>
        <p className="test-nav-legend">{submitted ? "✓ Correct · × Incorrect · No mark: unanswered" : "• Answered · No mark: unanswered"}</p>
        {submitted ? <button className="secondary-button" onClick={() => dispatch({ type: "summary" })}>Back to result</button>
          : <button className="primary-button" onClick={() => setConfirm(true)}>Submit test</button>}
        {!submitted && <p className="test-small-note">Use any learning tab. The timer keeps running.</p>}
      </aside>
      <section className="test-card test-question" aria-label="Current question">
        <div className="test-question-meta"><span>QUESTION {index + 1} OF {questions.length}</span><span>{question.topic}</span></div>
        <h2 ref={showingQuestions ? heading : undefined} tabIndex={-1}><Rich text={question.prompt} /></h2>
        {question.context && <pre className="test-context">{question.context}</pre>}
        <fieldset className="test-options" disabled={submitted}>
          <legend className="test-sr-only">Choose one answer for question {index + 1}</legend>
          {question.options.map((option, i) => <label key={`${question.id}-${i}`} className={`test-option ${selected === i ? "is-selected" : ""} ${submitted && i === question.answer ? "is-correct" : ""} ${submitted && selected === i && i !== question.answer ? "is-incorrect" : ""}`}>
            <input type="radio" name={`final-test-${question.id}`} checked={selected === i} onChange={() => dispatch({ type: "answer", questionId: question.id, choice: i })} />
            <span className="test-option-letter" aria-hidden="true">{"ABCD"[i]}</span>
            <span><Rich text={option} /></span>
            {submitted && i === question.answer && <Check size={18} aria-label="Correct answer" />}
          </label>)}
        </fieldset>
        {submitted && <div className="test-explanation">
          <strong>{selected === undefined ? "Unanswered" : selected === question.answer ? "Correct" : "Incorrect"} · Correct answer: {"ABCD"[question.answer]}</strong>
          <p>Your answer: {selected === undefined ? "No answer selected" : `${"ABCD"[selected]}. ${question.options[selected].replaceAll("`", "")}`}</p>
          <p><Rich text={question.why} /></p>
        </div>}
        <div className="test-question-actions">
          <button className="secondary-button" disabled={index === 0} onClick={() => navigate(questions[index - 1].id)}><ArrowLeft size={16} /> Previous</button>
          <span>{index + 1} / {questions.length}</span>
          <button className="secondary-button" disabled={index === questions.length - 1} onClick={() => navigate(questions[index + 1].id)}>Next <ArrowRight size={16} /></button>
        </div>
        {!submitted && confirm && <section ref={confirmation} tabIndex={-1} className="test-confirm" aria-label="Confirm test submission">
          <h3>Submit your final answers?</h3>
          <p>{questions.length - answered} unanswered {questions.length - answered === 1 ? "question" : "questions"} will score zero. Answers lock after submission. The timer is still running.</p>
          <div><button className="secondary-button" onClick={() => setConfirm(false)}>Keep working</button><button className="primary-button" onClick={() => dispatch({ type: "submit" })}>Confirm submission</button></div>
        </section>}
        <div className="test-helper-controls">
          <button ref={helperButton} className="secondary-button" aria-expanded={helperVisible} aria-controls={helperOpened ? "test-repl" : undefined} onClick={() => {
            setHelperOpened(true); setHelperVisible(v => !v);
            if (!helperVisible) requestAnimationFrame(() => helper.current?.querySelector<HTMLInputElement>("input")?.focus());
          }}><TerminalSquare size={17} />{helperVisible ? "Hide practice REPL" : "Open practice REPL"}</button>
          <p>Try any supported command. {submitted ? "Keep exploring at your own pace." : "Your test timer keeps running."}</p>
        </div>
        {helperOpened && <div id="test-repl" ref={helper} hidden={!helperVisible} className="test-helper">
          <div className="test-helper-heading"><strong>Practice REPL</strong><button className="text-button" onClick={sandbox.reset}><RotateCcw size={14} /> Reset helper</button><button className="icon-button" aria-label="Close practice REPL" onClick={() => { setHelperVisible(false); helperButton.current?.focus(); }}><X size={18} /></button></div>
          <p>One shared sandbox for this test. Files and command history stay while you visit learning tabs. Reloading or switching learners clears this practice sandbox; your test answers stay saved.</p>
          <Terminal key={sandbox.generation} profile={profile} session={sandbox.session} onRun={sandbox.run} onClear={() => sandbox.run("clear", false)} />
        </div>}
      </section>
    </div>
  </main>;
}
