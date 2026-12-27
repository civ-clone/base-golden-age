import { GREAT_PEOPLE, GoldenAgeCause, METER } from './causes';
import GoldenAgeMeter, { goldenAgeMeters } from './GoldenAgeMeter';
import GoldenAgesStarted, { goldenAgesStarted } from './GoldenAgesStarted';
import {
  PendingEffect,
  PendingEffectRegistry,
} from '@civ-clone/core-pending-effect';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Defeated from '@civ-clone/core-player/Rules/Defeated';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldenAgeEnded from './Rules/GoldenAgeEnded';
import GoldenAgeLength from './Rules/GoldenAgeLength';
import GoldenAgeMeterPoints from './Rules/GoldenAgeMeterPoints';
import GoldenAgeMeterThreshold from './Rules/GoldenAgeMeterThreshold';
import GoldenAgePointsFactor from './Rules/GoldenAgePointsFactor';
import GoldenAgeRequirement from './Rules/GoldenAgeRequirement';
import GoldenAgeStarted from './Rules/GoldenAgeStarted';
import Player from '@civ-clone/core-player/Player';
import Priority from '@civ-clone/core-rule/Priority';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Yield from '@civ-clone/core-yield/Yield';
import YieldModifier from '@civ-clone/core-city/Rules/YieldModifier';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import { kindOfPoints } from '@civ-clone/core-great-person/Yields';

/** The handler a golden age is recorded under, as a `PendingEffect` on its player. A save names it. */
export const GOLDEN_AGE = 'base-golden-age:golden-age';

/** What golden ages read of a game. */
export type GoldenAgeGame = Pick<
  Game,
  'extension' | 'pendingEffects' | 'rules' | 'turn'
>;

/** `player`'s golden age record, or `null`: one ended but not yet discharged is still returned. */
export const goldenAgeOf = (
  player: Player,
  game: Pick<Game, 'pendingEffects'>
): PendingEffect | null =>
  game.pendingEffects
    .getByTarget(player)
    .find(
      (pendingEffect: PendingEffect): boolean =>
        pendingEffect.handler() === GOLDEN_AGE
    ) ?? null;

/** The first turn whose yields `player`'s golden age adds to, and the turn it ends on (which it doesn't add to). */
export const goldenAgeTurns = (
  player: Player,
  game: Pick<Game, 'pendingEffects'>
): { firstTurn: number; endTurn: number } | null => {
  const goldenAge = goldenAgeOf(player, game);

  if (goldenAge === null) {
    return null;
  }

  const { firstTurn, endTurn } = goldenAge.data();

  return { firstTurn: Number(firstTurn), endTurn: Number(endTurn) };
};

/**
 * Whether `player` has a golden age on in `turn` (this turn, without): from when it starts until the turn it ends on,
 *  worked out from the turns it holds, so it is over on the turn it ends on whether or not its record has been
 *  discharged yet, whatever order the turn's start rules run in.
 */
export const inGoldenAge = (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  turn: number = game.turn.value()
): boolean => {
  const turns = goldenAgeTurns(player, game);

  return turns !== null && turn < turns.endTurn;
};

/**
 * Whether `player`'s golden age adds to the yields worked out in `turn` (this turn, without): from its first turn until
 *  the turn it ends on. One started by an order in a turn is under way (`inGoldenAge`) but adds nothing until the next
 *  turn's, as that turn's yields were worked out before it began; the meter's, at the start of a player's turn, adds
 *  to that turn's. The production bonuses and the doubled points ask this, so a city's yields never show it early.
 */
export const goldenAgeApplies = (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  turn: number = game.turn.value()
): boolean => {
  const turns = goldenAgeTurns(player, game);

  return turns !== null && turns.firstTurn <= turn && turn < turns.endTurn;
};

/**
 * How many turns' yields `player`'s golden age adds to from this turn on, counting this turn's if it adds to it (one
 *  started in a turn adds to the next): none with none on.
 */
export const turnsLeft = (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  turn: number = game.turn.value()
): number => {
  const turns = goldenAgeTurns(player, game);

  if (turns === null || turn >= turns.endTurn) {
    return 0;
  }

  return turns.endTurn - Math.max(turn, turns.firstTurn);
};

