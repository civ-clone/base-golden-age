"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.civ5Production = exports.civ4Production = exports.civ5MeterThreshold = exports.civ5MeterThresholdAfter = exports.meterPoints = exports.meterPointsFrom = exports.greatPeopleRequirement = exports.requirementAfter = exports.goldenAgeLength = void 0;
const causes_1 = require("./causes");
const goldenAge_1 = require("./goldenAge");
const CityTileYield_1 = require("@civ-clone/core-city/Rules/CityTileYield");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const GoldenAgeLength_1 = require("./Rules/GoldenAgeLength");
const GoldenAgeMeterPoints_1 = require("./Rules/GoldenAgeMeterPoints");
const GoldenAgeMeterThreshold_1 = require("./Rules/GoldenAgeMeterThreshold");
const GoldenAgeRequirement_1 = require("./Rules/GoldenAgeRequirement");
const Production_1 = require("@civ-clone/base-terrain-yield-production/Production");
const YieldModifier_1 = require("@civ-clone/core-city/Rules/YieldModifier");
const GoldenAgesStarted_1 = require("./GoldenAgesStarted");
/** A `GoldenAgeLength` rule: every golden age lasts `turns`, whatever its cause. */
const goldenAgeLength = (turns, { prefix = 'base-golden-age' } = {}) => [
    new GoldenAgeLength_1.default(`${prefix}:golden-age/length`, new Effect_1.default((player, cause) => turns)),
];
exports.goldenAgeLength = goldenAgeLength;
/**
 * How many great people a player needs for their next golden age, after `count` from great people: `steps[count]`,
 *  and the last of `steps` from then on.
 */
const requirementAfter = (count, steps = [1, 2, 3]) => steps[Math.min(count, steps.length - 1)];
exports.requirementAfter = requirementAfter;
/**
 * A `GoldenAgeRequirement` rule: 1 great person for the first golden age from great people, then 2, then 3, and 3 from
 *  then on (Civilization IV's, as `steps`), counting only those from great people.
 */
const greatPeopleRequirement = (game, { prefix = 'base-golden-age', steps = [1, 2, 3], } = {}) => [
    new GoldenAgeRequirement_1.default(`${prefix}:golden-age/requirement`, new Effect_1.default((player) => (0, exports.requirementAfter)(game.extension(GoldenAgesStarted_1.goldenAgesStarted).count(player, causes_1.GREAT_PEOPLE), steps))),
];
exports.greatPeopleRequirement = greatPeopleRequirement;
/** What `content`, `happy` and `unhappy` citizens add to the meter with `weights`: unhappy ones take away. */
const meterPointsFrom = ({ content, happy, unhappy }, weights) => content * weights.content + happy * weights.happy - unhappy * weights.unhappy;
exports.meterPointsFrom = meterPointsFrom;
/**
 * A `GoldenAgeMeterPoints` rule, from a set's own reading of a city's citizens (`citizens`, from the yields its pass
 *  worked out), with `weights`.
 */
const meterPoints = (citizens, weights, { prefix = 'base-golden-age' } = {}) => [
    new GoldenAgeMeterPoints_1.default(`${prefix}:golden-age/meter-points`, new Effect_1.default((city, cityYields) => (0, exports.meterPointsFrom)(citizens(city, cityYields), weights))),
];
exports.meterPoints = meterPoints;
/**
 * Civilization V's meter threshold, after `count` golden ages from the meter, for a player with `cities`: `first` +
 *  `step` × `count`, and `perCity` more of that for each city beyond the first, rounded down.
 */
const civ5MeterThresholdAfter = (count, cities, { first = 500, step = 250, perCity = 0.01 } = {}) => Math.floor((first + step * count) * (1 + perCity * Math.max(0, cities - 1)));
exports.civ5MeterThresholdAfter = civ5MeterThresholdAfter;
/** A `GoldenAgeMeterThreshold` rule, Civilization V's (`civ5MeterThresholdAfter`), counting the player's cities. */
const civ5MeterThreshold = (game, { prefix = 'base-golden-age', ...numbers } = {}) => [
    new GoldenAgeMeterThreshold_1.default(`${prefix}:golden-age/meter-threshold`, new Effect_1.default((player) => (0, exports.civ5MeterThresholdAfter)(game.extension(GoldenAgesStarted_1.goldenAgesStarted).count(player, causes_1.METER), game.cities
        .getByPlayer(player)
        .filter((city) => !city.destroyed()).length, numbers))),
];
exports.civ5MeterThreshold = civ5MeterThreshold;
/**
 * Civilization IV's production bonus: while its player has a golden age, each tile a city works that gives at least
 *  one shield (of each of `YieldTypes`) gives `bonus` more, as a `CityTileYield` rule, so the city screen's tiles,
 *  where the city places its workers and its total all agree. It goes where `priority` puts it among the set's own,
 *  after anything that takes shields away.
 */
const civ4Production = (game, { prefix = 'base-golden-age', bonus = 1, priority, YieldTypes = [Production_1.default], } = {}) => [
    new CityTileYield_1.default(`${prefix}:city/tile-yield/golden-age`, ...(priority === undefined ? [] : [priority]), new Criterion_1.default((city) => (0, goldenAge_1.goldenAgeApplies)(city.player(), game)), new Effect_1.default((city, tile, yields) => YieldTypes.forEach((YieldType) => {
        const ofType = yields.filter((tileYield) => tileYield instanceof YieldType);
        if (ofType.reduce((total, tileYield) => total + tileYield.value(), 0) >= 1) {
            ofType[0].add(bonus, goldenAge_1.GOLDEN_AGE);
        }
    }))),
];
exports.civ4Production = civ4Production;
/**
 * Civilization V's production bonus: while its player has a golden age, a city makes `share` more of its base
 *  production (what its yield rules gave, before any modifier), rounded down, as a `YieldModifier`.
 */
const civ5Production = (game, { prefix = 'base-golden-age', share = 0.2, YieldType = Production_1.default, } = {}) => [
    new YieldModifier_1.default(`${prefix}:city/yield-modifier/golden-age`, new Criterion_1.default((city) => (0, goldenAge_1.goldenAgeApplies)(city.player(), game)), new Effect_1.default((city, yields, base) => {
        const added = Math.floor(base
            .filter((cityYield) => cityYield instanceof YieldType)
            .reduce((total, cityYield) => total + cityYield.value(), 0) * share);
        return added > 0 ? [new YieldType(added, goldenAge_1.GOLDEN_AGE)] : [];
    })),
];
exports.civ5Production = civ5Production;
//# sourceMappingURL=styles.js.map