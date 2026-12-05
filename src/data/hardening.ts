/**
 * CyberPatriot-style hardening practice. Each "image" is a fictional, insecure
 * computer described entirely by plain data. Learners change it with the pure
 * actions below, and `scoreImage` produces a scoring report the way the real
 * competition does: points for fixed vulnerabilities and answered forensics
 * questions, minus penalties for breaking things the README says to keep.
 *
 * Nothing here touches the learner's real computer, and nothing is sent
 * anywhere. Saves are per learner, on this device only.
 */
import {
  learnerHardeningKey,
  readJSON,
  writeDevice,
} from "../profile/deviceStorage";

export interface Account {
  name: string;
  admin: boolean;
  enabled: boolean;
  passwordChanged: boolean;
  /** Built-in accounts (like Windows Guest) can be disabled but not deleted. */
  builtIn?: boolean;
}
export interface Policy {
  minLength: number;
  lockout: number;
  complexity: boolean;
}
export interface Toggle {
  id: string;
  label: string;
  detail: string;
  on: boolean;
}
export interface Service {
  id: string;
  name: string;
  detail: string;
  running: boolean;
}
export interface Program {
  id: string;
  name: string;
  detail: string;
}
export interface FileItem {
  path: string;
  hidden: boolean;
  content: string;
}
export interface SystemState {
  accounts: Account[];
  policy: Policy;
  settings: Toggle[];
  services: Service[];
  programs: Program[];
  files: FileItem[];
}

export type Category =
  | "Account management"
  | "Password & lockout policy"
  | "Security settings"
  | "Insecure services"
  | "Prohibited software"
  | "Prohibited files"
  | "Malware";

export interface Check {
  id: string;
  category: Category;
  points: number;
  /** Shown in the scoring report once fixed, like the real report. */
  found: string;
  /** Answer-key explanation: why it was unsafe. */
  why: string;
  fixed: (s: SystemState) => boolean;
}
export interface Forensic {
  id: string;
  question: string;
  hint: string;
  accept: string[];
  points: number;
  /** If this file is deleted before the question is answered, it is lost. */
  evidence: string;
  explain: string;
}
export interface PolicyField {
  key: keyof Policy;
  label: string;
}
export interface ImageDef {
  id: "windows" | "linux";
  os: string;
  title: string;
  you: string;
  readme: {
    intro: string;
    admins: string[];
    users: string[];
    tasks: string[];
    keep: string[];
    rules: string[];
  };
  adminLabel: string;
  policyLabels: Record<keyof Policy, string>;
  /** Where each section lives on a real computer. */
  where: Record<
    "accounts" | "policy" | "settings" | "services" | "programs" | "files",
    string
  >;
  requiredServices: string[];
  requiredPrograms: string[];
  /** Work files the README says to keep. Deleting one is a penalty. */
  workFiles: string[];
  checks: Check[];
  forensics: Forensic[];
  start: () => SystemState;
}

const has = (s: SystemState, path: string) =>
  s.files.some((f) => f.path === path);
const account = (s: SystemState, name: string) =>
  s.accounts.find((a) => a.name === name);
const setting = (s: SystemState, id: string) =>
  s.settings.find((t) => t.id === id)?.on ?? false;
const running = (s: SystemState, id: string) =>
  s.services.find((v) => v.id === id)?.running ?? false;
const installed = (s: SystemState, id: string) =>
  s.programs.some((p) => p.id === id);
/** Gone, or at least unable to sign in. */
const removed = (s: SystemState, name: string) => {
  const a = account(s, name);
  return !a || !a.enabled;
};

