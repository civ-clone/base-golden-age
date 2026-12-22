import { GoldenAgeCause, GREAT_PEOPLE, METER } from './causes';
import { GOLDEN_AGE, goldenAgeApplies } from './goldenAge';
import City from '@civ-clone/core-city/City';
import CityTileYield from '@civ-clone/core-city/Rules/CityTileYield';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldenAgeLength from './Rules/GoldenAgeLength';
import GoldenAgeMeterPoints from './Rules/GoldenAgeMeterPoints';
import GoldenAgeMeterThreshold from './Rules/GoldenAgeMeterThreshold';
import GoldenAgeRequirement from './Rules/GoldenAgeRequirement';
import Player from '@civ-clone/core-player/Player';
import Priority from '@civ-clone/core-rule/Priority';
import Production from '@civ-clone/base-terrain-yield-production/Production';
import Tile from '@civ-clone/core-world/Tile';
import Yield from '@civ-clone/core-yield/Yield';
import YieldModifier from '@civ-clone/core-city/Rules/YieldModifier';
import { goldenAgesStarted } from './GoldenAgesStarted';

// Ready-made rules a set's glue chooses from: how long a golden age lasts, how many great people it takes, what the
//  meter counts and fills at, and the two styles of production bonus, Civilization IV's and Civilization V's.

/** Options every helper takes. */
export interface HelperOptions {
  /** The rules' ids start `<prefix>:`. `base-golden-age` without. */
  prefix?: string;
}

/** A `GoldenAgeLength` rule: every golden age lasts `turns`, whatever its cause. */
export const goldenAgeLength = (
  turns: number,
  { prefix = 'base-golden-age' }: HelperOptions = {}
): GoldenAgeLength[] => [
  new GoldenAgeLength(
    `${prefix}:golden-age/length`,
    new Effect((player: Player, cause: GoldenAgeCause): number => turns)
  ),
];

/**
 * How many great people a player needs for their next golden age, after `count` from great people: `steps[count]`,
 *  and the last of `steps` from then on.
 */
export const requirementAfter = (
  count: number,
  steps: number[] = [1, 2, 3]
): number => steps[Math.min(count, steps.length - 1)];

/**
 * A `GoldenAgeRequirement` rule: 1 great person for the first golden age from great people, then 2, then 3, and 3 from
 *  then on (Civilization IV's, as `steps`), counting only those from great people.
 */
export const greatPeopleRequirement = (
  game: Pick<Game, 'extension'>,
  {
    prefix = 'base-golden-age',
    steps = [1, 2, 3],
  }: HelperOptions & { steps?: number[] } = {}
): GoldenAgeRequirement[] => [
  new GoldenAgeRequirement(
    `${prefix}:golden-age/requirement`,
    new Effect((player: Player): number =>
      requirementAfter(
        game.extension(goldenAgesStarted).count(player, GREAT_PEOPLE),
        steps
      )
    )
  ),
];

/** How a city's citizens count towards the meter, each a turn. */
export type MeterWeights = { content: number; happy: number; unhappy: number };

/** What `content`, `happy` and `unhappy` citizens add to the meter with `weights`: unhappy ones take away. */
export const meterPointsFrom = (
  { content, happy, unhappy }: MeterWeights,
  weights: MeterWeights
): number =>
  content * weights.content + happy * weights.happy - unhappy * weights.unhappy;

/**
 * A `GoldenAgeMeterPoints` rule, from a set's own reading of a city's citizens (`citizens`, from the yields its pass
 *  worked out), with `weights`.
 */
export const meterPoints = (
  citizens: (city: City, cityYields: Yield[]) => MeterWeights,
  weights: MeterWeights,
  { prefix = 'base-golden-age' }: HelperOptions = {}
): GoldenAgeMeterPoints[] => [
  new GoldenAgeMeterPoints(
    `${prefix}:golden-age/meter-points`,
    new Effect((city: City, cityYields: Yield[]): number =>
      meterPointsFrom(citizens(city, cityYields), weights)
    )
  ),
];

/**
 * Civilization V's meter threshold, after `count` golden ages from the meter, for a player with `cities`: `first` +
 *  `step` × `count`, and `perCity` more of that for each city beyond the first, rounded down.
 */
