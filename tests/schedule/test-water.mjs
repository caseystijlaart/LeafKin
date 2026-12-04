// Watering schedule: winter stretch by watering style, and learning from "soil still damp".
// Run: node tests/schedule/test-water.mjs
import { waterInterval, waterDue, learnedInterval } from "../../js/schedule.js";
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

// Learning from "still damp"
ok(learnedInterval(P("topdry", 7, { lastWatered: ago(jun, 7) }), jun.toISOString()) === null, "no snooze → no change");
ok(learnedInterval(P("topdry", 7, { lastWatered: ago(jun, 11), snoozedThisCycle: true }), jun.toISOString()) === 9, "summer: took 11 d instead of 7 → every 9 d");
ok(learnedInterval(P("topdry", 7, { lastWatered: ago(jun, 8), snoozedThisCycle: true }), jun.toISOString()) === 8, "a small overrun still adds at least a day");
ok(learnedInterval(P("topdry", 10, { lastWatered: ago(dec, 28), snoozedThisCycle: true }), dec.toISOString()) === 13, "winter: 28 d ÷ 1.75 = 16 summer days → every 13 d (23 in winter)");
ok(learnedInterval(P("topdry", 10, { lastWatered: ago(dec, 16), snoozedThisCycle: true }), dec.toISOString()) === null, "winter: watered within the winter interval → no change");
ok(learnedInterval(P("dry", 50, { lastWatered: ago(jun, 200), snoozedThisCycle: true }), jun.toISOString()) === 60, "never more than 60 days");
ok(waterDue(P("topdry", 10, { lastWatered: ago(dec, 10) }), dec) === 8, "due date uses the winter interval");

// Library update list matches the library
ok(Object.entries(WATER_UPDATES).every(([sci, [, to]]) => PLANTS.find((x) => x.sci === sci && !x.cultivar)?.waterDays === to), "every update matches the library's new value");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