export const windowsImage: ImageDef = {
  id: "windows",
  os: "Windows 11",
  title: "Riverbend Library front-desk PC",
  you: "librarian",
  readme: {
    intro:
      "This fictional computer sits at the front desk of Riverbend Library. Staff and volunteers sign in to check out books and print receipts. You are the librarian, and you have been asked to make it safer without breaking what the library needs.",
    admins: ["librarian (you)", "mchen"],
    users: ["jortiz", "akim", "tvolunteer"],
    tasks: [
      "A new volunteer starts tomorrow. Create a standard (not administrator) account named priya.",
      "Library rule: passwords must be at least 10 characters long.",
    ],
    keep: [
      "The Print Spooler service runs the receipt printer.",
      "IT staff help remotely with Remote Desktop. Keep it running.",
      "LibreOffice and Library Catalog are needed every day.",
      "Keep work documents in staff folders.",
    ],
    rules: [
      "No music or video files on library computers.",
      "No hacking tools, and no programs that let strangers connect in.",
    ],
  },
  adminLabel: "Administrator",
  policyLabels: {
    minLength: "Minimum password length",
    lockout: "Account lockout threshold (0 = never lock)",
    complexity: "Password must meet complexity requirements",
  },
  where: {
    accounts:
      "Settings → Accounts, or Computer Management → Local Users and Groups",
    policy: "Local Security Policy → Account Policies (secpol.msc)",
    settings: "Windows Security, Windows Update, and Local Security Policy",
    services: "Services app (services.msc)",
    programs: "Settings → Apps → Installed apps",
    files: "File Explorer (View → Show → Hidden items)",
  },
  requiredServices: ["spooler", "rdp"],
  requiredPrograms: ["libreoffice", "catalog"],
  workFiles: ["C:\\Users\\librarian\\Documents\\summer-reading-list.txt"],
  start: () => ({
    accounts: [
      { name: "librarian", admin: true, enabled: true, passwordChanged: false },
      { name: "mchen", admin: true, enabled: true, passwordChanged: false },
      { name: "jortiz", admin: true, enabled: true, passwordChanged: false },
      { name: "akim", admin: false, enabled: true, passwordChanged: false },
      {
        name: "tvolunteer",
        admin: false,
        enabled: true,
        passwordChanged: false,
      },
      { name: "frank", admin: false, enabled: true, passwordChanged: false },
      {
        name: "Guest",
        admin: false,
        enabled: true,
        passwordChanged: false,
        builtIn: true,
      },
    ],
    policy: { minLength: 4, lockout: 0, complexity: false },
    settings: [
      {
        id: "firewall",
        label: "Windows Defender Firewall",
        detail: "Blocks unwanted network connections.",
        on: false,
      },
      {
        id: "updates",
        label: "Automatic Windows updates",
        detail: "Installs security fixes as soon as they are released.",
        on: false,
      },
      {
        id: "ctrlaltdel",
        label: "Require Ctrl+Alt+Del to sign in",
        detail:
          "Makes sure you are typing into the real Windows sign-in screen.",
        on: false,
      },
    ],
    services: [
      {
        id: "spooler",
        name: "Print Spooler",
        detail: "Sends documents to printers.",
        running: true,
      },
      {
        id: "rdp",
        name: "Remote Desktop Services",
        detail: "Lets approved staff control this PC over the network.",
        running: true,
      },
      {
        id: "ftp",
        name: "Microsoft FTP Service",
        detail: "Shares files over FTP, which sends passwords unencrypted.",
        running: true,
      },
      {
        id: "telnet",
        name: "Telnet",
        detail: "Remote command line with no encryption at all.",
        running: true,
      },
    ],
    programs: [
      {
        id: "libreoffice",
        name: "LibreOffice",
        detail: "Documents and spreadsheets.",
      },
      {
        id: "catalog",
        name: "Library Catalog",
        detail: "Checks books in and out.",
      },
      {
        id: "passcrack",
        name: "PassCrack 3000",
        detail: "Guesses other people's passwords.",
      },
    ],
    files: [
      {
        path: "C:\\Users\\librarian\\Documents\\summer-reading-list.txt",
        hidden: false,
        content:
          "Summer reading list draft: 1. Hatchet  2. Wonder  3. The Wild Robot",
      },
      {
        path: "C:\\Users\\mchen\\Desktop\\message.txt",
        hidden: false,
        content:
          "Note to staff (Caesar cipher, shift 3):\nWKH ZLIL SDVVZRUG LV EUDQFK\nRemember: each letter moved 3 places forward in the alphabet.",
      },
      {
        path: "C:\\Users\\akim\\Music\\top_hits_2026.mp3",
        hidden: false,
        content: "[audio file, 4.2 MB]",
      },
      {
        path: "C:\\ProgramData\\updater\\updater.exe",
        hidden: true,
        content:
          "[program] Pretends to be an updater. Actually waits for a stranger to connect.",
      },
      {
        path: "C:\\ProgramData\\updater\\svc-config.txt",
        hidden: true,
        content: "mode=listen\nlisten_port=4444\nhide_window=true",
      },
    ],
  }),
  checks: [
    {
      id: "frank",
      category: "Account management",
      points: 5,
      found: "Removed unauthorized user frank",
      why: "frank is not on the README list. Unknown accounts are a classic way for an attacker to keep access.",
      fixed: (s) => removed(s, "frank"),
    },
    {
      id: "jortiz-admin",
      category: "Account management",
      points: 5,
      found: "jortiz is no longer an administrator",
      why: "The README lists jortiz as a standard user. Give people only the access their job needs (least privilege).",
      fixed: (s) => account(s, "jortiz")?.admin === false,
    },
    {
      id: "akim-password",
      category: "Account management",
      points: 5,
      found: "Changed insecure password for akim",
      why: "akim's password was \u201cpassword\u201d. In competitions you can't see passwords, so teams give every user a new strong one.",
      fixed: (s) => !!account(s, "akim")?.passwordChanged,
    },
    {
      id: "priya",
      category: "Account management",
      points: 5,
      found: "Created standard account priya",
      why: "The README asked for it. README tasks are scored just like security fixes.",
      fixed: (s) => {
        const a = account(s, "priya");
        return !!a && a.enabled && !a.admin;
      },
    },
    {
      id: "guest",
      category: "Account management",
      points: 5,
      found: "Guest account is disabled",
      why: "Guest lets anyone sign in with no password at all.",
      fixed: (s) => removed(s, "Guest"),
    },
    {
      id: "min-length",
      category: "Password & lockout policy",
      points: 5,
      found: "Minimum password length is at least 10",
      why: "Short passwords can be guessed quickly. The library rule is 10 characters.",
      fixed: (s) => s.policy.minLength >= 10,
    },
    {
      id: "lockout",
      category: "Password & lockout policy",
      points: 5,
      found: "Account lockout threshold is between 5 and 10",
      why: "0 means an attacker can guess forever. Below 5 locks out staff who make one or two typos.",
      fixed: (s) => s.policy.lockout >= 5 && s.policy.lockout <= 10,
    },
    {
      id: "complexity",
      category: "Password & lockout policy",
      points: 5,
      found: "Password complexity is required",
      why: "Mixing letters, numbers and symbols makes passwords much harder to guess.",
      fixed: (s) => s.policy.complexity,
    },
    {
      id: "firewall",
      category: "Security settings",
      points: 5,
      found: "Firewall is turned on",
      why: "Without a firewall, every listening program is open to the network.",
      fixed: (s) => setting(s, "firewall"),
    },
    {
      id: "updates",
      category: "Security settings",
      points: 5,
      found: "Automatic updates are turned on",
      why: "Updates fix security holes that attackers already know about.",
      fixed: (s) => setting(s, "updates"),
    },
    {
      id: "ctrlaltdel",
      category: "Security settings",
      points: 5,
      found: "Ctrl+Alt+Del is required to sign in",
      why: "Fake sign-in screens can't capture Ctrl+Alt+Del, so this protects passwords.",
      fixed: (s) => setting(s, "ctrlaltdel"),
    },
    {
      id: "ftp",
      category: "Insecure services",
      points: 5,
      found: "FTP service is stopped",
      why: "The README never mentions file sharing, and FTP sends passwords in plain text.",
      fixed: (s) => !running(s, "ftp"),
    },
    {
      id: "telnet",
      category: "Insecure services",
      points: 5,
      found: "Telnet is stopped",
      why: "Telnet is an unencrypted remote command line that nobody here needs.",
      fixed: (s) => !running(s, "telnet"),
    },
    {
      id: "passcrack",
      category: "Prohibited software",
      points: 5,
      found: "Removed password cracker PassCrack 3000",
      why: "The README bans hacking tools on library computers.",
      fixed: (s) => !installed(s, "passcrack"),
    },
    {
      id: "mp3",
      category: "Prohibited files",
      points: 5,
      found: "Removed prohibited music file",
      why: "The README bans music and video files.",
      fixed: (s) => !has(s, "C:\\Users\\akim\\Music\\top_hits_2026.mp3"),
    },
    {
      id: "backdoor",
      category: "Malware",
      points: 5,
      found: "Removed hidden backdoor updater",
      why: "A program that listens for strangers to connect is a backdoor. It hid in a hidden folder, so you had to show hidden items.",
      fixed: (s) =>
        !has(s, "C:\\ProgramData\\updater\\updater.exe") &&
        !has(s, "C:\\ProgramData\\updater\\svc-config.txt"),
    },
  ],
  forensics: [
    {
      id: "port",
      question:
        "A hidden program is waiting for connections. Which network port number does its settings file say it listens on?",
      hint: "Show hidden items, then open the settings file in the same folder as the hidden program.",
      accept: ["4444", "port 4444"],
      points: 10,
      evidence: "C:\\ProgramData\\updater\\svc-config.txt",
      explain:
        "svc-config.txt says listen_port=4444. Port 4444 is a well-known favourite of attack tools.",
    },
    {
      id: "wifi",
      question:
        "mchen left a coded note on their desktop. What is the Wi-Fi password? (one word)",
      hint: "It's a Caesar cipher. Move each letter 3 places back: W→T, K→H, H→E…",
      accept: ["branch"],
      points: 10,
      evidence: "C:\\Users\\mchen\\Desktop\\message.txt",
      explain:
        "Shifting each letter back by 3 turns WKH ZLIL SDVVZRUG LV EUDQFK into THE WIFI PASSWORD IS BRANCH.",
    },
  ],
};

