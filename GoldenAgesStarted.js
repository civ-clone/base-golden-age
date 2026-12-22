"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.goldenAgesStarted = exports.GoldenAgesStartedRegistry = exports.GoldenAgesStarted = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/**
 * How many golden ages a player has started, by cause: those from great people raise how many great people the next
 *  takes, and those from the meter raise what the meter fills at, each apart from the other. One that lengthens a
 *  golden age already on counts too.
 */
class GoldenAgesStarted extends DataObject_1.DataObject {
    constructor(player) {
        super();
        this._started = {};
        this._player = player;
        this.addKey('player', 'started');
    }
    /** Counts one more from `cause`. */
    add(cause) {
        var _a;
        this._started[cause] = ((_a = this._started[cause]) !== null && _a !== void 0 ? _a : 0) + 1;
    }
    /** How many have started from `cause`: from every cause, with none given. */
    count(cause) {
        var _a;
        if (cause !== undefined) {
            return (_a = this._started[cause]) !== null && _a !== void 0 ? _a : 0;
        }
        return Object.values(this._started).reduce((total, count) => total + count, 0);
    }
    player() {
        return this._player;
    }
    /** How many have started from each cause, in the order of the causes. */
    started() {
        return Object.fromEntries(Object.keys(this._started)
            .sort()
            .map((cause) => [cause, this._started[cause]]));
    }
}
exports.GoldenAgesStarted = GoldenAgesStarted;
class GoldenAgesStartedRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(GoldenAgesStarted);
        this._byPlayer = this.index((started) => started.player());
    }
    /** The player's counts, if they have any yet: reading never makes one. */
    getByPlayer(player) {
        var _a;
        return (_a = this._byPlayer.get(player)[0]) !== null && _a !== void 0 ? _a : null;
    }
    /** How many golden ages `player` has started from `cause` (from every cause, with none given). */
    count(player, cause) {
        var _a, _b;
        return (_b = (_a = this.getByPlayer(player)) === null || _a === void 0 ? void 0 : _a.count(cause)) !== null && _b !== void 0 ? _b : 0;
    }
    /** The player's counts, made the first time they're asked for: only to add to, as one made is saved. */
    forPlayer(player) {
        const existing = this.getByPlayer(player);
        if (existing !== null) {
            return existing;
        }
        const started = new GoldenAgesStarted(player);
        this.register(started);
        return started;
    }
}
exports.GoldenAgesStartedRegistry = GoldenAgesStartedRegistry;
/** Each player's golden ages started, by cause, saved with the game. */
exports.goldenAgesStarted = (0, Extension_1.defineExtension)('base-golden-age:started', {
    create: () => new GoldenAgesStartedRegistry(),
    disposition: 'state',
});
exports.default = GoldenAgesStarted;
//# sourceMappingURL=GoldenAgesStarted.js.map