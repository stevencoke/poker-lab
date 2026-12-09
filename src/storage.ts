import type { ThreeBetRecord, TournamentSession } from "./types";
import { DEFAULT_TOURNAMENTS } from "./types";

const SESSIONS_KEY = "poker-lab-sessions";
const RECORDS_KEY = "poker-lab-records";
const TOURNAMENTS_KEY = "poker-lab-tournaments";
const SELECTED_KEY = "poker-lab-selected-tournament";

export function loadRecords(): ThreeBetRecord[] {
  const data = localStorage.getItem(RECORDS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveRecords(records: ThreeBetRecord[]) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

export function loadSessions(): TournamentSession[] {
  const data = localStorage.getItem(SESSIONS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveSessions(sessions: TournamentSession[]) {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function loadTournaments(): string[] {
  const data = localStorage.getItem(TOURNAMENTS_KEY);
  return data ? JSON.parse(data) : [...DEFAULT_TOURNAMENTS];
}

export function saveTournaments(tournaments: string[]) {
  localStorage.setItem(
    TOURNAMENTS_KEY,
    JSON.stringify(tournaments)
  );
}

export function loadSelectedTournament(): string {
  return localStorage.getItem(SELECTED_KEY) ?? "3400";
}

export function saveSelectedTournament(tournament: string) {
  localStorage.setItem(SELECTED_KEY, tournament);
}