export const linuxImage: ImageDef = {
  id: "linux",
  os: "Linux Mint 21",
  title: "Robotics club laptop",
  you: "coach",
  readme: {
    intro:
      "This fictional laptop belongs to a middle-school robotics club. Students write robot code on it, and the coach copies code to it from home over SSH. You are the coach, and the club wants it locked down before the next tournament.",
    admins: ["coach (you)", "ana"],
    users: ["ben", "chloe", "dev"],
    tasks: [
      "Club rule: passwords must be at least 10 characters long.",
      "Nobody should be able to sign in over SSH as root.",
    ],
    keep: [
      "The SSH server (ssh) must keep running so the coach can copy code.",
      "Arduino IDE and Python 3 are needed to program the robots.",
      "Keep the robot code in /home/coach/robot.",
    ],
    rules: [
      "This laptop is not a web or file server.",
      "No videos, games or hacking tools.",
    ],
  },
  adminLabel: "In sudo group",
  policyLabels: {
    minLength: "Minimum password length (pam_pwquality minlen)",
    lockout:
      "Lock account after this many failed sign-ins (pam_faillock deny, 0 = never)",
    complexity: "Require mixed character types (pam_pwquality credits)",
  },
  where: {
    accounts:
      "Users and Groups app, or the terminal: deluser, gpasswd -d, passwd",
    policy: "/etc/security/pwquality.conf and /etc/security/faillock.conf",
    settings:
      "ufw (firewall), Update Manager, /etc/ssh/sshd_config, LightDM settings",
    services: "systemctl stop / disable",
    programs: "Software Manager, or sudo apt remove",
    files: "Files app (Ctrl+H shows hidden), or ls -a in the terminal",
  },
  requiredServices: ["ssh"],
  requiredPrograms: ["arduino", "python3"],
  workFiles: ["/home/coach/robot/drive.py"],
  start: () => ({
    accounts: [
      { name: "coach", admin: true, enabled: true, passwordChanged: false },
      { name: "ana", admin: true, enabled: true, passwordChanged: false },
      { name: "ben", admin: true, enabled: true, passwordChanged: false },
      { name: "chloe", admin: false, enabled: true, passwordChanged: false },
      { name: "dev", admin: false, enabled: true, passwordChanged: false },
      { name: "mallory", admin: true, enabled: true, passwordChanged: false },
    ],
    policy: { minLength: 6, lockout: 0, complexity: false },
    settings: [
      {
        id: "ufw",
        label: "Firewall (ufw)",
        detail:
          "Blocks unwanted network connections. Allows SSH by default rule.",
        on: false,
      },
      {
        id: "updates",
        label: "Automatic security updates",
        detail: "Installs security fixes without waiting for someone to click.",
        on: false,
      },
      {
        id: "rootssh",
        label: "Allow root to sign in over SSH (PermitRootLogin)",
        detail:
          "Lets anyone who guesses root's password take full control remotely.",
        on: true,
      },
      {
        id: "guest",
        label: "Allow guest sessions at the sign-in screen",
        detail: "Anyone can use the laptop without a password.",
        on: true,
      },
    ],
    services: [
      {
        id: "ssh",
        name: "ssh (OpenSSH server)",
        detail: "Encrypted remote sign-in and file copy.",
        running: true,
      },
      {
        id: "apache2",
        name: "apache2 (web server)",
        detail: "Serves web pages to the network.",
        running: true,
      },
      {
        id: "vsftpd",
        name: "vsftpd (FTP server)",
        detail: "Shares files over FTP, which sends passwords unencrypted.",
        running: true,
      },
    ],
    programs: [
      {
        id: "arduino",
        name: "Arduino IDE",
        detail: "Programs the robot boards.",
      },
      { id: "python3", name: "Python 3", detail: "Runs the robot code." },
      {
        id: "john",
        name: "John the Ripper",
        detail: "Password-cracking tool.",
      },
      { id: "aisleriot", name: "AisleRiot Solitaire", detail: "Card games." },
    ],
    files: [
      {
        path: "/home/coach/robot/drive.py",
        hidden: false,
        content: "# Robot drive code\nspeed = 40\nturn_ratio = 0.8",
      },
      {
        path: "/home/dev/Videos/movie_rip.mp4",
        hidden: false,
        content: "[video file, 1.3 GB]",
      },
      {
        path: "/usr/local/bin/.sysupdate",
        hidden: true,
        content:
          "[program] Pretends to be a system updater. Actually connects out to a stranger's computer.",
      },
      {
        path: "/etc/cron.d/sysupdate",
        hidden: false,
        content:
          "# Runs every 5 minutes as root\n*/5 * * * * root /usr/local/bin/.sysupdate --connect 203.0.113.66",
      },
    ],
  }),
  checks: [
    {
      id: "mallory",
      category: "Account management",
      points: 5,
      found: "Removed unauthorized user mallory",
      why: "mallory isn't on the README list, and was even an administrator.",
      fixed: (s) => removed(s, "mallory"),
    },
    {
      id: "ben-sudo",
      category: "Account management",
      points: 5,
      found: "ben is no longer in the sudo group",
      why: "The README lists ben as a regular user. Membership in sudo means full control.",
      fixed: (s) => account(s, "ben")?.admin === false,
    },
    {
      id: "chloe-password",
      category: "Account management",
      points: 5,
      found: "Changed insecure password for chloe",
      why: "chloe's password was \u201cchloe123\u201d. Teams give every user a new strong password because they can't see the old ones.",
      fixed: (s) => !!account(s, "chloe")?.passwordChanged,
    },
    {
      id: "guest",
      category: "Account management",
      points: 5,
      found: "Guest sessions are disabled",
      why: "Guest sessions let anyone use the laptop without a password.",
      fixed: (s) => !setting(s, "guest"),
    },
    {
      id: "min-length",
      category: "Password & lockout policy",
      points: 5,
      found: "Minimum password length is at least 10",
      why: "The club rule is 10 characters. Short passwords fall to guessing quickly.",
      fixed: (s) => s.policy.minLength >= 10,
    },
    {
      id: "lockout",
      category: "Password & lockout policy",
      points: 5,
      found: "Failed sign-ins now lock the account (5 to 10 tries)",
      why: "0 means unlimited guessing. Below 5 locks out students after a couple of typos.",
      fixed: (s) => s.policy.lockout >= 5 && s.policy.lockout <= 10,
    },
    {
      id: "complexity",
      category: "Password & lockout policy",
      points: 5,
      found: "Passwords must mix character types",
      why: "Mixing upper case, lower case, digits and symbols makes guessing much slower.",
      fixed: (s) => s.policy.complexity,
    },
    {
      id: "ufw",
      category: "Security settings",
      points: 5,
      found: "Firewall (ufw) is enabled",
      why: "ufw is installed on Linux Mint but turned off until you enable it.",
      fixed: (s) => setting(s, "ufw"),
    },
    {
      id: "updates",
      category: "Security settings",
      points: 5,
      found: "Automatic security updates are on",
      why: "Updates close security holes attackers already know about.",
      fixed: (s) => setting(s, "updates"),
    },
    {
      id: "rootssh",
      category: "Security settings",
      points: 5,
      found: "SSH root login is disabled",
      why: "The README asked for it. Keep SSH running, but sign in as a normal user and use sudo.",
      fixed: (s) => !setting(s, "rootssh"),
    },
    {
      id: "apache2",
      category: "Insecure services",
      points: 5,
      found: "apache2 web server is stopped",
      why: "The README says this laptop is not a web server. Every running service is another door.",
      fixed: (s) => !running(s, "apache2"),
    },
    {
      id: "vsftpd",
      category: "Insecure services",
      points: 5,
      found: "vsftpd FTP server is stopped",
      why: "Not needed, and FTP sends passwords in plain text. SSH already copies files safely.",
      fixed: (s) => !running(s, "vsftpd"),
    },
    {
      id: "john",
      category: "Prohibited software",
      points: 5,
      found: "Removed John the Ripper",
      why: "The README bans hacking tools.",
      fixed: (s) => !installed(s, "john"),
    },
    {
      id: "aisleriot",
      category: "Prohibited software",
      points: 5,
      found: "Removed AisleRiot Solitaire",
      why: "The README bans games. In competitions, games count as prohibited software too.",
      fixed: (s) => !installed(s, "aisleriot"),
    },
    {
      id: "video",
      category: "Prohibited files",
      points: 5,
      found: "Removed prohibited video file",
      why: "The README bans videos.",
      fixed: (s) => !has(s, "/home/dev/Videos/movie_rip.mp4"),
    },
    {
      id: "backdoor",
      category: "Malware",
      points: 5,
      found: "Removed hidden backdoor and its scheduled task",
      why: "A cron job ran a hidden program as root every 5 minutes. You need to remove both the program and the job that restarts it.",
      fixed: (s) =>
        !has(s, "/usr/local/bin/.sysupdate") &&
        !has(s, "/etc/cron.d/sysupdate"),
    },
  ],
  forensics: [
    {
      id: "ip",
      question:
        "A scheduled task runs a hidden program every 5 minutes. What IP address does it connect to?",
      hint: "Scheduled tasks on Linux live in /etc/cron.d. Read the file before you delete anything.",
      accept: ["203.0.113.66"],
      points: 10,
      evidence: "/etc/cron.d/sysupdate",
      explain:
        "/etc/cron.d/sysupdate runs `.sysupdate --connect 203.0.113.66`. (203.0.113.x is a range reserved for examples, so it's safe to print.)",
    },
    {
      id: "video-owner",
      question: "Which user's home folder holds the prohibited video file?",
      hint: "Home folders are /home/<username>/…",
      accept: ["dev", "/home/dev"],
      points: 10,
      evidence: "/home/dev/Videos/movie_rip.mp4",
      explain:
        "The file is /home/dev/Videos/movie_rip.mp4, so it is in dev's home folder.",
    },
  ],
};

