import { RESULTS } from "./types";
import type { ThreeBetRecord, ThreeBetResult, TournamentSession } from "./types";

type StatsProps = {
  tournament: string;
  records: ThreeBetRecord[];
  sessions: TournamentSession[];
};

export default function Stats({ tournament, records, sessions }: StatsProps) {
  const total = records.length;

  const countsBySession = new Map(
    sessions.map((session) => [session.id, 0])
  );
  for (const record of records) {
    if (!record.sessionId) continue;
    const count = countsBySession.get(record.sessionId);
    if (count !== undefined) countsBySession.set(record.sessionId, count + 1);
  }
  const sessionTotal = [...countsBySession.values()].reduce((sum, count) => sum + count, 0);

  function count(result: ThreeBetResult) {
    return records.filter((r) => r.result === result).length;
  }

  function percentage(value: number) {
    return total === 0 ? 0 : (value / total) * 100;
  }

  const foldRate = percentage(count("all_fold"));
  const multiwayRate = percentage(
    count("three_way") + count("four_plus")
  );

  return (
    <section className="stats-page">
      <div className="stats-total">
        <span>{tournament} 賽事累積 3bet</span>
        <strong>{total} 次</strong>
      </div>

      <section className="stats-breakdown">
        <h3>場次統計</h3>
        <p>已記錄場次：{sessions.length} 場</p>
        {sessions.length > 0 && (
          <>
            <p>場次內 3bet：{sessionTotal} 次</p>
            <p>已記錄場次平均：{(sessionTotal / sessions.length).toFixed(1)} 次</p>
            {[...sessions].reverse().map((session) => (
              <div className="stat-label" key={session.id}>
                <span>{new Date(session.startedAt).toLocaleString("zh-TW")}</span>
                <span>{countsBySession.get(session.id)} 次</span>
              </div>
            ))}
          </>
        )}
      </section>

      <div className="stats-overview">
        <div className="stat-card">
          <span>直接棄牌率</span>
          <strong className="green-text">
            {foldRate.toFixed(1)}%
          </strong>
        </div>

        <div className="stat-card">
          <span>多人底池率</span>
          <strong>
            {multiwayRate.toFixed(1)}%
          </strong>
        </div>
      </div>

      <div className="stats-breakdown">
        {(Object.keys(RESULTS) as ThreeBetResult[]).map(
          (result) => {
            const amount = count(result);
            const rate = percentage(amount);

            return (
              <div className="stat-row" key={result}>
                <div className="stat-label">
                  <span>{RESULTS[result]}</span>
                  <span>
                    {amount} 次 · {rate.toFixed(1)}%
                  </span>
                </div>

                <div className="stat-track">
                  <div
                    className={`stat-fill ${result}`}
                    style={{ width: `${rate}%` }}
                  />
                </div>
              </div>
            );
          }
        )}
      </div>

      <div className="sample-progress">
        <span>第一階段樣本目標</span>
        <strong>{total} / 50</strong>

        <div className="stat-track">
          <div
            className="stat-fill"
            style={{
              width: `${Math.min(total / 50, 1) * 100}%`,
            }}
          />
        </div>
      </div>
    </section>
  );
}