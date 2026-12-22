"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GoldenAgeMeterPoints = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * What `city` adds to its player's golden age meter this turn, from `cityYields`, its yields as its set's own pass
 *  worked them out, so the set's happiness is read from them rather than worked out again. Every answer that is a
 *  number is added; less than nought takes away.
 */
class GoldenAgeMeterPoints extends Rule_1.default {
}
exports.GoldenAgeMeterPoints = GoldenAgeMeterPoints;
exports.default = GoldenAgeMeterPoints;
//# sourceMappingURL=GoldenAgeMeterPoints.js.map