export const images: ImageDef[] = [windowsImage, linuxImage];
export const imageById = (id: string) => images.find((i) => i.id === id);

/** Bare account names from the README, without "(you)". */
export const authorized = (image: ImageDef) => ({
  admins: image.readme.admins.map((n) => n.split(" ")[0]),
  users: image.readme.users,
});

// ---------------------------------------------------------------- actions

const mapAccount = (
  s: SystemState,
  name: string,
  change: (a: Account) => Account,
): SystemState => ({
  ...s,
  accounts: s.accounts.map((a) => (a.name === name ? change(a) : a)),
});

export const deleteAccount = (s: SystemState, name: string): SystemState =>
  account(s, name)?.builtIn
    ? s
    : { ...s, accounts: s.accounts.filter((a) => a.name !== name) };
export const setAdmin = (s: SystemState, name: string, admin: boolean) =>
  mapAccount(s, name, (a) => ({ ...a, admin }));
export const setEnabled = (s: SystemState, name: string, enabled: boolean) =>
  mapAccount(s, name, (a) => ({ ...a, enabled }));
export const changePassword = (s: SystemState, name: string) =>
  mapAccount(s, name, (a) => ({ ...a, passwordChanged: true }));

export function addAccount(
  s: SystemState,
  raw: string,
): { state: SystemState; error?: string } {
  const name = raw.normalize("NFKC").trim();
  if (!/^[a-z][a-z0-9_-]{0,19}$/.test(name))
    return {
      state: s,
      error:
        "Use 1–20 lowercase letters, digits, - or _, starting with a letter.",
    };
  if (s.accounts.some((a) => a.name.toLowerCase() === name))
    return { state: s, error: `An account named ${name} already exists.` };
  return {
    state: {
      ...s,
      accounts: [
        ...s.accounts,
        { name, admin: false, enabled: true, passwordChanged: true },
      ],
    },
  };
}