export const civ5MeterThresholdAfter = (
  count: number,
  cities: number,
  { first = 500, step = 250, perCity = 0.01 } = {}
): number =>
  Math.floor((first + step * count) * (1 + perCity * Math.max(0, cities - 1)));

/** A `GoldenAgeMeterThreshold` rule, Civilization V's (`civ5MeterThresholdAfter`), counting the player's cities. */
export const civ5MeterThreshold = (
  game: Pick<Game, 'cities' | 'extension'>,
  {
    prefix = 'base-golden-age',
    ...numbers
  }: HelperOptions & { first?: number; step?: number; perCity?: number } = {}
): GoldenAgeMeterThreshold[] => [
  new GoldenAgeMeterThreshold(
    `${prefix}:golden-age/meter-threshold`,
    new Effect((player: Player): number =>
      civ5MeterThresholdAfter(
        game.extension(goldenAgesStarted).count(player, METER),
        game.cities
          .getByPlayer(player)
          .filter((city: City): boolean => !city.destroyed()).length,
        numbers
      )
    )
  ),
];

/** Options for `civ4Production`. */
export interface Civ4ProductionOptions extends HelperOptions {
  /** How much more each tile gives: 1 without. */
  bonus?: number;
  /** Where it comes among the set's `CityTileYield` rules: `Normal` without. */
  priority?: Priority;
  /** The yields it adds to, each on a tile that already gives at least one of it: shields without. */
  YieldTypes?: (typeof Yield)[];
}

/**
 * Civilization IV's production bonus: while its player has a golden age, each tile a city works that gives at least
 *  one shield (of each of `YieldTypes`) gives `bonus` more, as a `CityTileYield` rule, so the city screen's tiles,
 *  where the city places its workers and its total all agree. It goes where `priority` puts it among the set's own,
 *  after anything that takes shields away.
 */
export const civ4Production = (
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  {
    prefix = 'base-golden-age',
    bonus = 1,
    priority,
    YieldTypes = [Production],
  }: Civ4ProductionOptions = {}
): CityTileYield[] => [
  new CityTileYield(
    `${prefix}:city/tile-yield/golden-age`,
    ...(priority === undefined ? [] : [priority]),
    new Criterion((city: City): boolean =>
      goldenAgeApplies(city.player(), game)
    ),
    new Effect((city: City, tile: Tile, yields: Yield[]): void =>
      YieldTypes.forEach((YieldType: typeof Yield): void => {
        const ofType = yields.filter(
          (tileYield: Yield): boolean => tileYield instanceof YieldType
        );

        if (
          ofType.reduce(
            (total: number, tileYield: Yield): number =>
              total + tileYield.value(),
            0
          ) >= 1
        ) {
          ofType[0].add(bonus, GOLDEN_AGE);
        }
      })
    )
  ),
];

/** Options for `civ5Production`. */
export interface Civ5ProductionOptions extends HelperOptions {
  /** The share of the city's base production it adds: 0.2 without. */
  share?: number;
  /** The yield it adds to: shields without. */
  YieldType?: typeof Yield;
}

/**
 * Civilization V's production bonus: while its player has a golden age, a city makes `share` more of its base
 *  production (what its yield rules gave, before any modifier), rounded down, as a `YieldModifier`.
 */
export const civ5Production = (
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  {
    prefix = 'base-golden-age',
    share = 0.2,
    YieldType = Production,
  }: Civ5ProductionOptions = {}
): YieldModifier[] => [
  new YieldModifier(
    `${prefix}:city/yield-modifier/golden-age`,
    new Criterion((city: City): boolean =>
      goldenAgeApplies(city.player(), game)
    ),
    new Effect((city: City, yields: Yield[], base: Yield[]): Yield[] => {
      const added = Math.floor(
        base
          .filter((cityYield: Yield): boolean => cityYield instanceof YieldType)
          .reduce(
            (total: number, cityYield: Yield): number =>
              total + cityYield.value(),
            0
          ) * share
      );

      return added > 0 ? [new YieldType(added, GOLDEN_AGE)] : [];
    })
  ),
];
