"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.METER = exports.GREAT_PEOPLE = exports.registerGoldenAges = exports.countInMeter = exports.registerGoldenAgeHandler = exports.startGoldenAge = exports.endGoldenAge = exports.meterOf = exports.meterThresholdOf = exports.requirementOf = exports.lengthOf = exports.turnsLeft = exports.goldenAgeApplies = exports.inGoldenAge = exports.goldenAgeTurns = exports.goldenAgeOf = exports.GOLDEN_AGE = void 0;
const causes_1 = require("./causes");
Object.defineProperty(exports, "GREAT_PEOPLE", { enumerable: true, get: function () { return causes_1.GREAT_PEOPLE; } });
Object.defineProperty(exports, "METER", { enumerable: true, get: function () { return causes_1.METER; } });
const GoldenAgeMeter_1 = require("./GoldenAgeMeter");
const GoldenAgesStarted_1 = require("./GoldenAgesStarted");
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Defeated_1 = require("@civ-clone/core-player/Rules/Defeated");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const GoldenAgeEnded_1 = require("./Rules/GoldenAgeEnded");
const GoldenAgeLength_1 = require("./Rules/GoldenAgeLength");
const GoldenAgeMeterPoints_1 = require("./Rules/GoldenAgeMeterPoints");
const GoldenAgeMeterThreshold_1 = require("./Rules/GoldenAgeMeterThreshold");
const GoldenAgePointsFactor_1 = require("./Rules/GoldenAgePointsFactor");
const GoldenAgeRequirement_1 = require("./Rules/GoldenAgeRequirement");
const GoldenAgeStarted_1 = require("./Rules/GoldenAgeStarted");
const Priority_1 = require("@civ-clone/core-rule/Priority");
const ProcessYield_1 = require("@civ-clone/core-city/Rules/ProcessYield");
const TurnStart_1 = require("@civ-clone/core-player/Rules/TurnStart");
const YieldModifier_1 = require("@civ-clone/core-city/Rules/YieldModifier");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const Yields_1 = require("@civ-clone/core-great-person/Yields");
/** The handler a golden age is recorded under, as a `PendingEffect` on its player. A save names it. */
exports.GOLDEN_AGE = 'base-golden-age:golden-age';
/** `player`'s golden age record, or `null`: one ended but not yet discharged is still returned. */
const goldenAgeOf = (player, game) => {
    var _a;
    return (_a = game.pendingEffects
        .getByTarget(player)
        .find((pendingEffect) => pendingEffect.handler() === exports.GOLDEN_AGE)) !== null && _a !== void 0 ? _a : null;
};
exports.goldenAgeOf = goldenAgeOf;
/** The first turn whose yields `player`'s golden age adds to, and the turn it ends on (which it doesn't add to). */
const goldenAgeTurns = (player, game) => {
    const goldenAge = (0, exports.goldenAgeOf)(player, game);
    if (goldenAge === null) {
        return null;
    }
    const { firstTurn, endTurn } = goldenAge.data();
    return { firstTurn: Number(firstTurn), endTurn: Number(endTurn) };
};
exports.goldenAgeTurns = goldenAgeTurns;
/**
 * Whether `player` has a golden age on in `turn` (this turn, without): from when it starts until the turn it ends on,
 *  worked out from the turns it holds, so it is over on the turn it ends on whether or not its record has been
 *  discharged yet, whatever order the turn's start rules run in.
 */
const inGoldenAge = (player, game, turn = game.turn.value()) => {
    const turns = (0, exports.goldenAgeTurns)(player, game);
    return turns !== null && turn < turns.endTurn;
};
exports.inGoldenAge = inGoldenAge;
/**
 * Whether `player`'s golden age adds to the yields worked out in `turn` (this turn, without): from its first turn until
 *  the turn it ends on. One started by an order in a turn is under way (`inGoldenAge`) but adds nothing until the next
 *  turn's, as that turn's yields were worked out before it began; the meter's, at the start of a player's turn, adds
 *  to that turn's. The production bonuses and the doubled points ask this, so a city's yields never show it early.
 */
const goldenAgeApplies = (player, game, turn = game.turn.value()) => {
    const turns = (0, exports.goldenAgeTurns)(player, game);
    return turns !== null && turns.firstTurn <= turn && turn < turns.endTurn;
};
exports.goldenAgeApplies = goldenAgeApplies;
/**
 * How many turns' yields `player`'s golden age adds to from this turn on, counting this turn's if it adds to it (one
 *  started in a turn adds to the next): none with none on.
 */