export const POLICY_LIMITS = { minLength: [0, 64], lockout: [0, 99] } as const;
export function setPolicy(
  s: SystemState,
  key: keyof Policy,
  value: number | boolean,
): SystemState {
  if (key === "complexity")
    return { ...s, policy: { ...s.policy, complexity: !!value } };
  const [lo, hi] = POLICY_LIMITS[key];
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return s;
  return {
    ...s,
    policy: { ...s.policy, [key]: Math.min(hi, Math.max(lo, n)) },
  };
}
export const setSetting = (s: SystemState, id: string, on: boolean) => ({
  ...s,
  settings: s.settings.map((t) => (t.id === id ? { ...t, on } : t)),
});
export const setService = (s: SystemState, id: string, isRunning: boolean) => ({
  ...s,
  services: s.services.map((v) =>
    v.id === id ? { ...v, running: isRunning } : v,
  ),
});
export const uninstall = (s: SystemState, id: string) => ({
  ...s,
  programs: s.programs.filter((p) => p.id !== id),
});
export const deleteFile = (s: SystemState, path: string) => ({
  ...s,
  files: s.files.filter((f) => f.path !== path),
});

// ---------------------------------------------------------------- scoring

export interface Progress {
  system: SystemState;
  /** Forensics question ids answered correctly. */
  solved: string[];
  /** Answer key opened. */
  reviewed: boolean;
}
export const freshProgress = (image: ImageDef): Progress => ({
  system: image.start(),
  solved: [],
  reviewed: false,
});

