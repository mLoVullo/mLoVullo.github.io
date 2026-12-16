// Allergen Checker: reads a menu description and flags the nine major US allergens, with the reason for each.
// No AI here. It's a list of ingredients and what usually hides inside them.

const ALLERGENS = ["milk", "egg", "fish", "shellfish", "tree nuts", "peanuts", "wheat", "soy", "sesame"];

// [word to look for, allergens, why]. An empty reason means the ingredient is the allergen itself.
const INGREDIENTS = [
  ["milk|cream|butter|cheese|yogurt|ghee|buttermilk|cr[eè]me fra[iî]che|ice cream|mascarpone|ricotta|parmesan|mozzarella|cheddar|feta|brie|gruy[eè]re|goat cheese", "milk", ""],
  ["eggs?|egg yolks?|meringue", "egg", ""],
  ["salmon|tuna|cod|halibut|trout|anchov(?:y|ies)|sardines?|bass|haddock|fish", "fish", ""],
  ["shrimp|prawns?|crab|lobster|crawfish", "shellfish", ""],
  ["almonds?|walnuts?|pecans?|cashews?|pistachios?|hazelnuts?|macadamias?|pine nuts?|chestnuts?", "tree nuts", ""],
  ["peanuts?", "peanuts", ""],
  ["flour|bread|toast|pasta|noodles?|crackers?|couscous|bulgur|farro|seitan|panko|breadcrumbs?|croutons?|baguette|bun|tortellini|spaghetti", "wheat", "usually made with wheat"],
  ["tofu|edamame|tempeh|soybeans?|miso", "soy", "made from soybeans"],
  ["sesame|tahini", "sesame", ""],
  // Hidden ones
  ["mayo|mayonnaise|aioli", "egg", "made with egg yolk"],
  ["hollandaise|b[eé]arnaise", "egg,milk", "egg yolk and butter"],
  ["caesar", "egg,fish,milk", "dressing usually has egg, anchovy and parmesan"],
  ["worcestershire", "fish", "usually has anchovies"],
  ["pesto", "tree nuts,milk", "usually pine nuts and parmesan"],
  ["soy sauce|teriyaki|ponzu", "soy,wheat", "soy sauce is usually brewed with wheat"],
  ["hoisin", "soy,wheat,sesame", "often has all three, so check the label"],
  ["fish sauce|nuoc cham", "fish", "made from fermented fish"],
  ["hummus|baba gh?anoush", "sesame", "made with tahini"],
  ["brioche|challah", "wheat,egg,milk", "enriched dough (challah often skips the milk, so ask)"],
  ["b[eé]chamel|alfredo|mornay", "milk,wheat", "cream sauce, often thickened with flour"],
  ["roux|gravy|gumbo", "wheat", "usually thickened with flour"],
  ["tempura|beer[- ]batter(?:ed)?|breaded|battered", "wheat", "flour in the batter or breading"],
  ["marzipan|frangipane|amaretti|praline|nougat|romesco", "tree nuts", "made with nuts"],
  ["satay", "peanuts", "usually a peanut sauce"],
  ["surimi|imitation crab", "fish,wheat,egg", "fish paste with starch and egg white"],
  ["ranch", "milk,egg", "buttermilk and mayonnaise"],
  ["custard|cr[eè]me br[uû]l[eé]e|cr[eè]me anglaise|gelato", "milk,egg", "egg yolk and dairy"],
  ["pie|tart|puff pastry|croissant|cake|cookies?|brownies?|pancakes?|waffles?", "wheat,egg,milk", "most baked goods have all three"],
  ["dukkah|za'?atar", "sesame", "blend that includes sesame seeds"],
].map(([words, list, why]) => ({ rx: new RegExp(`(?<![\\w-])(?:${words})(?![\\w])`, "gi"), list: list.split(","), why }));