const turnsLeft = (player, game, turn = game.turn.value()) => {
    const turns = (0, exports.goldenAgeTurns)(player, game);
    if (turns === null || turn >= turns.endTurn) {
        return 0;
    }
    return turns.endTurn - Math.max(turn, turns.firstTurn);
};
exports.turnsLeft = turnsLeft;
/** The first answer of `rules` that is a number above nought, or `null`. */
const firstAbove0 = (answers) => {
    var _a;
    return (_a = answers.find((answer) => typeof answer === 'number' && Number.isFinite(answer) && answer > 0)) !== null && _a !== void 0 ? _a : null;
};
/** How long a golden age `player` starts from `cause` lasts: the first `GoldenAgeLength` answer, or `null`. */
const lengthOf = (player, cause, game) => {
    const length = firstAbove0(game.rules.process(GoldenAgeLength_1.default, player, cause));
    return length === null ? null : Math.floor(length);
};
exports.lengthOf = lengthOf;
/** How many great people `player` needs together for a golden age: the first `GoldenAgeRequirement` answer, else `Infinity`. */
const requirementOf = (player, game) => { var _a; return (_a = firstAbove0(game.rules.process(GoldenAgeRequirement_1.default, player))) !== null && _a !== void 0 ? _a : Infinity; };
exports.requirementOf = requirementOf;
/** What `player`'s meter fills at: the first `GoldenAgeMeterThreshold` answer, else `Infinity`. */
const meterThresholdOf = (player, game) => { var _a; return (_a = firstAbove0(game.rules.process(GoldenAgeMeterThreshold_1.default, player))) !== null && _a !== void 0 ? _a : Infinity; };
exports.meterThresholdOf = meterThresholdOf;
/** `player`'s meter, read without making one: its points, and what it fills at. */
const meterOf = (player, game) => {
    var _a, _b;
    return ({
        points: (_b = (_a = game.extension(GoldenAgeMeter_1.goldenAgeMeters).getByPlayer(player)) === null || _a === void 0 ? void 0 : _a.points()) !== null && _b !== void 0 ? _b : 0,
        threshold: (0, exports.meterThresholdOf)(player, game),
    });
};
exports.meterOf = meterOf;
/**
 * Ends `player`'s golden age at once, if they have a record of one, under way or over but not yet discharged: takes it
 *  away and processes the `GoldenAgeEnded` rules, once. Returns whether there was one.
 */
const endGoldenAge = (player, game) => {
    const goldenAge = (0, exports.goldenAgeOf)(player, game);
    if (goldenAge === null) {
        return false;
    }
    game.pendingEffects.unregister(goldenAge);
    game.rules.process(GoldenAgeEnded_1.default, player);
    return true;
};
exports.endGoldenAge = endGoldenAge;
/**
 * Starts a golden age for `player`, from `cause`, for as long as its `GoldenAgeLength` rules say, and counts it as
 *  one from that cause. During one, it lengthens it by as much instead. Then the `GoldenAgeStarted` rules are
 *  processed. The barbarians have none. Returns whether one was started or lengthened.
 */
const startGoldenAge = (player, cause, game, { firstTurn = game.turn.value() + 1 } = {}) => {
    if ((0, isBarbarian_1.default)(player)) {
        return false;
    }
    const length = (0, exports.lengthOf)(player, cause, game);
    if (length === null) {
        return false;
    }
    const existing = (0, exports.goldenAgeOf)(player, game), extended = existing !== null && (0, exports.inGoldenAge)(player, game), turns = (0, exports.goldenAgeTurns)(player, game);
    if (existing !== null && extended && turns !== null) {
        existing.setData({
            ...existing.data(),
            endTurn: String(Math.max(turns.endTurn, firstTurn) + length),
        });
    }
    else {
        // One over but not yet discharged (its end is processed at its player's next turn start) ends first, so its
        //  `GoldenAgeEnded` rules run before the new one's `GoldenAgeStarted`.
        if (existing !== null) {
            (0, exports.endGoldenAge)(player, game);
        }
        game.pendingEffects.register(new core_pending_effect_1.PendingEffect(exports.GOLDEN_AGE, player, {
            firstTurn: String(firstTurn),
            endTurn: String(firstTurn + length),
        }));
    }
    game.extension(GoldenAgesStarted_1.goldenAgesStarted).forPlayer(player).add(cause);
    game.rules.process(GoldenAgeStarted_1.default, player, cause, length, extended);
    return true;
};
exports.startGoldenAge = startGoldenAge;
/** Registers what ending a golden age does on `pendingEffects`: the `GoldenAgeEnded` rules are processed. */
const registerGoldenAgeHandler = (pendingEffects, game) => pendingEffects.handler(exports.GOLDEN_AGE, (pendingEffect) => {
    game.rules.process(GoldenAgeEnded_1.default, pendingEffect.target());
});
exports.registerGoldenAgeHandler = registerGoldenAgeHandler;
/**
 * Counts `city` in its player's meter for `turn`, once: what its `GoldenAgeMeterPoints` rules give from `cityYields`,
 *  added up. Returns what it added, or `null` where it was counted already.
 */