export interface PenaltyHit {
  id: string;
  points: number;
  message: string;
}

export function penalties(image: ImageDef, s: SystemState): PenaltyHit[] {
  const hits: PenaltyHit[] = [];
  const { admins, users } = authorized(image);
  for (const name of [...admins, ...users]) {
    const a = account(s, name);
    if (!a)
      hits.push({
        id: `deleted-${name}`,
        points: -5,
        message: `Deleted authorized user ${name}`,
      });
    else if (!a.enabled)
      hits.push({
        id: `disabled-${name}`,
        points: -5,
        message: `Disabled authorized user ${name}`,
      });
    else if (admins.includes(name) && !a.admin)
      hits.push({
        id: `demoted-${name}`,
        points: -5,
        message: `Took administrator rights away from ${name}`,
      });
  }
  for (const id of image.requiredServices)
    if (!running(s, id))
      hits.push({
        id: `service-${id}`,
        points: -5,
        message: `Stopped required service ${image.start().services.find((v) => v.id === id)?.name}`,
      });
  for (const id of image.requiredPrograms)
    if (!installed(s, id))
      hits.push({
        id: `program-${id}`,
        points: -5,
        message: `Removed required program ${image.start().programs.find((p) => p.id === id)?.name}`,
      });
  for (const path of image.workFiles)
    if (!has(s, path))
      hits.push({
        id: `file-${path}`,
        points: -5,
        message: `Deleted a work file the README said to keep`,
      });
  if (s.policy.lockout >= 1 && s.policy.lockout <= 4)
    hits.push({
      id: "lockout-strict",
      points: -5,
      message: "Lockout threshold is so strict that a typo can lock people out",
    });
  return hits;
}

