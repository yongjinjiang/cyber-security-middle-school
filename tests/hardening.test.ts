import { beforeEach, describe, expect, it } from "vitest";
import {
  addAccount,
  answerForensic,
  changePassword,
  deleteAccount,
  deleteFile,
  evidenceLost,
  freshProgress,
  images,
  linuxImage,
  loadHardening,
  penalties,
  saveHardening,
  scoreImage,
  setAdmin,
  setEnabled,
  setPolicy,
  setService,
  setSetting,
  uninstall,
  windowsImage,
  type ImageDef,
  type Progress,
  type SystemState,
} from "../src/data/hardening";
import { learnerHardeningKey } from "../src/profile/deviceStorage";

/** The intended solution for each image, applied with the public actions. */
const solutions: Record<ImageDef["id"], (s: SystemState) => SystemState> = {
  windows: (s) => {
    s = deleteAccount(s, "frank");
    s = setAdmin(s, "jortiz", false);
    for (const a of s.accounts) s = changePassword(s, a.name);
    s = addAccount(s, "priya").state;
    s = setEnabled(s, "Guest", false);
    s = setPolicy(s, "minLength", 12);
    s = setPolicy(s, "lockout", 5);
    s = setPolicy(s, "complexity", true);
    for (const id of ["firewall", "updates", "ctrlaltdel"])
      s = setSetting(s, id, true);
    s = setService(s, "ftp", false);
    s = setService(s, "telnet", false);
    s = uninstall(s, "passcrack");
    s = deleteFile(s, "C:\\Users\\akim\\Music\\top_hits_2026.mp3");
    s = deleteFile(s, "C:\\ProgramData\\updater\\updater.exe");
    s = deleteFile(s, "C:\\ProgramData\\updater\\svc-config.txt");
    return s;
  },
  linux: (s) => {
    s = deleteAccount(s, "mallory");
    s = setAdmin(s, "ben", false);
    for (const a of s.accounts) s = changePassword(s, a.name);
    s = setPolicy(s, "minLength", 10);
    s = setPolicy(s, "lockout", 10);
    s = setPolicy(s, "complexity", true);
    s = setSetting(s, "ufw", true);
    s = setSetting(s, "updates", true);
    s = setSetting(s, "rootssh", false);
    s = setSetting(s, "guest", false);
    s = setService(s, "apache2", false);
    s = setService(s, "vsftpd", false);
    s = uninstall(s, "john");
    s = uninstall(s, "aisleriot");
    s = deleteFile(s, "/home/dev/Videos/movie_rip.mp4");
    s = deleteFile(s, "/usr/local/bin/.sysupdate");
    s = deleteFile(s, "/etc/cron.d/sysupdate");
    return s;
  },
};
const answers: Record<string, string> = {
  port: "4444",
  wifi: "Branch",
  ip: "203.0.113.66",
  "video-owner": "dev",
};

function solveForensics(image: ImageDef, p: Progress) {
  for (const f of image.forensics)
    p = answerForensic(f, p, answers[f.id]).progress;
  return p;
}

