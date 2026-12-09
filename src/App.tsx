import { useState, useEffect } from "react";
import { RESULTS } from "./types";
import type { ThreeBetRecord, ThreeBetResult } from "./types";
import {
  loadSessions,
  saveSessions,
  loadRecords,
  saveRecords,
  loadTournaments,
  saveTournaments,
  loadSelectedTournament,
  saveSelectedTournament,
} from "./storage";
import Stats from "./Stats";
import Data from "./Data";
import "./App.css";

function App() {
  const [page, setPage] = useState<
    "record" | "stats" | "data"
  >("record");

  const [sessions, setSessions] = useState(loadSessions);
  const [records, setRecords] = useState(loadRecords);
  const [tournaments, setTournaments] = useState(loadTournaments);
  const [tournament, setTournament] = useState(loadSelectedTournament);

  const [enabledSessionId, setEnabledSessionId] = useState<string>();
  const [newTournament, setNewTournament] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "add" | "undo";
    message: string;
    id: string;
  } | null>(null);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  useEffect(() => {
    saveTournaments(tournaments);
  }, [tournaments]);

  useEffect(() => {
    saveSelectedTournament(tournament);
  }, [tournament]);

  useEffect(() => {
    if (!feedback) return;

    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [feedback]);

  function showFeedback(
    type: "add" | "undo",
    message: string
  ) {
    setFeedback({
      type,
      message,
      id: crypto.randomUUID(),
    });
  }

  function normalize(value: string) {
    return value.replace(/\s+/g, "").toLowerCase();
  }

  const latestSession = sessions.at(-1);
  const unfinishedSession =
    latestSession?.tournament === tournament && !latestSession.ended
      ? latestSession
      : undefined;

  const currentSession =
    unfinishedSession?.id === enabledSessionId ? unfinishedSession : undefined;

  function startSession() {
    const session = {
      id: crypto.randomUUID(),
      tournament,
      startedAt: new Date().toISOString(),
    };

    setSessions((previous) => [...previous, session]);
    setEnabledSessionId(session.id);
    setFeedback(null);
  }

  function endSession() {
    setSessions((previous) =>
      previous.map((session) =>
        session.id === currentSession?.id ? { ...session, ended: true } : session
      )
    );
  }

  function addRecord(result: ThreeBetResult) {
    if (!currentSession) return;

    const record: ThreeBetRecord = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      tournament,
      result,
      sessionId: currentSession.id,
    };

    setRecords((prev) => [...prev, record]);

    showFeedback(
      "add",
      `✓ 已紀錄：${RESULTS[result]}`
    );
  }

  function undoLastRecord() {
    const last = records[records.length - 1];

    if (!last) return;

    setRecords((prev) => prev.slice(0, -1));

    showFeedback(
      "undo",
      `↶ 已撤銷：${last.tournament} · ${RESULTS[last.result]}`
    );
  }

  function addTournament() {
    const name = newTournament?.trim();

    if (!name) return;
    setNewTournament(null);

    const existing = tournaments.find(
      (item) => normalize(item) === normalize(name)
    );

    if (existing) {
      setTournament(existing);
      return;
    }

    setTournaments((prev) => [...prev, name]);
    setTournament(name);
  }

  function renameTournament(oldName: string) {
  const newName = window
    .prompt("請輸入新的賽事名稱", oldName)
    ?.trim();

  if (!newName || newName === oldName) return;

  const duplicate = tournaments.some(
    (name) =>
      name !== oldName &&
      normalize(name) === normalize(newName)
  );

  if (duplicate) {
    window.alert("此賽事名稱已存在");
    return;
  }

  setTournaments((prev) =>
    prev.map((name) =>
      name === oldName ? newName : name
    )
  );

  setRecords((prev) =>
    prev.map((record) =>
      record.tournament === oldName
        ? { ...record, tournament: newName }
        : record
    )
  );

  setSessions((prev) =>
    prev.map((session) =>
      session.tournament === oldName
        ? { ...session, tournament: newName }
        : session
    )
  );

  if (tournament === oldName) {
    setTournament(newName);
  }
}
  function clearAllRecords() {
    if (records.length === 0 && sessions.length === 0) return;

    const confirmed = window.confirm(
      `確定清空所有賽事類型的 ${records.length} 筆 3bet 紀錄和 ${sessions.length} 場場次？\n\n` +
      "賽事類型名稱會保留。CSV 只能備份 3bet 明細，清空後無法用 CSV 還原場次。"
    );

    if (!confirmed) return;

    setRecords([]);
    setSessions([]);
    setFeedback(null);

    window.alert("3bet 紀錄與場次已清空，賽事類型名稱已保留。");
  }

  function deleteTournament(name: string) {
    if (tournaments.length <= 1) return;

    if (
      records.some((record) => record.tournament === name) ||
      sessions.some((session) => session.tournament === name)
    ) {
      return;
    }

    if (!window.confirm(`確定刪除賽事「${name}」？`)) {
      return;
    }

    const remaining = tournaments.filter(
      (item) => item !== name
    );

    setTournaments(remaining);

    if (tournament === name) {
      setTournament(remaining[0]);
    }
  }

  function handleImportRecords(imported: ThreeBetRecord[]) {
    const existingIds = new Set(records.map((r) => r.id));
    const updatedTournaments = [...tournaments];
    const newRecords: ThreeBetRecord[] = [];

    for (const record of imported) {
      if (existingIds.has(record.id)) continue;

      existingIds.add(record.id);

      let name = updatedTournaments.find(
        (item) =>
          normalize(item) === normalize(record.tournament)
      );

      if (!name) {
        name = record.tournament.trim();
        updatedTournaments.push(name);
      }

      newRecords.push({
        ...record,
        tournament: name,
      });
    }

    const skipped = imported.length - newRecords.length;

    if (newRecords.length === 0) {
      window.alert(`沒有新紀錄，略過 ${skipped} 筆。`);
      return;
    }

    if (
      !window.confirm(
        `新增 ${newRecords.length} 筆紀錄，略過 ${skipped} 筆重複紀錄。確定匯入？`
      )
    ) {
      return;
    }

    const merged = [...records, ...newRecords].sort(
      (a, b) =>
        Date.parse(a.timestamp) - Date.parse(b.timestamp)
    );

    setRecords(merged);
    setTournaments(updatedTournaments);

    window.alert(`成功匯入 ${newRecords.length} 筆紀錄！`);
  }

  const currentRecords = records.filter(
    (record) => record.tournament === tournament
  );

  const lastRecord = records[records.length - 1];

  return (
    <main className="app">
      <header className="app-header">
        <h1>Poker Lab</h1>
        <span>v0.1</span>
      </header>

      <nav className="page-nav">
        <button
          className={page === "record" ? "active" : ""}
          onClick={() => setPage("record")}
        >
          紀錄
        </button>

        <button
          className={page === "stats" ? "active" : ""}
          onClick={() => setPage("stats")}
        >
          統計
        </button>

        <button
          className={page === "data" ? "active" : ""}
          onClick={() => setPage("data")}
        >
          資料
        </button>
      </nav>

      <h2>3bet Tracker</h2>

      {page !== "data" && (
        <section className="tournament-selector">
          <label htmlFor="tournament">賽事類型</label>

          <select
            id="tournament"
            value={tournament}
            onChange={(e) => setTournament(e.target.value)}
          >
            {tournaments.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="加類型（新增賽事類型）"
            aria-expanded={newTournament !== null}
            onClick={() => setNewTournament(newTournament === null ? "" : null)}
          >
            ＋ 加類型
          </button>

          {newTournament !== null && (
            <form
              className="tournament-form"
              onSubmit={(event) => {
                event.preventDefault();
                addTournament();
              }}
            >
              <input
                aria-label="新賽事類型名稱"
                placeholder="輸入賽事類型名稱"
                value={newTournament}
                onChange={(event) => setNewTournament(event.target.value)}
                autoFocus
              />
              <button type="submit" disabled={!newTournament.trim()}>新增</button>
              <button type="button" onClick={() => setNewTournament(null)}>取消</button>
            </form>
          )}
        </section>
      )}

      {page === "record" && (
        <>
          <section className="session-controls" aria-label="場次紀錄">
            <span>
              {currentSession
                ? `本場 3bet：${currentRecords.filter((record) => record.sessionId === currentSession.id).length} 次`
                : unfinishedSession
                  ? "上次場次尚未結束"
                  : "請先按「開始新一場」才能記錄 3bet"}
            </span>
            <button type="button" onClick={startSession}>開始新一場</button>
            {unfinishedSession && !currentSession && (
              <button type="button" onClick={() => setEnabledSessionId(unfinishedSession.id)}>
                繼續本場
              </button>
            )}
            {currentSession && (
              <button type="button" onClick={endSession}>結束本場</button>
            )}
          </section>

          <section className="result-grid">
            {(Object.keys(RESULTS) as ThreeBetResult[]).map(
              (result) => (
                <button
                  key={result}
                  className={`result-button ${result}`}
                  disabled={!currentSession}
                  onClick={() => addRecord(result)}
                >
                  {RESULTS[result]}
                </button>
              )
            )}
          </section>

          <button
            className="undo-button"
            onClick={undoLastRecord}
            disabled={records.length === 0}
          >
            ↶ 撤銷最後一筆
          </button>

          <div className="feedback-area" role="status">
            {feedback && (
              <div
                key={feedback.id}
                className={`feedback-message ${feedback.type}`}
              >
                {feedback.message}
              </div>
            )}
          </div>

          <section className="record-summary">
            <p>賽事：{tournament}</p>
            <p>{tournament} 賽事累積 3bet：{currentRecords.length} 次</p>
            <p>
              最後一筆：
              {lastRecord
                ? `${lastRecord.tournament} · ${RESULTS[lastRecord.result]}`
                : "尚無紀錄"}
            </p>
          </section>
        </>
      )}

      {page === "stats" && (
        <Stats
          tournament={tournament}
          records={currentRecords}
          sessions={sessions.filter((session) => session.tournament === tournament)}
        />
      )}

      {page === "data" && (
        <Data
          records={records}
          sessions={sessions}
          tournaments={tournaments}
          onDeleteTournament={deleteTournament}
          onImportRecords={handleImportRecords}
          onRenameTournament={renameTournament}
          onClearRecords={clearAllRecords}
        />
      )}
    </main>
  );
}

export default App;