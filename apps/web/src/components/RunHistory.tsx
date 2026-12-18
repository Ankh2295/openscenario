import type { RunState } from '@openscenario/engine';
import { cafe } from '@openscenario/scenarios';
import { money, signedMoney } from '../format';

export function RunHistory({ run }: { run: RunState }) {
  const points = [cafe.startingCashCents, ...run.history.map((day) => day.cashAfterCents)];
  const min = Math.min(...points) - 10000;
  const max = Math.max(...points) + 10000;
  const path = points
    .map(
      (value, index) =>
        `${index === 0 ? 'M' : 'L'}${20 + (index / Math.max(1, points.length - 1)) * 560},${130 - ((value - min) / (max - min)) * 110}`,
    )
    .join(' ');
  return (
    <section className="history-card" aria-labelledby="history-heading">
      <div className="history-heading">
        <div>
          <span className="eyebrow">ONE DAY AT A TIME</span>
          <h2 id="history-heading">Your story so far.</h2>
        </div>
        <span className={`profit-badge ${run.cashCents < cafe.startingCashCents ? 'loss' : ''}`}>
          {signedMoney(run.cashCents - cafe.startingCashCents)} overall
        </span>
      </div>
      <svg
        className="cash-chart"
        viewBox="0 0 600 154"
        role="img"
        aria-label={`Cash history from ${money(points[0])} to ${money(points.at(-1)!)} over ${run.history.length} days. Exact daily values are available in the day-by-day ledger below.`}
      >
        <path d="M20 20H580M20 75H580M20 130H580" stroke="#d7ddcf" strokeDasharray="3 5" />
        <path
          d={path}
          fill="none"
          stroke="#42624f"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.length === 1 && <circle cx="20" cy="75" r="4" fill="#42624f" />}
        <text x="20" y="151" fill="#697362" fontSize="9">
          Opening day
        </text>
        <text x="580" y="151" textAnchor="end" fill="#697362" fontSize="9">
          {run.history.length ? `Day ${run.history.length}` : 'Your next chapter awaits'}
        </text>
      </svg>
      {run.history.length ? (
        <details className="ledger">
          <summary>
            Open the day-by-day ledger <span>{run.history.length} days</span>
          </summary>
          <div className="table-scroll">
            <table>
              <caption className="sr-only">
                Daily revenue, expenses, profit, and closing cash
              </caption>
              <thead>
                <tr>
                  <th>DAY</th>
                  <th>REVENUE</th>
                  <th>COSTS</th>
                  <th>PROFIT</th>
                  <th>CASH</th>
                </tr>
              </thead>
              <tbody>
                {run.history.map((day) => (
                  <tr key={day.day}>
                    <th>{day.day}</th>
                    <td>{money(day.revenueCents)}</td>
                    <td>{money(day.expenseCents)}</td>
                    <td>{signedMoney(day.profitCents)}</td>
                    <td>{money(day.cashAfterCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : (
        <p className="empty-history">
          The first mark on the chart is yours to make. Open your café to begin.
        </p>
      )}
    </section>
  );
}