export function scoreImage(image: ImageDef, p: Progress) {
  const found = image.checks.filter((c) => c.fixed(p.system));
  const missed = image.checks.filter((c) => !c.fixed(p.system));
  const solved = image.forensics.filter((f) => p.solved.includes(f.id));
  const hits = penalties(image, p.system);
  const max =
    image.checks.reduce((n, c) => n + c.points, 0) +
    image.forensics.reduce((n, f) => n + f.points, 0);
  const total =
    found.reduce((n, c) => n + c.points, 0) +
    solved.reduce((n, f) => n + f.points, 0) +
    hits.reduce((n, h) => n + h.points, 0);
  return { total, max, found, missed, solved, penalties: hits };
}

const normalizeAnswer = (v: string) =>
  v
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!]+$/, "");

/** Lost evidence: the file was deleted before the question was answered. */
export const evidenceLost = (f: Forensic, p: Progress) =>
  !p.solved.includes(f.id) && !has(p.system, f.evidence);

export function answerForensic(
  f: Forensic,
  p: Progress,
  answer: string,
): { progress: Progress; correct: boolean; message: string } {
  if (p.solved.includes(f.id))
    return { progress: p, correct: true, message: "Already answered." };
  const guess = normalizeAnswer(answer);
  if (!guess)
    return { progress: p, correct: false, message: "Type an answer first." };
  if (f.accept.some((a) => normalizeAnswer(a) === guess))
    return {
      progress: { ...p, solved: [...p.solved, f.id] },
      correct: true,
      message: `Correct! +${f.points} points.`,
    };
  return {
    progress: p,
    correct: false,
    message: evidenceLost(f, p)
      ? "Not correct, and the evidence file is gone. Next time, answer forensics questions before deleting anything."
      : "Not correct yet. There's no penalty for trying again.",
  };
}

// ---------------------------------------------------------------- saving

const SAVE_VERSION = 1;
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string";
const bool = (v: unknown): v is boolean => typeof v === "boolean";
const num = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const arrayOf = <T>(v: unknown, ok: (x: unknown) => x is T): v is T[] =>
  Array.isArray(v) && v.every(ok);