const countInMeter = (city, cityYields, game, turn) => {
    const meters = game.extension(GoldenAgeMeter_1.goldenAgeMeters), existing = meters.getByPlayer(city.player());
    if (existing === null || existing === void 0 ? void 0 : existing.countedIn(city, turn)) {
        return null;
    }
    const added = game.rules
        .process(GoldenAgeMeterPoints_1.default, city, cityYields)
        .filter((points) => typeof points === 'number' && Number.isFinite(points))
        .reduce((total, points) => total + points, 0), meter = existing !== null && existing !== void 0 ? existing : meters.forPlayer(city.player());
    meter.add(added);
    meter.markCounted(city, turn);
    return added;
};
exports.countInMeter = countInMeter;
/**
 * Golden ages in `game`: the record's handler, its classes, and the rules that:
 *  - at the start of each player's turn, ahead of the set's pass over their cities' yields, discharge a golden age
 *    that has ended, then start one from the meter if it has filled (emptying it), adding to that turn's yields, though
 *    a full meter waits for one already on to end;
 *  - in that pass, count each city in its player's meter once a turn, from the yields the pass worked out
 *    (`GoldenAgeMeterPoints`, the set's glue's), as its first yield is processed, while its player has no golden age
 *    on: the meter rests during one, as Civilization V's does;
 *  - multiply a city's great person points by its `GoldenAgePointsFactor` (2 without) while a golden age adds to its
 *    yields (`goldenAgeApplies`);
 *  - end a defeated player's golden age, with its `GoldenAgeEnded` rules.
 *
 * How long one lasts, how many great people it takes, what the meter counts and fills at, and the production bonus
 *  (`civ4Production` or `civ5Production`) are the glue's. The barbarians have none. Importing this package registers
 *  nothing.
 */
const registerGoldenAges = (game, { prefix = 'base-golden-age', turnStart = new Priority_1.default(900), } = {}) => {
    (0, exports.registerGoldenAgeHandler)(game.pendingEffects, game);
    game.classes.register(GoldenAgeMeter_1.default, GoldenAgesStarted_1.default);
    game.rules.register(new TurnStart_1.default(`${prefix}:player/turn-start/golden-age`, turnStart, new Criterion_1.default((player) => !(0, isBarbarian_1.default)(player)), new Effect_1.default((player) => {
        const turn = game.turn.value(), goldenAge = (0, exports.goldenAgeOf)(player, game);
        if (goldenAge !== null && !(0, exports.inGoldenAge)(player, game, turn)) {
            game.pendingEffects.discharge(goldenAge);
        }
        const meter = game.extension(GoldenAgeMeter_1.goldenAgeMeters).getByPlayer(player);
        // A full meter waits for a golden age already on to end, as it rests during one.
        if (meter !== null &&
            !(0, exports.inGoldenAge)(player, game, turn) &&
            meter.points() > 0 &&
            meter.points() >= (0, exports.meterThresholdOf)(player, game)) {
            meter.empty();
            (0, exports.startGoldenAge)(player, causes_1.METER, game, { firstTurn: turn });
        }
    })), new Defeated_1.default(`${prefix}:player/defeated/golden-age`, new Effect_1.default((player) => {
        (0, exports.endGoldenAge)(player, game);
    })), new ProcessYield_1.default(`${prefix}:city/process-yield/meter`, new Criterion_1.default((cityYield, city) => !city.destroyed() &&
        !(0, isBarbarian_1.default)(city.player()) &&
        !(0, exports.inGoldenAge)(city.player(), game)), new Effect_1.default((cityYield, city, cityYields) => {
        // (rechecked, as the set's other rules for this yield may have changed it since the criteria were checked)
        if (city.destroyed() || (0, exports.inGoldenAge)(city.player(), game)) {
            return;
        }
        (0, exports.countInMeter)(city, cityYields, game, game.turn.value());
    })), new YieldModifier_1.default(`${prefix}:city/yield-modifier/great-person-points`, new Criterion_1.default((city) => (0, exports.goldenAgeApplies)(city.player(), game)), new Effect_1.default((city, yields, base) => {
        var _a;
        const factor = (_a = game.rules
            .process(GoldenAgePointsFactor_1.default, city)
            .find((answer) => typeof answer === 'number' && Number.isFinite(answer))) !== null && _a !== void 0 ? _a : 2, byClass = new Map();
        base.forEach((cityYield) => {
            var _a;
            const Points = cityYield.constructor;
            if ((0, Yields_1.kindOfPoints)(Points) !== null) {
                byClass.set(Points, ((_a = byClass.get(Points)) !== null && _a !== void 0 ? _a : 0) + cityYield.value());
            }
        });
        return [...byClass.entries()]
            .filter(([, value]) => value !== 0)
            .map(([Points, value]) => new Points(value * (factor - 1), exports.GOLDEN_AGE));
    })));
};
exports.registerGoldenAges = registerGoldenAges;
exports.default = exports.registerGoldenAges;
//# sourceMappingURL=goldenAge.js.map