/** The first answer of `rules` that is a number above nought, or `null`. */
const firstAbove0 = (answers: unknown[]): number | null =>
  answers.find(
    (answer: unknown): answer is number =>
      typeof answer === 'number' && Number.isFinite(answer) && answer > 0
  ) ?? null;

/** How long a golden age `player` starts from `cause` lasts: the first `GoldenAgeLength` answer, or `null`. */
export const lengthOf = (
  player: Player,
  cause: GoldenAgeCause,
  game: Pick<Game, 'rules'>
): number | null => {
  const length = firstAbove0(
    game.rules.process(GoldenAgeLength, player, cause)
  );

  return length === null ? null : Math.floor(length);
};

/** How many great people `player` needs together for a golden age: the first `GoldenAgeRequirement` answer, else `Infinity`. */
export const requirementOf = (
  player: Player,
  game: Pick<Game, 'rules'>
): number =>
  firstAbove0(game.rules.process(GoldenAgeRequirement, player)) ?? Infinity;

/** What `player`'s meter fills at: the first `GoldenAgeMeterThreshold` answer, else `Infinity`. */
export const meterThresholdOf = (
  player: Player,
  game: Pick<Game, 'rules'>
): number =>
  firstAbove0(game.rules.process(GoldenAgeMeterThreshold, player)) ?? Infinity;

/** `player`'s meter, read without making one: its points, and what it fills at. */
export const meterOf = (
  player: Player,
  game: Pick<Game, 'extension' | 'rules'>
): { points: number; threshold: number } => ({
  points: game.extension(goldenAgeMeters).getByPlayer(player)?.points() ?? 0,
  threshold: meterThresholdOf(player, game),
});

/**
 * Ends `player`'s golden age at once, if they have a record of one, under way or over but not yet discharged: takes it
 *  away and processes the `GoldenAgeEnded` rules, once. Returns whether there was one.
 */
export const endGoldenAge = (
  player: Player,
  game: Pick<Game, 'pendingEffects' | 'rules'>
): boolean => {
  const goldenAge = goldenAgeOf(player, game);

  if (goldenAge === null) {
    return false;
  }

  game.pendingEffects.unregister(goldenAge);
  game.rules.process(GoldenAgeEnded, player);

  return true;
};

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
export const startGoldenAge = (
  player: Player,
  cause: GoldenAgeCause,
  game: GoldenAgeGame,
  { firstTurn = game.turn.value() + 1 }: StartOptions = {}
): boolean => {
  if (isBarbarian(player)) {
    return false;
  }

  const length = lengthOf(player, cause, game);

  if (length === null) {
    return false;
  }

  const existing = goldenAgeOf(player, game),
    extended = existing !== null && inGoldenAge(player, game),
    turns = goldenAgeTurns(player, game);

  if (existing !== null && extended && turns !== null) {
    existing.setData({
      ...existing.data(),
      endTurn: String(Math.max(turns.endTurn, firstTurn) + length),
    });
  } else {
    // One over but not yet discharged (its end is processed at its player's next turn start) ends first, so its
    //  `GoldenAgeEnded` rules run before the new one's `GoldenAgeStarted`.
    if (existing !== null) {
      endGoldenAge(player, game);
    }

    game.pendingEffects.register(
      new PendingEffect(GOLDEN_AGE, player, {
        firstTurn: String(firstTurn),
        endTurn: String(firstTurn + length),
      })
    );
  }

  game.extension(goldenAgesStarted).forPlayer(player).add(cause);
  game.rules.process(GoldenAgeStarted, player, cause, length, extended);

  return true;
};

/** Registers what ending a golden age does on `pendingEffects`: the `GoldenAgeEnded` rules are processed. */
export const registerGoldenAgeHandler = (
  pendingEffects: PendingEffectRegistry,
  game: Pick<Game, 'rules'>
): void =>
  pendingEffects.handler(GOLDEN_AGE, (pendingEffect: PendingEffect): void => {
    game.rules.process(GoldenAgeEnded, pendingEffect.target() as Player);
  });