describe.each(images)("$os practice image", (image) => {
  it("starts at 0 points with no penalties, and adds up to 100", () => {
    const r = scoreImage(image, freshProgress(image));
    expect(r.total).toBe(0);
    expect(r.max).toBe(100);
    expect(r.penalties).toEqual([]);
    expect(r.found).toEqual([]);
  });

  it("scores 100 with the intended solution, forensics first", () => {
    let p = solveForensics(image, freshProgress(image));
    p = { ...p, system: solutions[image.id](p.system) };
    const r = scoreImage(image, p);
    expect(r.missed.map((c) => c.id)).toEqual([]);
    expect(r.penalties).toEqual([]);
    expect(r.total).toBe(100);
  });

  it("loses the forensics points if the evidence is deleted first", () => {
    let p = freshProgress(image);
    p = { ...p, system: solutions[image.id](p.system) };
    for (const f of image.forensics) {
      const r = answerForensic(f, p, "wrong guess");
      expect(r.correct).toBe(false);
      // Only evidence that is part of the cleanup gets deleted.
      expect(r.message.includes("evidence file is gone")).toBe(
        evidenceLost(f, p),
      );
    }
    expect(scoreImage(image, p).total).toBe(80);
    expect(image.forensics.some((f) => evidenceLost(f, p))).toBe(true);
  });

  it("gives a unique id to every check and forensics question", () => {
    const ids = [...image.checks, ...image.forensics].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("penalties", () => {
  it("punishes deleting, disabling or demoting authorized people", () => {
    let s = windowsImage.start();
    s = deleteAccount(s, "akim");
    s = setEnabled(s, "tvolunteer", false);
    s = setAdmin(s, "mchen", false);
    expect(penalties(windowsImage, s).map((h) => h.id)).toEqual([
      "demoted-mchen",
      "deleted-akim",
      "disabled-tvolunteer",
    ]);
    expect(
      scoreImage(windowsImage, { ...freshProgress(windowsImage), system: s })
        .total,
    ).toBe(-15);
  });

  it("punishes breaking README requirements", () => {
    let s = linuxImage.start();
    s = setService(s, "ssh", false);
    s = uninstall(s, "python3");
    s = deleteFile(s, "/home/coach/robot/drive.py");
    s = setPolicy(s, "lockout", 3);
    expect(penalties(linuxImage, s).map((h) => h.points)).toEqual([
      -5, -5, -5, -5,
    ]);
    // 3 tries is a penalty and also does not earn the lockout points.
    const r = scoreImage(linuxImage, {
      ...freshProgress(linuxImage),
      system: s,
    });
    expect(r.found.map((c) => c.id)).not.toContain("lockout");
  });

  it("does not score an admin priya, and never deletes built-in Guest", () => {
    let s = windowsImage.start();
    s = addAccount(s, "priya").state;
    s = setAdmin(s, "priya", true);
    expect(windowsImage.checks.find((c) => c.id === "priya")!.fixed(s)).toBe(
      false,
    );
    expect(
      deleteAccount(s, "Guest").accounts.some((a) => a.name === "Guest"),
    ).toBe(true);
  });
});

describe("actions", () => {
  it("validates new account names", () => {
    const s = windowsImage.start();
    expect(addAccount(s, "").error).toBeTruthy();
    expect(addAccount(s, "Priya").error).toBeTruthy();
    expect(addAccount(s, "frank").error).toContain("already exists");
    expect(addAccount(s, "guest").error).toContain("already exists");
    expect(addAccount(s, " priya ").error).toBeUndefined();
  });

  it("clamps policy numbers and ignores nonsense", () => {
    const s = windowsImage.start();
    expect(setPolicy(s, "minLength", 500).policy.minLength).toBe(64);
    expect(setPolicy(s, "lockout", -3).policy.lockout).toBe(0);
    expect(setPolicy(s, "lockout", NaN)).toBe(s);
  });

  it("accepts answers regardless of case, spacing and a final full stop", () => {
    const f = windowsImage.forensics.find((q) => q.id === "wifi")!;
    const p = freshProgress(windowsImage);
    expect(answerForensic(f, p, "  BRANCH. ").correct).toBe(true);
    expect(answerForensic(f, p, "bran ch").correct).toBe(false);
  });
});

describe("saving", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  });

  it("round-trips each learner's progress separately", () => {
    const save = loadHardening("ann");
    let s = solutions.windows(save.windows.system);
    const windows = solveForensics(windowsImage, {
      ...save.windows,
      system: s,
    });
    expect(
      saveHardening("ann", {
        ...save,
        windows: { ...windows, reviewed: true },
      }),
    ).toBe(true);
    const back = loadHardening("ann");
    expect(scoreImage(windowsImage, back.windows).total).toBe(100);
    expect(back.windows.reviewed).toBe(true);
    expect(scoreImage(linuxImage, back.linux).total).toBe(0);
    expect(scoreImage(windowsImage, loadHardening("ben").windows).total).toBe(
      0,
    );
  });

  it("starts fresh from corrupt or unknown saves", () => {
    for (const raw of [
      "not json",
      JSON.stringify({ version: 99, images: {} }),
      JSON.stringify({
        version: 1,
        images: { windows: { system: { accounts: "x" } } },
      }),
      JSON.stringify({
        version: 1,
        images: {
          linux: {
            solved: ["ip", "made-up"],
            system: {
              ...linuxImage.start(),
              files: [{ path: "/etc/passwd" }],
            },
          },
        },
      }),
    ]) {
      store.set(learnerHardeningKey("cara"), raw);
      const back = loadHardening("cara");
      for (const image of images)
        expect(scoreImage(image, back[image.id]).total).toBe(0);
    }
  });

  it("drops unknown forensics ids but keeps valid ones", () => {
    const save = loadHardening("dan");
    saveHardening("dan", {
      ...save,
      linux: { ...save.linux, solved: ["ip", "ip", "nope"] },
    });
    expect(loadHardening("dan").linux.solved).toEqual(["ip"]);
  });
});
