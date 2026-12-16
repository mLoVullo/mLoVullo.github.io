// Everything true about the made-up laundromat lives here.
// The shop's website and First Reply both read this file, so a price is only ever written once.
const SHOP = {
  name: "Second Rinse Laundromat",
  phone: "(518) 555-0142",
  // 24-hour clock, Sunday first
  hours: [[7, 20], [6, 22], [6, 22], [6, 22], [6, 22], [6, 22], [7, 21]],
  lastWash: 75, // minutes before closing
  washers: [["Small, 2 loads", 4.25], ["Medium, 4 loads", 6.5], ["Large, 6 loads", 9.0]],
  dryer: "25 cents for 6 minutes",
  fold: { perPound: 1.85, minimum: 15, rush: 10 }, // rush = same day, in by 9 am
};

const clock = (h) => `${h % 12 || 12} ${h % 24 < 12 ? "am" : "pm"}`;
const dollars = (n) => `$${n.toFixed(2)}`;

// Is the shop open at this moment? Returns the sentence shown on the page.
function openNow(now) {
  const [open, close] = SHOP.hours[now.getDay()];
  const hour = now.getHours() + now.getMinutes() / 60;
  if (hour < open) return { open: false, text: `Closed. Opens at ${clock(open)} today.` };
  if (hour >= close) return { open: false, text: `Closed. Opens at ${clock(SHOP.hours[(now.getDay() + 1) % 7][0])} tomorrow.` };
  if (hour > close - SHOP.lastWash / 60) return { open: true, text: `Open until ${clock(close)}, but too late to start a wash.` };
  return { open: true, text: `Open now, until ${clock(close)}.` };
}

// What a bag of wash and fold costs.
function foldPrice(pounds, rush) {
  const base = Math.max(pounds * SHOP.fold.perPound, SHOP.fold.minimum);
  return base + (rush ? SHOP.fold.rush : 0);
}
