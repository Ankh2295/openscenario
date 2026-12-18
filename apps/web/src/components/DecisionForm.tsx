import { useState, type FormEvent } from 'react';
import { ArrowRight, Coffee, Croissant, Users, Info } from 'lucide-react';
import {
  defaultDecision,
  quotePlan,
  validateDecision,
  type Decision,
  type RunState,
} from '@openscenario/engine';
import { cafe } from '@openscenario/scenarios';
import { money } from '../format';

export function DecisionForm({
  run,
  onOpen,
}: {
  run: RunState;
  onOpen: (decision: Decision) => void;
}) {
  const previous = run.history.at(-1)?.decision ?? defaultDecision(cafe);
  const [staff, setStaff] = useState(previous.staff);
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(
      cafe.products.map((product) => [
        product.id,
        {
          price: (previous.products[product.id].priceCents / 100).toFixed(2),
          stock: String(previous.products[product.id].stock),
        },
      ]),
    ),
  );
  const candidate = {
    staff,
    products: Object.fromEntries(
      cafe.products.map((product) => [
        product.id,
        {
          priceCents:
            draft[product.id].price.trim() === ''
              ? 0
              : Math.round(Number(draft[product.id].price) * 100),
          stock: draft[product.id].stock.trim() === '' ? -1 : Number(draft[product.id].stock),
        },
      ]),
    ),
  };
  let validation = '';
  let quote: ReturnType<typeof quotePlan> | null = null;
  try {
    validateDecision(cafe, candidate);
    quote = quotePlan(cafe, run, candidate);
  } catch {
    validation = 'Enter a valid menu price and a whole-number stock count from 0 to 500.';
  }
  const overBudget = quote ? quote.totalCents > run.cashCents : false;
  const update = (id: string, key: 'price' | 'stock', value: string) =>
    setDraft((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!quote || validation || overBudget) return;
    onOpen(validateDecision(cafe, candidate));
  };
  return (
    <form className="plan-card" onSubmit={submit} aria-labelledby="plan-heading">
      <div className="card-kicker">
        <span className="step-number">01</span> A FEW SMALL DECISIONS
      </div>
      <h2 id="plan-heading">Make today yours.</h2>
      <p className="card-description">Set your menu, stock the shelves, and put the kettle on.</p>
      <div className="menu-heading">
        <span>TODAY’S MENU</span>
        <span>PRICE / STOCK</span>
      </div>
      {cafe.products.map((product, index) => {
        const Icon = index === 0 ? Coffee : Croissant;
        return (
          <fieldset className="product-plan" key={product.id}>
            <legend>
              <span className="product-icon">
                <Icon size={20} />
              </span>
              <span>
                {product.name}
                <small>{money(product.unitCostCents)} per unit to buy</small>
              </span>
            </legend>
            <div className="product-inputs">
              <label>
                Menu price{' '}
                <span className="input-wrap">
                  <span>$</span>
                  <input
                    aria-label={`${product.name} price`}
                    type="number"
                    step="0.01"
                    min={product.minPriceCents / 100}
                    max={product.maxPriceCents / 100}
                    value={draft[product.id].price}
                    onChange={(event) => update(product.id, 'price', event.target.value)}
                    required
                  />
                </span>
              </label>
              <label>
                Order for today{' '}
                <span className="input-wrap">
                  <input
                    aria-label={`${product.name} stock`}
                    type="number"
                    step="1"
                    min="0"
                    max="500"
                    value={draft[product.id].stock}
                    onChange={(event) => update(product.id, 'stock', event.target.value)}
                    required
                  />
                  <span>units</span>
                </span>
              </label>
            </div>
          </fieldset>
        );
      })}
      <div className="staff-plan">
        <div>
          <Users size={19} />
          <span>
            Your team<small>{money(cafe.staffWageCents)} per barista / day</small>
          </span>
        </div>
        <select
          aria-label="Baristas on shift"
          value={staff}
          onChange={(event) => setStaff(Number(event.target.value))}
        >
          {Array.from({ length: cafe.maxStaff }, (_, index) => index + 1).map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'barista' : 'baristas'}
            </option>
          ))}
        </select>
      </div>
      <div className="capacity-note">
        <Info size={13} />
        <span>
          Your team can serve up to <strong>{staff * cafe.capacityPerStaff} items</strong> today.
        </span>
      </div>
      <div className="budget-box">
        <div>
          <span>Supplies</span>
          <span>{quote ? money(quote.stockCostCents) : '—'}</span>
        </div>
        <div>
          <span>Team + rent</span>
          <span>{quote ? money(quote.wageCents + quote.rentCents) : '—'}</span>
        </div>
        {!!quote?.eventCostCents && (
          <div>
            <span>Today’s repair</span>
            <span>{money(quote.eventCostCents)}</span>
          </div>
        )}
        <div className="budget-total">
          <strong>To open your doors</strong>
          <strong>{quote ? money(quote.totalCents) : '—'}</strong>
        </div>
      </div>
      {validation && (
        <p className="form-error" role="alert">
          {validation}
        </p>
      )}
      {overBudget && quote && (
        <p className="form-error" role="alert">
          Over budget by {money(quote.totalCents - run.cashCents)}. Reduce your order or team size.
        </p>
      )}
      <button
        className="button primary open-day"
        type="submit"
        disabled={!quote || !!validation || overBudget}
        aria-label={`Open day ${run.day}`}
      >
        Open for business <ArrowRight size={17} />
      </button>
      <p className="form-footnote">
        All supplies are bought today. Unsold items become waste; they do not carry over.
      </p>
    </form>
  );
}
