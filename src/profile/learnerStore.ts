import {
  firstName,
  isProfile,
  nameIdentity,
  normalizeUsername,
  type UserProfile,
} from "./profile";
import {
  learnerStateKey,
  readDevice,
  readJSON,
  writeDevice,
} from "./deviceStorage";
import { migrateLegacyLearner } from "./legacyMigration";
export const CURRENT_PROFILE_KEY = "cyberlab.profile.current";
export const PROFILES_KEY = "cyberlab.profiles";
export function savedLearners(): UserProfile[] {
  const raw = readJSON(PROFILES_KEY);
  const profiles: UserProfile[] = Array.isArray(raw)
    ? raw.filter(isProfile)
    : [];
  const legacy = migrateLegacyLearner();
  if (legacy && !profiles.some((p) => p.username === legacy.username))
    profiles.push(legacy);
  return profiles;
}
export function currentLearner(): UserProfile | null {
  const current = readJSON(CURRENT_PROFILE_KEY);
  return isProfile(current) ? current : null;
}
export function selectLearner(input: string): {
  profile: UserProfile;
  saved: boolean;
} {
  const displayName = firstName(input);
  const profiles = savedLearners();
  const current = currentLearner();
  if (current && !profiles.some((p) => p.username === current.username))
    profiles.push(current);
  let profile = profiles.find(
    (p) => nameIdentity(p.displayName) === nameIdentity(displayName),
  );
  if (!profile) {
    const base = normalizeUsername(displayName);
    let username = base;
    let suffix = 2;
    // Different first names may normalize to the same username (or student).
    // Give them distinct save keys rather than accidentally sharing progress.
    while (
      profiles.some((p) => p.username === username) ||
      readDevice(learnerStateKey(username)) !== null
    )
      username = base + suffix++;
    profile = { displayName, username };
    profiles.push(profile);
  }
  const profilesSaved = writeDevice(PROFILES_KEY, JSON.stringify(profiles));
  const currentSaved = writeDevice(
    CURRENT_PROFILE_KEY,
    JSON.stringify(profile),
  );
  return { profile, saved: profilesSaved && currentSaved };
}
