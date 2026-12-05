// The best score, kept in localStorage when the browser allows it and in memory when it does not.

const KEY = 'farlight-survey.best';
let fallback = 0;

export function loadBest() {
  try {
    const value = Number(window.localStorage.getItem(KEY));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  } catch {
    return fallback;
  }
}

/** Records `score` if it beats the best; returns true when it does. */
export function saveBest(score) {
  if (score <= loadBest()) return false;
  fallback = score;
  try {
    window.localStorage.setItem(KEY, String(score));
  } catch {
    // Private mode or storage off: the in-memory best still lasts this visit.
  }
  return true;
}
