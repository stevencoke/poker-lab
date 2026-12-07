import { useState, useEffect } from "react";
import { RESULTS } from "./types";
import type { ThreeBetRecord, ThreeBetResult } from "./types";
import {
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

  const [records, setRecords] = useState(loadRecords);
  const [tournaments, setTournaments] = useState(loadTournaments);
  const [tournament, setTournament] = useState(loadSelectedTournament);

  const [feedback, setFeedback] = useState<{
    type: "add" | "undo";
    message: string;
    id: string;
  } | null>(null);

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

  function addRecord(result: ThreeBetResult) {
    const record: ThreeBetRecord = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      tournament,
      result,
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
    const name = window.prompt("請輸入錦標賽名稱")?.trim();

    if (!name) return;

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

  if (tournament === oldName) {
    setTournament(newName);
  }
}
function clearAllRecords() {
  if (records.length === 0) return;

  const confirmed = window.confirm(
    `確定清空全部 ${records.length} 筆紀錄？\n\n` +
    "所有賽事的統計與歷史紀錄都會被清除，" +
    "但賽事名稱會保留。\n\n" +
    "請確認你已經匯出 CSV 備份。"
  );

  if (!confirmed) return;

  setRecords([]);
  setFeedback(null);

  window.alert("所有紀錄已清空，賽事名稱已保留。");
}
  function deleteTournament(name: string) {
    if (tournaments.length <= 1) return;

    if (records.some((r) => r.tournament === name)) {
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
          <label>賽事類型</label>

          <select
            value={tournament}
            onChange={(e) => setTournament(e.target.value)}
          >
            {tournaments.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <button onClick={addTournament}>
            ＋ 新增
          </button>
        </section>
      )}

      {page === "record" && (
        <>
          <section className="result-grid">
            {(Object.keys(RESULTS) as ThreeBetResult[]).map(
              (result) => (
                <button
                  key={result}
                  className={`result-button ${result}`}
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
            <p>3bet 累積次數：{currentRecords.length}</p>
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
        <Stats records={currentRecords} />
      )}

      {page === "data" && (
        <Data
          records={records}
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