// Watering schedule: winter stretch by watering style, and learning from "soil still damp".
// Run: node tests/schedule/test-water.mjs
import { waterInterval, waterDue, learnedInterval, soilQuestion } from "../../js/schedule.js";
import { WATER_UPDATES } from "../../js/care-updates.js";
import { PLANTS } from "../../js/care-library.js";

let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "✓" : "✗"} ${m}`); };
const dec = new Date(2026, 11, 4, 12), jun = new Date(2026, 5, 4, 12);
const ago = (now, d) => new Date(now - d * 864e5).toISOString();
const P = (water, waterEvery, extra = {}) => ({ waterEvery, care: { water }, ...extra });

// Winter stretch
ok(waterInterval(P("topdry", 10), dec) === 18, "dragon tree (dry top, 10 d) → every 18 d in winter (2.5 weeks)");
ok(waterInterval(P("dry", 18), dec) === 36, "snake plant (dry, 18 d) → about 5 weeks in winter");
ok(waterInterval(P("moist", 7), dec) === 11, "calathea (moist, 7 d) → 11 d in winter");
ok(waterInterval(P(undefined, 8), dec) === 14, "unknown watering style counts as 'dry top'");
ok(waterInterval(P("topdry", 10), jun) === 10, "summer: the normal interval");

// When to ask (the schedule only changes after an answer)
const q = (p, now) => soilQuestion(p, now);
ok(q(P("topdry", 7, { lastWatered: ago(jun, 7) }), jun) === null, "watering on the day → no question");
ok(q(P("topdry", 7, { lastWatered: ago(jun, 8) }), jun)?.kind === "late", "1 day late → ask (forgetting a day must not count)");
ok(q(P("topdry", 7, { lastWatered: ago(jun, 12) }), jun)?.days === 5, "5 days late → 'was due 5 days ago'");
ok(q(P("topdry", 7, { lastWatered: ago(jun, 9), snoozeUntil: ago(jun, 0), snoozedThisCycle: true }), jun)?.snoozed === true, "after a 'still damp' swipe → ask, even on the new day");
ok(q(P("topdry", 10, { lastWatered: ago(jun, 7) }), jun)?.kind === "early", "3 days early → ask whether the soil was already dry");
ok(q(P("topdry", 10, { lastWatered: ago(jun, 9) }), jun) === null, "1 day early → no question");
ok(q(P("topdry", 7, {}), jun) === null, "first watering ever → no question");

// Learning from the answer
const late = P("topdry", 7, { lastWatered: ago(jun, 12) });
const L = (p, now, soil) => learnedInterval(p, now.toISOString(), undefined, { soil });
ok(L(late, jun, "just-dry") === 10, "'only just dried' after 12 d → every 10 d");
ok(L(late, jun, "forgot") === null, "'I forgot' → schedule stays");
ok(L({ ...late, snoozedThisCycle: true }, jun, "forgot") === null, "swiped 'still damp' but then forgot → schedule stays");
ok(L(late, jun, undefined) === null, "no answer → no change, even after a snooze");
ok(L(P("topdry", 7, { lastWatered: ago(jun, 8) }), jun, "just-dry") === 8, "a small overrun adds at least a day");
ok(L(P("topdry", 10, { lastWatered: ago(dec, 28) }), dec, "just-dry") === 13, "winter: 28 d ÷ 1.75 = 16 summer days → every 13 d");
ok(L(P("topdry", 10, { lastWatered: ago(jun, 6) }), jun, "dry-early") === 8, "dry already after 6 d instead of 10 → every 8 d");
ok(L(P("topdry", 10, { lastWatered: ago(jun, 9) }), jun, "dry-early") === 9, "dry a day early → at least a day less");
ok(L(P("moist", 3, { lastWatered: ago(jun, 1) }), jun, "dry-early") === 2, "never less than every 2 days");
ok(L(P("topdry", 10, { lastWatered: ago(jun, 6) }), jun, "on-purpose") === null, "watering early on purpose → schedule stays");
ok(L(P("dry", 50, { lastWatered: ago(jun, 200) }), jun, "just-dry") === 60, "never more than 60 days");
ok(waterDue(P("topdry", 10, { lastWatered: ago(dec, 10) }), dec) === 8, "due date uses the winter interval");

// Library update list matches the library
ok(Object.entries(WATER_UPDATES).every(([sci, [, to]]) => PLANTS.find((x) => x.sci === sci && !x.cultivar)?.waterDays === to), "every update matches the library's new value");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
