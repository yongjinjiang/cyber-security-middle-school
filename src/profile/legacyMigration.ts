import { learnerStateKey, readJSON, writeDevice } from "./deviceStorage";
import type { UserProfile } from "./profile";

// V1 belonged to this specific learner. Never assign its files to a new name.
// Retain the original key as a backup; do not overwrite an existing V2 save.
const legacyProfile: UserProfile = { displayName: "Sonya", username: "sonya" };
export function migrateLegacyLearner(): UserProfile | null {
  const state = readJSON("cyber-academy-v1");
  if (
    !state ||
    typeof state !== "object" ||
    !("version" in state) ||
    state.version !== 1
  )
    return null;
  if (!readJSON(learnerStateKey(legacyProfile.username))) {
    writeDevice(
      learnerStateKey(legacyProfile.username),
      JSON.stringify({ profile: legacyProfile, state }),
    );
  }
  return legacyProfile;
}