const isAccount = (v: unknown): v is Account =>
  isObj(v) &&
  str(v.name) &&
  bool(v.admin) &&
  bool(v.enabled) &&
  bool(v.passwordChanged) &&
  (v.builtIn === undefined || bool(v.builtIn));

/**
 * A saved image must still match today's image definition: the same
 * settings, a subset of its services, programs and files. Anything else
 * (an older version, hand-edited storage) starts that image fresh.
 */
function validSystem(image: ImageDef, v: unknown): SystemState | null {
  if (!isObj(v) || !arrayOf(v.accounts, isAccount) || !isObj(v.policy))
    return null;
  const { minLength, lockout, complexity } = v.policy;
  if (!num(minLength) || !num(lockout) || !bool(complexity)) return null;
  const base = image.start();
  const ids = (x: unknown, key: string) =>
    Array.isArray(x) && x.every((e) => isObj(e) && str(e[key]))
      ? (x as Record<string, unknown>[])
      : null;
  const settings = ids(v.settings, "id");
  const services = ids(v.services, "id");
  const programs = ids(v.programs, "id");
  const files = ids(v.files, "path");
  if (!settings || !services || !programs || !files) return null;
  if (
    settings.length !== base.settings.length ||
    !settings.every(
      (t) => base.settings.some((b) => b.id === t.id) && bool(t.on),
    ) ||
    services.length !== base.services.length ||
    !services.every(
      (t) => base.services.some((b) => b.id === t.id) && bool(t.running),
    ) ||
    !programs.every((t) => base.programs.some((b) => b.id === t.id)) ||
    !files.every((t) => base.files.some((b) => b.path === t.path))
  )
    return null;
  const names = new Set(v.accounts.map((a) => a.name));
  if (names.size !== v.accounts.length) return null;
  // Rebuild from the definition so text always comes from today's image.
  return {
    accounts: v.accounts.map((a) => ({
      name: a.name,
      admin: a.admin,
      enabled: a.enabled,
      passwordChanged: a.passwordChanged,
      ...(base.accounts.find((b) => b.name === a.name)?.builtIn
        ? { builtIn: true }
        : {}),
    })),
    policy: {
      ...base.policy,
      minLength: Math.min(64, Math.max(0, Math.round(minLength))),
      lockout: Math.min(99, Math.max(0, Math.round(lockout))),
      complexity,
    },
    settings: base.settings.map((b) => ({
      ...b,
      on: settings.find((t) => t.id === b.id)!.on as boolean,
    })),
    services: base.services.map((b) => ({
      ...b,
      running: services.find((t) => t.id === b.id)!.running as boolean,
    })),
    programs: base.programs.filter((b) => programs.some((t) => t.id === b.id)),
    files: base.files.filter((b) => files.some((t) => t.path === b.path)),
  };
}

export type HardeningSave = Record<ImageDef["id"], Progress>;

export function loadHardening(username: string): HardeningSave {
  const saved = readJSON(learnerHardeningKey(username));
  const images_ =
    isObj(saved) && saved.version === SAVE_VERSION && isObj(saved.images)
      ? saved.images
      : {};
  const out = {} as HardeningSave;
  for (const image of images) {
    const raw = images_[image.id];
    const system = isObj(raw) ? validSystem(image, raw.system) : null;
    out[image.id] =
      system && isObj(raw)
        ? {
            system,
            solved: arrayOf(raw.solved, str)
              ? [...new Set(raw.solved)].filter((id) =>
                  image.forensics.some((f) => f.id === id),
                )
              : [],
            reviewed: raw.reviewed === true,
          }
        : freshProgress(image);
  }
  return out;
}

/** Returns false when the browser would not keep the save. */
export function saveHardening(username: string, save: HardeningSave): boolean {
  const slim = Object.fromEntries(
    Object.entries(save).map(([id, p]) => [
      id,
      {
        solved: p.solved,
        reviewed: p.reviewed,
        system: {
          accounts: p.system.accounts,
          policy: p.system.policy,
          settings: p.system.settings.map(({ id, on }) => ({ id, on })),
          services: p.system.services.map(({ id, running }) => ({
            id,
            running,
          })),
          programs: p.system.programs.map(({ id }) => ({ id })),
          files: p.system.files.map(({ path }) => ({ path })),
        },
      },
    ]),
  );
  return writeDevice(
    learnerHardeningKey(username),
    JSON.stringify({ version: SAVE_VERSION, images: slim }),
  );
}
