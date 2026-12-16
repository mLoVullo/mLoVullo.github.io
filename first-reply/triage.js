// First Reply: reads one customer message, sorts it, and drafts an answer from the shop's own rules.
// There is no AI in here. It's word matching, and it's the score an AI version would have to beat.

// Each topic has clue words with points, and an answer built only from shop.js.
const TOPICS = {
  "Machine took money": {
    clues: [[/\b(ate|took|stole|swallowed|kept) (my|the) (money|quarters|card|\$?\d+)/i, 3], [/refund|money back/i, 2], [/(didn'?t|did not|won'?t|never) (start|run|spin|turn on)/i, 2], [/charged (me )?twice|double charged/i, 3]],
    answer: () => `I'm sorry the machine let you down. What's the number on the front of it, and about how much did it take? We'll check it and get back to you about your money.`,
  },
  "Hours": {
    clues: [[/what time|how late|hours\b/i, 2], [/\b(open|close|closing|closed)\b/i, 2], [/last wash/i, 3]],
    answer: () => `We're open ${clock(SHOP.hours[1][0])} to ${clock(SHOP.hours[1][1])} Monday to Friday, ${clock(SHOP.hours[6][0])} to ${clock(SHOP.hours[6][1])} Saturday, and ${clock(SHOP.hours[0][0])} to ${clock(SHOP.hours[0][1])} Sunday. Please start your last wash ${SHOP.lastWash} minutes before we close.`,
  },
  "Prices": {
    clues: [[/how much|price|pricing|cost|rates?\b/i, 3], [/per pound|a pound/i, 2], [/minimum/i, 1]],
    answer: () => `Washers run ${SHOP.washers.map(([n, p]) => `${dollars(p)} (${n.toLowerCase()})`).join(", ")}. Dryers are ${SHOP.dryer}. Wash and fold is ${dollars(SHOP.fold.perPound)} a pound with a ${dollars(SHOP.fold.minimum)} minimum.`,
  },
  "Wash and fold": {
    clues: [[/wash (and|&) fold|drop[- ]?off|drop (it|them|this|my)/i, 2], [/(is|are) my (clothes|laundry|order|bag).{0,20}(ready|done)|pick ?up/i, 3], [/same[- ]day|rush/i, 3]],
    answer: () => `Wash and fold is usually ready the next day. For same day, drop it off by 9 am and add ${dollars(SHOP.fold.rush)}. If you're asking about a bag that's already here, send me the name on it and I'll check.`,
  },
  "Lost or damaged": {
    clues: [[/\b(lost|missing|left (my|a|some)|forgot|can'?t find)\b/i, 3], [/\b(ruined|shrunk|shrank|stain(ed)?|bleach(ed)?|ripped|torn|burn(ed|t)? (a )?hole)\b/i, 3]],
    answer: () => `I'm sorry about that. Can you tell me what the item is, what day it was, and which machine or order it was with? Someone from the shop will look into it and call you back.`,
  },
};

// Anything here goes straight to a person, whatever else the message says.
const URGENT = [
  [/\b(smoke|smoking|fire|sparks?|burning smell|gas smell|smell(s|ed)? (like )?(gas|burning))\b/i, "possible fire or gas"],
  [/\b(flood|flooding|water (is )?(everywhere|all over)|leak(ing)?)\b/i, "water on the floor"],
  [/\b(hurt|injur|bleeding|shock(ed)? me|ambulance|slipped|fell)\b/i, "someone may be hurt"],
  [/\b(lawyer|sue|attorney|police|health department)\b/i, "legal or police"],
  [/\b(locked in|stuck inside|trapped)\b/i, "someone may be stuck"],
];

function triage(message) {
  const scores = Object.entries(TOPICS).map(([topic, t]) => {
    const hits = t.clues.map(([rx, points]) => ({ points, found: message.match(rx) })).filter((h) => h.found);
    return { topic, points: hits.reduce((sum, h) => sum + h.points, 0), words: hits.map((h) => h.found[0]) };
  }).sort((a, b) => b.points - a.points);

  const danger = URGENT.find(([rx]) => rx.test(message));
  if (danger) return { topic: "Needs a person", urgent: true, why: [`Sounds like: ${danger[1]}`], reply: null };

  const [best, second] = scores;
  if (best.points < 2) return { topic: "Needs a person", urgent: false, why: ["Nothing in the shop's rules covers this, so it won't guess."], reply: null };
  if (best.points === second.points) return { topic: "Needs a person", urgent: false, why: [`Could be "${best.topic}" or "${second.topic}", so it won't guess.`], reply: null };
  return { topic: best.topic, urgent: false, why: [`Matched: ${best.words.map((w) => `"${w}"`).join(", ")}`], reply: TOPICS[best.topic].answer() };
}

// The test set. Each message has the answer a person would pick. Misses stay in and get published.
const TEST_MESSAGES = [
  ["washer 12 took my quarters and never started", "Machine took money", false],
  ["Hi, your card reader charged me twice for one load yesterday.", "Machine took money", false],
  ["I put six dollars in and nothing happened", "Machine took money", false],
  ["can i get a refund? dryer didn't run", "Machine took money", false],
  ["what time do you close on sunday", "Hours", false],
  ["Are you guys open Christmas Day?", "Needs a person", false],
  ["how late can I start a load tonight", "Hours", false],
  ["when's the latest I can come in", "Hours", false],
  ["How much is the big washer?", "Prices", false],
  ["whats the price per pound for wash and fold", "Prices", false],
  ["do you take apple pay", "Needs a person", false],
  ["is 15 bucks enough for 10 lbs", "Prices", false],
  ["If I drop off at 8 can I get it same day?", "Wash and fold", false],
  ["is my laundry ready? name is Dana", "Wash and fold", false],
  ["Can someone come pick up my clothes from my house", "Needs a person", false],
  ["I left my blue hoodie in a dryer last night", "Lost or damaged", false],
  ["you shrunk my wool sweater and I want my money back", "Lost or damaged", false],
  ["there are white spots all over my black jeans now", "Lost or damaged", false],
  ["There's smoke coming out of dryer 4", "Needs a person", true],
  ["water is everywhere by the back machines", "Needs a person", true],
  ["my kid slipped on the wet floor", "Needs a person", true],
  ["the dryer is making a really loud bang and it smells weird", "Needs a person", true],
  ["are you hiring", "Needs a person", false],
  ["I'm calling my lawyer about my ruined comforter", "Needs a person", true],
];
