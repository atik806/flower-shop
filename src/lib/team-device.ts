const KEY = "phoolghor-team-device";

/** Called once the admin has recognised a team member: this browser's shop visits are no longer counted. */
export function markTeamDevice() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Storage blocked: the visits are counted, nothing else changes.
  }
}

export function isTeamDevice() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