// These sound like an allergen but aren't. They're blanked out before checking.
const NOT_WHAT_IT_SOUNDS = /\b(coconut (milk|cream)|(oat|rice) milk|peanut butter|cocoa butter|cream of tartar|butternut|buckwheat|eggplant|butter lettuce|butter beans?|corn (tortillas?|bread)|rice (noodles?|flour)|water chestnuts?)\b/gi;
// Swaps that blank the word but still carry an allergen of their own.
const KEEPS = [[/peanut butter/i, "peanuts", "peanut butter"], [/almond (milk|flour)|cashew cream/i, "tree nuts", "nut-based swap"], [/soy milk/i, "soy", "soy milk"], [/corn ?bread/i, "wheat,egg,milk", "cornbread usually has all three"]];
const NUT_SWAPS = /\b(almond milk|almond flour|soy milk|cashew cream)\b/gi;

// Questions to ask the kitchen. A menu can't answer these.
const ASK = [
  [/\b(fried|fries|fritters?|crispy|tempura|chips)\b/i, "Is the fryer shared with breaded food or shellfish?"],
  [/\b(grilled|griddled|seared)\b/i, "Is the grill shared, and is butter used on it?"],
  [/\bgluten[- ]free\b/i, "Is it made on a separate surface with clean tools?"],
  [/\bcoconut\b/i, "Coconut isn't on the major list, but some people with nut allergies avoid it. Let the guest decide."],
  [/\b(oysters?|clams?|mussels?|scallops?|squid|calamari|octopus)\b/i, "These shellfish aren't on the US major list, but many people are allergic. Tell the guest."],
  [/\b(house|secret|chef'?s) (sauce|dressing|marinade|spice|blend)\b/i, "What's in the house recipe?"],
  [/\bvegan\b/i, "Vegan isn't the same as allergy-safe. Is it made apart from milk and egg?"],
];

function check(text) {
  const found = {};
  const flag = (allergen, word, why) => (found[allergen] ??= new Map()).set(word.toLowerCase(), why);
  for (const [rx, list, word] of KEEPS) if (rx.test(text)) list.split(",").forEach((a) => flag(a, word, word.includes("usually") ? "" : ""));
  const cleaned = text.replace(NOT_WHAT_IT_SOUNDS, " ").replace(NUT_SWAPS, " ").replace(/\b(dairy|milk|egg|nut|peanut|soy|wheat|fish|sesame)[- ]free\b|\bno (dairy|milk|butter|cheese|eggs?|nuts?|peanuts?|soy|fish|sesame)\b/gi, " ");
  for (const { rx, list, why } of INGREDIENTS) for (const m of cleaned.matchAll(rx)) list.forEach((a) => flag(a, m[0], why));
  return {
    allergens: ALLERGENS.filter((a) => found[a]).map((a) => ({ name: a, reasons: [...found[a]].map(([w, why]) => (why ? `${w}: ${why}` : w)) })),
    ask: ASK.filter(([rx]) => rx.test(text)).map(([, q]) => q),
  };
}

// Starter test set. More dishes from real kitchen experience are still to come.
const TEST_DISHES = [
  ["Caesar salad with romaine and croutons", "milk, egg, fish, wheat"],
  ["Grilled salmon with lemon butter", "milk, fish"],
  ["Pad thai with shrimp, egg, rice noodles, crushed peanuts and fish sauce", "egg, fish, shellfish, peanuts"],
  ["Roasted eggplant with tahini and herbs", "sesame"],
  ["Coconut milk curry with chickpeas and rice", ""],
  ["Burger on a brioche bun with cheddar and house sauce", "milk, egg, wheat"],
  ["Beet salad with goat cheese and candied walnuts", "milk, tree nuts"],
  ["Tofu stir fry with soy sauce and broccoli", "wheat, soy"],
  ["Steak frites with bearnaise", "milk, egg"],
  ["Buckwheat crepe with ham and gruyere", "milk, egg"],
  ["Almond cake with whipped cream", "milk, egg, tree nuts, wheat"],
  ["Bloody Mary", "fish"],
  ["Crab cakes with remoulade", "egg, shellfish, wheat"],
  ["Vegan chocolate avocado mousse", ""],
  ["Butternut squash soup with sage", ""],
  ["Gnocchi with brown butter and sage", "milk, egg, wheat"],
  ["Hummus plate with cucumbers and olives", "sesame"],
  ["Chicken satay with cucumber salad", "peanuts"],
  ["Beer-battered cod with tartar sauce", "egg, fish, wheat"],
  ["Carrot cake with cream cheese frosting", "milk, egg, wheat"],
];
