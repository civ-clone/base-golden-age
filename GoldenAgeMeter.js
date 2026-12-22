"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.goldenAgeMeters = exports.GoldenAgeMeterRegistry = exports.GoldenAgeMeter = exports.roundMeter = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/** Points to a millionth, so sums of fifths don't drift. */
const roundMeter = (value) => Math.round(value * 1e6) / 1e6;
exports.roundMeter = roundMeter;
/**
 * A player's golden age meter: the points their cities' happiness has added, never below nought, emptied when it
 *  fills. It also keeps the turn it last counted and the ids of the cities it counted in it (not the cities, which may
 *  be destroyed or captured since), so each city counts once a turn,
 *  however many of its yields the set's pass processes, and a game loaded part way through a turn's start counts none
 *  twice.
 */
class GoldenAgeMeter extends DataObject_1.DataObject {
    constructor(player) {
        super();
        this._counted = [];
        this._countedTurn = null;
        this._points = 0;
        this._player = player;
        this.addKey('counted', 'countedTurn', 'player', 'points');
    }
    /** Adds `value` (less than nought takes away), never leaving the meter below nought. */
    add(value) {
        this._points = Math.max(0, (0, exports.roundMeter)(this._points + value));
    }
    /** The ids of the cities counted in `countedTurn`. */
    counted() {
        return [...this._counted];
    }
    /** The turn the meter last counted a city in. */
    countedTurn() {
        return this._countedTurn;
    }
    /** Whether `city` has been counted in `turn`. */
    countedIn(city, turn) {
        return this._countedTurn === turn && this._counted.includes(city.id());
    }
    /** Empties the meter, as when it fills. */
    empty() {
        this._points = 0;
    }
    /** Notes `city` as counted in `turn`: a new turn forgets the last turn's. */
    markCounted(city, turn) {
        if (this._countedTurn !== turn) {
            this._countedTurn = turn;
            this._counted = [];
        }
        if (!this._counted.includes(city.id())) {
            this._counted.push(city.id());
        }
    }
    player() {
        return this._player;
    }
    points() {
        return this._points;
    }
}
exports.GoldenAgeMeter = GoldenAgeMeter;
class GoldenAgeMeterRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(GoldenAgeMeter);
        this._byPlayer = this.index((meter) => meter.player());
    }
    /** The player's meter, if they have one yet: reading never makes one. */
    getByPlayer(player) {
        var _a;
        return (_a = this._byPlayer.get(player)[0]) !== null && _a !== void 0 ? _a : null;
    }
    /** The player's meter, made the first time it's asked for: only to add to, as one made is saved. */
    forPlayer(player) {
        const existing = this.getByPlayer(player);
        if (existing !== null) {
            return existing;
        }
        const meter = new GoldenAgeMeter(player);
        this.register(meter);
        return meter;
    }
}
exports.GoldenAgeMeterRegistry = GoldenAgeMeterRegistry;
/** Each player's golden age meter, saved with the game. */
exports.goldenAgeMeters = (0, Extension_1.defineExtension)('base-golden-age:meter', {
    create: () => new GoldenAgeMeterRegistry(),
    disposition: 'state',
});
exports.default = GoldenAgeMeter;
//# sourceMappingURL=GoldenAgeMeter.js.map