export interface UserProfile {
  displayName: string;
  username: string;
}

export function normalizeUsername(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 32) || "student"
  );
}

export function firstName(input: string): string {
  const name = input.trim().replace(/\s+/g, " ").normalize("NFC");
  if (!name) throw new Error("Please enter your first name.");
  if (name.length > 32)
    throw new Error("Please use a first name with 32 characters or fewer.");
  if (!/^[\p{L}\p{M}0-9 '\u2019-]+$/u.test(name) || !/[\p{L}0-9]/u.test(name)) {
    throw new Error(
      "Please use letters or numbers. Spaces, hyphens, and apostrophes are also welcome.",
    );
  }
  return name;
}

export const learnerHome = (profile: UserProfile): string =>
  `/home/${profile.username}`;
export const nameIdentity = (name: string): string =>
  name.normalize("NFKC").toLowerCase();
export function isProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as UserProfile;
  try {
    return (
      typeof profile.displayName === "string" &&
      firstName(profile.displayName) === profile.displayName &&
      typeof profile.username === "string" &&
      /^[a-z0-9]{1,40}$/.test(profile.username)
    );
  } catch {
    return false;
  }
}
