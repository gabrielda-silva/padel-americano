import type { TournamentState } from '../types/tournament';

const STORAGE_KEY = 'padel-americano:state:v1';
export const STATE_VERSION = 2;

export function saveTournamentState(state: TournamentState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadTournamentState(): TournamentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TournamentState;
    if (!parsed || parsed.version !== STATE_VERSION) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearTournamentState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
