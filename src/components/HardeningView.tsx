import { useState, type ReactNode } from "react";
import {
  Ban,
  Check,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lightbulb,
  Lock,
  RotateCcw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  addAccount,
  answerForensic,
  authorized,
  changePassword,
  deleteAccount,
  deleteFile,
  evidenceLost,
  freshProgress,
  images,
  loadHardening,
  POLICY_LIMITS,
  saveHardening,
  scoreImage,
  setAdmin,
  setEnabled,
  setPolicy,
  setService,
  setSetting,
  uninstall,
  type HardeningSave,
  type ImageDef,
  type Progress,
  type SystemState,
} from "../data/hardening";
import type { UserProfile } from "../profile/profile";
import "../hardening.css";

function Section({
  id,
  icon,
  title,
  where,
  children,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  where: string;
  children: ReactNode;
}) {
  return (
    <section className="hard-card hard-section" aria-labelledby={`hard-${id}`}>
      <h3 id={`hard-${id}`}>
        {icon}
        {title}
      </h3>
      <p className="hard-where">
        <span>On a real computer:</span> {where}
      </p>
      {children}
    </section>
  );
}

export function HardeningView({ profile }: { profile: UserProfile }) {
  const [save, setSave] = useState<HardeningSave>(() =>
    loadHardening(profile.username),
  );
  const [saved, setSaved] = useState(true);
  const [imageId, setImageId] = useState<ImageDef["id"]>("windows");
  const image = images.find((i) => i.id === imageId)!;
  const progress = save[imageId];
  const s = progress.system;
  const report = scoreImage(image, progress);

  const [showHidden, setShowHidden] = useState(false);
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [nameError, setNameError] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<
    Record<string, { correct: boolean; message: string }>
  >({});
  const [confirmReset, setConfirmReset] = useState(false);

  const commit = (next: Progress) => {
    const all = { ...save, [imageId]: next };
    setSave(all);
    setSaved(saveHardening(profile.username, all));
  };
  const change = (fn: (s: SystemState) => SystemState) =>
    commit({ ...progress, system: fn(s) });
  const switchImage = (id: ImageDef["id"]) => {
    setImageId(id);
    setOpenFile(null);
    setNewName("");
    setNameError("");
    setFeedback({});
    setConfirmReset(false);
  };
  const { admins, users } = authorized(image);
  const files = s.files.filter((f) => showHidden || !f.hidden);
  const hiddenCount = s.files.length - files.length;
  const opened = s.files.find((f) => f.path === openFile);

  return (
    <main className="hard-page">
      <header className="hard-hero">
        <div>
          <span className="hard-kicker">
            <ShieldCheck size={16} /> CYBERPATRIOT-STYLE PRACTICE
          </span>
          <h1>Hardening lab</h1>
          <p>
            Secure a pretend computer the way CyberPatriot teams do. Read the
            README, answer the forensics questions first, then find and fix
            what's unsafe without breaking what people need.
          </p>
        </div>
        <span className="hard-level">Grades 7–8 · Defense</span>
      </header>

      <div className="hard-images" role="group" aria-label="Practice image">
        {images.map((i) => (
          <button
            key={i.id}
            aria-pressed={i.id === imageId}
            onClick={() => switchImage(i.id)}
          >
            <strong>{i.os}</strong>
            <span>{i.title}</span>
            <small>{scoreImage(i, save[i.id]).total} / 100</small>
          </button>
        ))}
      </div>

      <div className="hard-layout">
        <div className="hard-main">
          <section
            className="hard-card hard-readme"
            aria-labelledby="hard-readme"
          >
            <span className="hard-kicker">README · READ THIS FIRST</span>
            <h2 id="hard-readme">{image.title}</h2>
            <p>{image.readme.intro}</p>
            <div className="hard-readme-grid">
              <div>
                <h3>Authorized administrators</h3>
                <ul>
                  {image.readme.admins.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
                <h3>Authorized users</h3>
                <ul>
                  {image.readme.users.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Your tasks</h3>
                <ul>
                  {image.readme.tasks.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
                <h3>Must keep working</h3>
                <ul>
                  {image.readme.keep.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
                <h3>Not allowed</h3>
                <ul>
                  {image.readme.rules.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section
            className="hard-card hard-forensics"
            aria-labelledby="hard-forensics"
          >
            <span className="hard-kicker">
              <Search size={15} /> FORENSICS QUESTIONS · 10 POINTS EACH
            </span>
            <h2 id="hard-forensics">Investigate before you delete</h2>
            <p>
              Real teams answer these first. If you delete the evidence, the
              answer is gone with it.
            </p>
            {image.forensics.map((f, n) => {
              const done = progress.solved.includes(f.id);
              const lost = evidenceLost(f, progress);
              const fb = feedback[f.id];
              return (
                <form
                  key={f.id}
                  className={`hard-question ${done ? "is-done" : ""}`}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    const r = answerForensic(f, progress, answers[f.id] ?? "");
                    if (r.progress !== progress) commit(r.progress);
                    setFeedback((m) => ({ ...m, [f.id]: r }));
                  }}
                >
                  <label htmlFor={`hard-q-${f.id}`}>
                    <strong>Question {n + 1}.</strong> {f.question}
                  </label>
                  {done ? (
                    <p className="hard-ok">
                      <Check size={15} /> Solved · +{f.points} points
                    </p>
                  ) : (
                    <div className="hard-inline">
                      <input
                        id={`hard-q-${f.id}`}
                        autoComplete="off"
                        value={answers[f.id] ?? ""}
                        onChange={(e) =>
                          setAnswers((m) => ({ ...m, [f.id]: e.target.value }))
                        }
                        placeholder="Your answer"
                      />
                      <button className="primary-button" type="submit">
                        Submit answer
                      </button>
                    </div>
                  )}
                  {lost && (
                    <p className="hard-warn">
                      <ShieldAlert size={15} /> The evidence file was deleted
                      before this question was answered.
                    </p>
                  )}
                  {!done && (
                    <details>
                      <summary>
                        <Lightbulb size={14} /> Hint
                      </summary>
                      <p>{f.hint}</p>
                    </details>
                  )}
                  <p
                    role="status"
                    className={fb ? (fb.correct ? "hard-ok" : "hard-no") : ""}
                  >
                    {fb?.message}
                  </p>
                </form>
              );
            })}
          </section>

          <Section
            id="accounts"
            icon={<Users size={18} />}
            title="Users and accounts"
            where={image.where.accounts}
          >
            <p className="hard-tip">
              You can't see anyone's password, so give each user a new strong
              one. That's always safe.
            </p>
            <ul className="hard-list">
              {s.accounts.map((a) => (
                <li key={a.name} className={a.enabled ? "" : "is-off"}>
                  <div>
                    <strong>{a.name}</strong>
                    <span>
                      {a.admin ? image.adminLabel : "Standard user"}
                      {a.enabled ? "" : " · disabled"}
                      {a.passwordChanged ? " · new password set" : ""}
                      {a.builtIn ? " · built-in" : ""}
                    </span>
                  </div>
                  <div className="hard-actions">
                    <button
                      className="secondary-button"
                      aria-label={`${a.admin ? "Remove admin from" : "Make admin"} ${a.name}`}
                      onClick={() =>
                        change((x) => setAdmin(x, a.name, !a.admin))
                      }
                    >
                      {a.admin ? "Remove admin" : "Make admin"}
                    </button>
                    <button
                      className="secondary-button"
                      disabled={a.passwordChanged}
                      aria-label={`Set new password for ${a.name}`}
                      onClick={() => change((x) => changePassword(x, a.name))}
                    >
                      <KeyRound size={14} /> New password
                    </button>
                    <button
                      className="secondary-button"
                      aria-label={`${a.enabled ? "Disable" : "Enable"} ${a.name}`}
                      onClick={() =>
                        change((x) => setEnabled(x, a.name, !a.enabled))
                      }
                    >
                      {a.enabled ? "Disable" : "Enable"}
                    </button>
                    {!a.builtIn && (
                      <button
                        className="secondary-button hard-danger"
                        aria-label={`Delete account ${a.name}`}
                        onClick={() => change((x) => deleteAccount(x, a.name))}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <form
              className="hard-inline"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const r = addAccount(s, newName);
                setNameError(r.error ?? "");
                if (!r.error) {
                  change(() => r.state);
                  setNewName("");
                }
              }}
            >
              <label htmlFor="hard-new-user" className="hard-sr-only">
                New account name
              </label>
              <input
                id="hard-new-user"
                autoComplete="off"
                placeholder="new account name"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  setNameError("");
                }}
              />
              <button className="primary-button" type="submit">
                <UserPlus size={15} /> Add standard user
              </button>
            </form>
            <p role="status" className={nameError ? "hard-no" : ""}>
              {nameError}
            </p>
          </Section>

          <Section
            id="policy"
            icon={<Lock size={18} />}
            title="Password and lockout policy"
            where={image.where.policy}
          >
            <div className="hard-policy">
              {(["minLength", "lockout"] as const).map((key) => (
                <label key={key}>
                  <span>{image.policyLabels[key]}</span>
                  <input
                    type="number"
                    min={POLICY_LIMITS[key][0]}
                    max={POLICY_LIMITS[key][1]}
                    value={s.policy[key]}
                    onChange={(e) =>
                      e.target.value !== "" &&
                      change((x) => setPolicy(x, key, Number(e.target.value)))
                    }
                  />
                </label>
              ))}
              <label className="hard-check">
                <input
                  type="checkbox"
                  checked={s.policy.complexity}
                  onChange={(e) =>
                    change((x) => setPolicy(x, "complexity", e.target.checked))
                  }
                />
                <span>{image.policyLabels.complexity}</span>
              </label>
            </div>
          </Section>

          <Section
            id="settings"
            icon={<ShieldCheck size={18} />}
            title="Security settings"
            where={image.where.settings}
          >
            <ul className="hard-list">
              {s.settings.map((t) => (
                <li key={t.id}>
                  <label className="hard-check">
                    <input
                      type="checkbox"
                      checked={t.on}
                      onChange={(e) =>
                        change((x) => setSetting(x, t.id, e.target.checked))
                      }
                    />
                    <span>
                      <strong>{t.label}</strong>
                      <small>{t.detail}</small>
                    </span>
                  </label>
                  <span className={`hard-pill ${t.on ? "on" : ""}`}>
                    {t.on ? "On" : "Off"}
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            id="services"
            icon={<Server size={18} />}
            title="Services"
            where={image.where.services}
          >
            <ul className="hard-list">
              {s.services.map((v) => (
                <li key={v.id} className={v.running ? "" : "is-off"}>
                  <div>
                    <strong>{v.name}</strong>
                    <span>{v.detail}</span>
                  </div>
                  <div className="hard-actions">
                    <span className={`hard-pill ${v.running ? "on" : ""}`}>
                      {v.running ? "Running" : "Stopped"}
                    </span>
                    <button
                      className="secondary-button"
                      aria-label={`${v.running ? "Stop" : "Start"} ${v.name}`}
                      onClick={() =>
                        change((x) => setService(x, v.id, !v.running))
                      }
                    >
                      {v.running ? "Stop" : "Start"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            id="programs"
            icon={<Ban size={18} />}
            title="Installed programs"
            where={image.where.programs}
          >
            <ul className="hard-list">
              {s.programs.map((p) => (
                <li key={p.id}>
                  <div>
                    <strong>{p.name}</strong>
                    <span>{p.detail}</span>
                  </div>
                  <button
                    className="secondary-button hard-danger"
                    aria-label={`Uninstall ${p.name}`}
                    onClick={() => change((x) => uninstall(x, p.id))}
                  >
                    <Trash2 size={14} /> Uninstall
                  </button>
                </li>
              ))}
            </ul>
            <p className="hard-tip">Uninstalling can't be undone here.</p>
          </Section>

          <Section
            id="files"
            icon={<FileText size={18} />}
            title="Files"
            where={image.where.files}
          >
            <label className="hard-check">
              <input
                type="checkbox"
                checked={showHidden}
                onChange={(e) => setShowHidden(e.target.checked)}
              />
              <span>
                {showHidden ? <Eye size={15} /> : <EyeOff size={15} />} Show
                hidden files and folders
              </span>
            </label>
            {!showHidden && hiddenCount > 0 && (
              <p className="hard-tip">Some files are hidden from view.</p>
            )}
            <ul className="hard-list hard-files">
              {files.map((f) => (
                <li key={f.path}>
                  <code>{f.path}</code>
                  <div className="hard-actions">
                    <button
                      className="secondary-button"
                      aria-label={`Open ${f.path}`}
                      aria-expanded={openFile === f.path}
                      onClick={() =>
                        setOpenFile(openFile === f.path ? null : f.path)
                      }
                    >
                      {openFile === f.path ? "Close" : "Open"}
                    </button>
                    <button
                      className="secondary-button hard-danger"
                      aria-label={`Delete ${f.path}`}
                      onClick={() => {
                        change((x) => deleteFile(x, f.path));
                        if (openFile === f.path) setOpenFile(null);
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                  {opened && opened.path === f.path && (
                    <pre
                      className="hard-file"
                      aria-label={`Contents of ${f.path}`}
                    >
                      {opened.content}
                    </pre>
                  )}
                </li>
              ))}
            </ul>
            <p className="hard-tip">
              Deleting can't be undone here, just like on a real computer.
            </p>
          </Section>
        </div>

        <aside className="hard-side">
          <section
            className="hard-card hard-report"
            aria-labelledby="hard-report"
          >
            <span className="hard-kicker">SCORING REPORT</span>
            <h2 id="hard-report">{image.os}</h2>
            <p className="hard-total" role="status">
              <strong>{report.total}</strong> of {report.max} points
            </p>
            <div className="hard-meter" aria-hidden="true">
              <span
                style={{
                  width: `${(Math.max(0, report.total) / report.max) * 100}%`,
                }}
              />
            </div>
            <p>
              {report.found.length} of {image.checks.length} vulnerabilities
              fixed · {report.solved.length} of {image.forensics.length}{" "}
              forensics answered
            </p>
            {report.penalties.length > 0 && (
              <ul
                className="hard-report-list hard-penalties"
                aria-label="Penalties"
              >
                {report.penalties.map((h) => (
                  <li key={h.id}>
                    <span>{h.points}</span> {h.message}
                  </li>
                ))}
              </ul>
            )}
            <ul className="hard-report-list" aria-label="Points earned">
              {report.solved.map((f) => (
                <li key={f.id}>
                  <span>+{f.points}</span> Forensics question{" "}
                  {image.forensics.indexOf(f) + 1} correct
                </li>
              ))}
              {report.found.map((c) => (
                <li key={c.id}>
                  <span>+{c.points}</span> {c.found}
                </li>
              ))}
            </ul>
            <p className="hard-tip">
              Like the real report, it shows what you fixed, never what's left.
            </p>
            {!saved && (
              <p className="hard-warn">
                Saving unavailable. Keep this tab open.
              </p>
            )}
            <div className="hard-report-actions">
              <button
                className="secondary-button"
                aria-expanded={progress.reviewed}
                onClick={() =>
                  commit({ ...progress, reviewed: !progress.reviewed })
                }
              >
                {progress.reviewed ? "Hide answer key" : "Show answer key"}
              </button>
              {confirmReset ? (
                <>
                  <button
                    className="primary-button"
                    onClick={() => {
                      commit(freshProgress(image));
                      setConfirmReset(false);
                      setFeedback({});
                      setAnswers({});
                      setOpenFile(null);
                    }}
                  >
                    Yes, restore the original image
                  </button>
                  <button
                    className="secondary-button"
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  className="secondary-button"
                  onClick={() => setConfirmReset(true)}
                >
                  <RotateCcw size={14} /> Reset image
                </button>
              )}
            </div>
          </section>

          {progress.reviewed && (
            <section className="hard-card hard-key" aria-labelledby="hard-key">
              <span className="hard-kicker">ANSWER KEY</span>
              <h2 id="hard-key">Every scored item</h2>
              <ul>
                {image.checks.map((c) => {
                  const ok = report.found.includes(c);
                  return (
                    <li key={c.id} className={ok ? "is-done" : ""}>
                      <strong>
                        {ok ? "✓" : "○"} {c.found} ({c.points})
                      </strong>
                      <small>{c.category}</small>
                      <p>{c.why}</p>
                    </li>
                  );
                })}
                {image.forensics.map((f, n) => {
                  const ok = progress.solved.includes(f.id);
                  return (
                    <li key={f.id} className={ok ? "is-done" : ""}>
                      <strong>
                        {ok ? "✓" : "○"} Forensics question {n + 1} ({f.points})
                      </strong>
                      <small>Forensics</small>
                      <p>{f.explain}</p>
                    </li>
                  );
                })}
              </ul>
              <h3>Traps (penalties)</h3>
              <p>
                Lose 5 points for deleting, disabling or demoting{" "}
                {[...admins, ...users].join(", ")}; for stopping a service or
                removing a program the README needs; for deleting work files;
                and for a lockout threshold under 5.
              </p>
            </section>
          )}

          <section className="hard-card hard-about">
            <span className="hard-kicker">ABOUT THE REAL COMPETITION</span>
            <h2>How CyberPatriot rounds work</h2>
            <ul>
              <li>
                Teams of 2–6 students (up to 5 at once) and an adult coach.
              </li>
              <li>
                Each round is one 4-hour block. Teams secure Windows and Linux
                virtual machines worth 100 points each.
              </li>
              <li>
                A Cisco networking quiz and Packet Tracer task add 30 points per
                round.
              </li>
              <li>
                The scoring report updates live. Penalties appear when you break
                something the README needs.
              </li>
              <li>
                Write down every change you make. If your score drops, you'll
                know what to undo.
              </li>
            </ul>
            <p className="hard-tip">
              Everything on this page is fictional. Nothing on your real
              computer changes, and nothing is sent anywhere.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
