import { cafe } from '@openscenario/scenarios';

export const money = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: cafe.currency }).format(
    cents / 100,
  );
export const signedMoney = (cents: number) => `${cents > 0 ? '+' : ''}${money(cents)}`;
