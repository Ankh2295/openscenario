import { useEffect, useRef } from 'react';
import { ArrowRight, Check, Leaf, Receipt, Smile, Users } from 'lucide-react';
import type { DayReport } from '@openscenario/engine';
import { money, signedMoney } from '../format';

export function DailyReport({
  report,
  nextDay,
  onContinue,
}: {
  report: DayReport;
  nextDay: number | null;
  onContinue: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [report.day]);
  return (
    <section className="report-card" aria-labelledby="report-heading">
      <div className="card-kicker">
        <span className="step-number">
          <Check size={12} />
        </span>{' '}
        THE DAILY DEBRIEF
      </div>
      <h2 ref={heading} tabIndex={-1} id="report-heading">
        Day {report.day}, in the books.
      </h2>
      <p className="card-description">
        Every day tells you something. Here’s what yours had to say.
      </p>
      <div className="report-metrics">
        <div>
          <span>REVENUE</span>
          <strong>{money(report.revenueCents)}</strong>
        </div>
        <div>
          <span>EXPENSES</span>
          <strong>{money(report.expenseCents)}</strong>
        </div>
        <div className={report.profitCents >= 0 ? 'positive' : 'negative'}>
          <span>DAILY PROFIT</span>
          <strong data-testid="report-profit">{signedMoney(report.profitCents)}</strong>
        </div>
      </div>
      <div className="table-scroll">
        <table className="sales-table">
          <caption className="sr-only">Day {report.day} sales by product</caption>
          <thead>
            <tr>
              <th>THE MENU</th>
              <th>DEMAND</th>
              <th>SOLD</th>
              <th>UNSOLD</th>
            </tr>
          </thead>
          <tbody>
            {report.products.map((product) => (
              <tr key={product.id}>
                <th>{product.name}</th>
                <td>{product.demand}</td>
                <td>
                  {product.sold}
                  <small> / {product.stock}</small>
                </td>
                <td>{product.waste}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="report-subheading">What shaped your day</h3>
      <div className="report-insights">
        <p>
          <Users size={16} />
          <span>
            You served <strong>{report.totalSold} items</strong> with capacity for {report.capacity}
            .{' '}
            {report.unserved
              ? `${report.unserved} potential item purchases went unfilled because of stock or capacity.`
              : 'Every item your customers wanted was available.'}
          </span>
        </p>
        <p>
          <Leaf size={16} />
          <span>
            Unsold supplies cost <strong>{money(report.wasteCostCents)}</strong>. This is already
            included in expenses, not charged twice.
          </span>
        </p>
        <p>
          <Smile size={16} />
          <span>
            Satisfaction was <strong>{report.satisfaction}%</strong>. Reputation moved from{' '}
            {report.reputationBefore} to {report.reputationAfter}.
          </span>
        </p>
        <p>
          <Receipt size={16} />
          <span>
            Expenses: supplies {money(report.stockCostCents)}, team {money(report.wageCents)}, rent{' '}
            {money(report.rentCents)}
            {report.eventCostCents ? `, repairs ${money(report.eventCostCents)}` : ''}.
          </span>
        </p>
      </div>
      <div className="report-event">
        <span>TODAY’S BACKDROP</span>
        <p>{report.event.title}</p>
        <small>
          {Math.round(report.event.demandMultiplier * 100)}% neighborhood demand · seeded variation
          included
        </small>
      </div>
      {nextDay && (
        <button
          className="button primary open-day"
          onClick={onContinue}
          aria-label={`Plan day ${nextDay}`}
        >
          A fresh page. Plan day {nextDay} <ArrowRight size={16} />
        </button>
      )}
    </section>
  );
}
