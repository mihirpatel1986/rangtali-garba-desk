// Central source of truth for prices, capacity and cancellation fee.
export const PRICES = Object.freeze({
  Single: 400,
  Couple: 700,
  Kids: 150
});

export const PLACES = Object.freeze({
  Single: 200,
  Couple: 100,
  Kids: 8
});

export const CANCEL_FEE = 50;
export const GROUP_DISCOUNT_RATE = 0.10;
export const PARKING_CHARGE = 100;

export function calculatePrice(category, passes, parking = false) {
  if (!Object.hasOwn(PRICES, category)) {
    throw new Error("Please choose a valid pass category.");
  }
  const subtotal = PRICES[category] * passes;
  const discount = passes >= 5 ? subtotal * GROUP_DISCOUNT_RATE : 0;
  const parkingAmount = parking ? PARKING_CHARGE : 0;
  return {
    subtotal,
    discount,
    parkingAmount,
    total: subtotal - discount + parkingAmount
  };
}
