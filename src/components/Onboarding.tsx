import { useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck, Terminal } from "lucide-react";
import { firstName } from "../profile/profile";
export function Onboarding({
  onStart,
  onCancel,
}: {
  onStart: (name: string) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      onStart(firstName(name));
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Please try your first name again.",
      );
    }
  }
  return (
    <main className="onboarding">
      <section className="onboarding-card" aria-labelledby="welcome-title">
        <span className="brand-icon">
          <Terminal size={29} />
        </span>
        <div className="eyebrow">CYBER TERMINAL ACADEMY</div>
        <h1 id="welcome-title">
          {onCancel ? "A new explorer?" : "Welcome to Cyber Security Lab!"}
        </h1>
        <p>
          {onCancel
            ? "Enter your first name to start exploring or return to your saved journey."
            : "Learn Linux commands and cybersecurity concepts by exploring a safe virtual computer."}
        </p>
        <form onSubmit={submit} noValidate>
          <label htmlFor="learner-name">What should we call you?</label>
          <input
            id="learner-name"
            aria-label="First name"
            autoFocus
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            maxLength={32}
            placeholder="First name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            aria-invalid={!!error}
            aria-describedby={error ? "name-error" : "profile-privacy"}
          />
          {error && (
            <p id="name-error" className="name-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="primary-button">
            Start Learning
            <ArrowRight size={18} />
          </button>
        </form>
        <p id="profile-privacy" className="onboarding-privacy">
          <ShieldCheck size={16} />
          Your name and progress stay on this device. No account is required.
        </p>
        {onCancel && (
          <button
            type="button"
            className="text-button onboarding-back"
            onClick={onCancel}
          >
            Back to my workspace
          </button>
        )}
      </section>
    </main>
  );
}
