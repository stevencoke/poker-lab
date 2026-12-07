import { RESULTS } from "./types";
import type { ThreeBetRecord, ThreeBetResult } from "./types";

type StatsProps = {
  records: ThreeBetRecord[];
};

export default function Stats({ records }: StatsProps) {
  const total = records.length;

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
        <span>3bet 累積次數</span>
        <strong>{total}</strong>
      </div>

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
            className="stat-fill heads_up"
            style={{
              width: `${Math.min(total / 50, 1) * 100}%`,
            }}
          />
        </div>
      </div>
    </section>
  );
}