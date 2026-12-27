import { GREAT_PEOPLE, GoldenAgeCause, METER } from './causes';
import {
  PendingEffect,
  PendingEffectRegistry,
} from '@civ-clone/core-pending-effect';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Priority from '@civ-clone/core-rule/Priority';
import Yield from '@civ-clone/core-yield/Yield';
/** The handler a golden age is recorded under, as a `PendingEffect` on its player. A save names it. */
export declare const GOLDEN_AGE = 'base-golden-age:golden-age';
/** What golden ages read of a game. */
export type GoldenAgeGame = Pick<
  Game,
  'extension' | 'pendingEffects' | 'rules' | 'turn'
>;
/** `player`'s golden age record, or `null`: one ended but not yet discharged is still returned. */
export declare const goldenAgeOf: (
  player: Player,
  game: Pick<Game, 'pendingEffects'>
) => PendingEffect | null;
/** The first turn whose yields `player`'s golden age adds to, and the turn it ends on (which it doesn't add to). */
export declare const goldenAgeTurns: (
  player: Player,
  game: Pick<Game, 'pendingEffects'>
) => {
  firstTurn: number;
  endTurn: number;
} | null;
/**
 * Whether `player` has a golden age on in `turn` (this turn, without): from when it starts until the turn it ends on,
 *  worked out from the turns it holds, so it is over on the turn it ends on whether or not its record has been
 *  discharged yet, whatever order the turn's start rules run in.
 */
export declare const inGoldenAge: (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  turn?: number
) => boolean;
/**
 * Whether `player`'s golden age adds to the yields worked out in `turn` (this turn, without): from its first turn until
 *  the turn it ends on. One started by an order in a turn is under way (`inGoldenAge`) but adds nothing until the next
 *  turn's, as that turn's yields were worked out before it began; the meter's, at the start of a player's turn, adds
 *  to that turn's. The production bonuses and the doubled points ask this, so a city's yields never show it early.
 */
export declare const goldenAgeApplies: (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  turn?: number
) => boolean;
/**
 * How many turns' yields `player`'s golden age adds to from this turn on, counting this turn's if it adds to it (one
 *  started in a turn adds to the next): none with none on.
 */
export declare const turnsLeft: (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  turn?: number
) => number;
/** How long a golden age `player` starts from `cause` lasts: the first `GoldenAgeLength` answer, or `null`. */
export declare const lengthOf: (
  player: Player,
  cause: GoldenAgeCause,
  game: Pick<Game, 'rules'>
) => number | null;
/** How many great people `player` needs together for a golden age: the first `GoldenAgeRequirement` answer, else `Infinity`. */
export declare const requirementOf: (
  player: Player,
  game: Pick<Game, 'rules'>
) => number;
/** What `player`'s meter fills at: the first `GoldenAgeMeterThreshold` answer, else `Infinity`. */
export declare const meterThresholdOf: (
  player: Player,
  game: Pick<Game, 'rules'>
) => number;
/** `player`'s meter, read without making one: its points, and what it fills at. */
export declare const meterOf: (
  player: Player,
  game: Pick<Game, 'extension' | 'rules'>
) => {
  points: number;
  threshold: number;
};
/**
 * Ends `player`'s golden age at once, if they have a record of one, under way or over but not yet discharged: takes it
 *  away and processes the `GoldenAgeEnded` rules, once. Returns whether there was one.
 */
export declare const endGoldenAge: (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'rules'>
) => boolean;
/** Options for `startGoldenAge`. */
export interface StartOptions {
  /**
   * The first turn whose yields it adds to: the next turn without, as one started in a player's turn starts after that
   *  turn's yields were worked out. The meter's, at the start of a player's turn, gives this turn.
   */
  firstTurn?: number;
}
/**
 * Starts a golden age for `player`, from `cause`, for as long as its `GoldenAgeLength` rules say, and counts it as
 *  one from that cause. During one, it lengthens it by as much instead. Then the `GoldenAgeStarted` rules are
 *  processed. The barbarians have none. Returns whether one was started or lengthened.
 */
export declare const startGoldenAge: (
  player: Player,
  cause: GoldenAgeCause,
  game: GoldenAgeGame,
  { firstTurn }?: StartOptions
) => boolean;
/** Registers what ending a golden age does on `pendingEffects`: the `GoldenAgeEnded` rules are processed. */
export declare const registerGoldenAgeHandler: (
  pendingEffects: PendingEffectRegistry,
  game: Pick<Game, 'rules'>
) => void;
/**
 * Counts `city` in its player's meter for `turn`, once: what its `GoldenAgeMeterPoints` rules give from `cityYields`,
 *  added up. Returns what it added, or `null` where it was counted already.
 */
export declare const countInMeter: (
  city: City,
  cityYields: Yield[],
  game: Pick<Game, 'extension' | 'rules'>,
  turn: number
) => number | null;
/** Options for `registerGoldenAges`. */
export interface GoldenAgeOptions {
  /** The rules' ids start `<prefix>:`. `base-golden-age` without. */
  prefix?: string;
  /**
   * Where the rule that ends golden ages and fills the meter runs among the player's turn start rules: ahead of the
   *  set's own pass over its cities' yields, which the sets run at `High` (1000). 900 without.
   */
  turnStart?: Priority;
}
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
export declare const registerGoldenAges: (
  game: GoldenAgeGame & Pick<Game, 'classes'>,
  { prefix, turnStart }?: GoldenAgeOptions
) => void;
export { GREAT_PEOPLE, METER };
export default registerGoldenAges;