/**
 * Counts `city` in its player's meter for `turn`, once: what its `GoldenAgeMeterPoints` rules give from `cityYields`,
 *  added up. Returns what it added, or `null` where it was counted already.
 */
export const countInMeter = (
  city: City,
  cityYields: Yield[],
  game: Pick<Game, 'extension' | 'rules'>,
  turn: number
): number | null => {
  const meters = game.extension(goldenAgeMeters),
    existing = meters.getByPlayer(city.player());

  if (existing?.countedIn(city, turn)) {
    return null;
  }

  const added = game.rules
      .process(GoldenAgeMeterPoints, city, cityYields)
      .filter(
        (points: unknown): points is number =>
          typeof points === 'number' && Number.isFinite(points)
      )
      .reduce((total: number, points: number): number => total + points, 0),
    meter: GoldenAgeMeter = existing ?? meters.forPlayer(city.player());

  meter.add(added);
  meter.markCounted(city, turn);

  return added;
};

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
export const registerGoldenAges = (
  game: GoldenAgeGame & Pick<Game, 'classes'>,
  {
    prefix = 'base-golden-age',
    turnStart = new Priority(900),
  }: GoldenAgeOptions = {}
): void => {
  registerGoldenAgeHandler(game.pendingEffects, game);
  game.classes.register(GoldenAgeMeter, GoldenAgesStarted);

  game.rules.register(
    new TurnStart(
      `${prefix}:player/turn-start/golden-age`,
      turnStart,
      new Criterion((player: Player): boolean => !isBarbarian(player)),
      new Effect((player: Player): void => {
        const turn = game.turn.value(),
          goldenAge = goldenAgeOf(player, game);

        if (goldenAge !== null && !inGoldenAge(player, game, turn)) {
          game.pendingEffects.discharge(goldenAge);
        }

        const meter = game.extension(goldenAgeMeters).getByPlayer(player);

        // A full meter waits for a golden age already on to end, as it rests during one.
        if (
          meter !== null &&
          !inGoldenAge(player, game, turn) &&
          meter.points() > 0 &&
          meter.points() >= meterThresholdOf(player, game)
        ) {
          meter.empty();
          startGoldenAge(player, METER, game, { firstTurn: turn });
        }
      })
    ),
    new Defeated(
      `${prefix}:player/defeated/golden-age`,
      new Effect((player: Player): void => {
        endGoldenAge(player, game);
      })
    ),
    new ProcessYield(
      `${prefix}:city/process-yield/meter`,
      new Criterion(
        (cityYield: Yield, city: City): boolean =>
          !city.destroyed() &&
          !isBarbarian(city.player()) &&
          !inGoldenAge(city.player(), game)
      ),
      new Effect((cityYield: Yield, city: City, cityYields: Yield[]): void => {
        // (rechecked, as the set's other rules for this yield may have changed it since the criteria were checked)
        if (city.destroyed() || inGoldenAge(city.player(), game)) {
          return;
        }

        countInMeter(city, cityYields, game, game.turn.value());
      })
    ),
    new YieldModifier(
      `${prefix}:city/yield-modifier/great-person-points`,
      new Criterion((city: City): boolean =>
        goldenAgeApplies(city.player(), game)
      ),
      new Effect((city: City, yields: Yield[], base: Yield[]): Yield[] => {
        const factor =
            game.rules
              .process(GoldenAgePointsFactor, city)
              .find(
                (answer: unknown): answer is number =>
                  typeof answer === 'number' && Number.isFinite(answer)
              ) ?? 2,
          byClass = new Map<typeof Yield, number>();

        base.forEach((cityYield: Yield): void => {
          const Points = cityYield.constructor as typeof Yield;

          if (kindOfPoints(Points) !== null) {
            byClass.set(Points, (byClass.get(Points) ?? 0) + cityYield.value());
          }
        });

        return [...byClass.entries()]
          .filter(([, value]): boolean => value !== 0)
          .map(
            ([Points, value]): Yield =>
              new Points(value * (factor - 1), GOLDEN_AGE)
          );
      })
    )
  );
};

export { GREAT_PEOPLE, METER };

export default registerGoldenAges;
