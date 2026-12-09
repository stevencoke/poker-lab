import { RESULTS } from "./types";
import type { ThreeBetRecord, TournamentSession } from "./types";
import { exportCSV, importCSV } from "./csv";

type DataProps = {
  records: ThreeBetRecord[];
  sessions: TournamentSession[];
  tournaments: string[];
  onDeleteTournament: (name: string) => void;
  onImportRecords?: (records: ThreeBetRecord[]) => void;
  onRenameTournament: (name: string) => void;
  onClearRecords: () => void;
};

export default function Data({
  records,
  sessions,
  tournaments,
  onDeleteTournament,
  onImportRecords,
  onRenameTournament,
  onClearRecords,
}: DataProps) {
  async function handleImport(file: File) {
    try {
      const imported = await importCSV(file);
      onImportRecords?.(imported);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "匯入失敗"
      );
    }
  }

  return (
    <section className="data-page">
      <div className="data-panel">
        <h3>資料備份</h3>
        <p>CSV 僅備份 3bet 明細。場次和歸屬資料儲存在目前的瀏覽器。</p>

        <button
          className="undo-button"
          disabled={records.length === 0}
          onClick={() => exportCSV(records)}
        >
          ↓ 匯出 CSV（{records.length} 筆）
        </button>

        <button
          className="undo-button"
          disabled={!onImportRecords}
          onClick={() =>
            document.getElementById("csv-input")?.click()
          }
        >
          ↑ 匯入 CSV
        </button>

        <input
          id="csv-input"
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";

            if (file) {
              void handleImport(file);
            }
          }}
        />
      </div>

      <div className="data-panel">
        <h3>資料重置</h3>

<button
  className="delete-button"
  disabled={records.length === 0 && sessions.length === 0}
  onClick={onClearRecords}
>
  清空所有紀錄
</button>

<p>清空會移除所有賽事類型的 3bet 紀錄和場次。CSV 只能備份 3bet 明細。</p>

</div>

<div className="data-panel">
  <h3>賽事管理</h3>

        {tournaments.map((name) => {
          const count = records.filter(
            (r) => r.tournament === name
          ).length;

          return (
            <div className="data-row" key={name}>
              <div>
                <strong>{name}</strong>
                <small>{count} 筆紀錄</small>
              </div>

              <div className="tournament-actions">
  <button
    className="rename-button"
    onClick={() => onRenameTournament(name)}
  >
    改名
  </button>

  <button
    className="delete-button"
    disabled={
      count > 0 ||
      sessions.some((session) => session.tournament === name) ||
      tournaments.length <= 1
    }
    onClick={() => onDeleteTournament(name)}
  >
    刪除
  </button>
</div>
            </div>
          );
        })}
      </div>

      <div className="data-panel">
        <h3>歷史紀錄（{records.length} 筆）</h3>

        {records.length === 0 && <p>尚無紀錄</p>}

        {[...records].reverse().map((record) => (
          <div className="data-row" key={record.id}>
            <div>
              <strong>{RESULTS[record.result]}</strong>
              <small>
                {new Date(record.timestamp).toLocaleString(
                  "zh-TW"
                )}
              </small>
            </div>

            <span>{record.tournament}</span>
          </div>
        ))}
      </div>
    </section>
  );
}