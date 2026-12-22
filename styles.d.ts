import City from '@civ-clone/core-city/City';
import CityTileYield from '@civ-clone/core-city/Rules/CityTileYield';
import Game from '@civ-clone/core-game/Game';
import GoldenAgeLength from './Rules/GoldenAgeLength';
import GoldenAgeMeterPoints from './Rules/GoldenAgeMeterPoints';
import GoldenAgeMeterThreshold from './Rules/GoldenAgeMeterThreshold';
import GoldenAgeRequirement from './Rules/GoldenAgeRequirement';
import Priority from '@civ-clone/core-rule/Priority';
import Yield from '@civ-clone/core-yield/Yield';
import YieldModifier from '@civ-clone/core-city/Rules/YieldModifier';
/** Options every helper takes. */
export interface HelperOptions {
  /** The rules' ids start `<prefix>:`. `base-golden-age` without. */
  prefix?: string;
}
/** A `GoldenAgeLength` rule: every golden age lasts `turns`, whatever its cause. */
export declare const goldenAgeLength: (
  turns: number,
  { prefix }?: HelperOptions
) => GoldenAgeLength[];
/**
 * How many great people a player needs for their next golden age, after `count` from great people: `steps[count]`,
 *  and the last of `steps` from then on.
 */
export declare const requirementAfter: (
  count: number,
  steps?: number[]
) => number;
/**
 * A `GoldenAgeRequirement` rule: 1 great person for the first golden age from great people, then 2, then 3, and 3 from
 *  then on (Civilization IV's, as `steps`), counting only those from great people.
 */
export declare const greatPeopleRequirement: (
  game: Pick<Game, 'extension'>,
  {
    prefix,
    steps,
  }?: HelperOptions & {
    steps?: number[] | undefined;
  }
) => GoldenAgeRequirement[];
/** How a city's citizens count towards the meter, each a turn. */
export type MeterWeights = {
  content: number;
  happy: number;
  unhappy: number;
};
/** What `content`, `happy` and `unhappy` citizens add to the meter with `weights`: unhappy ones take away. */
export declare const meterPointsFrom: (
  { content, happy, unhappy }: MeterWeights,
  weights: MeterWeights
) => number;
/**
 * A `GoldenAgeMeterPoints` rule, from a set's own reading of a city's citizens (`citizens`, from the yields its pass
 *  worked out), with `weights`.
 */
export declare const meterPoints: (
  citizens: (city: City, cityYields: Yield[]) => MeterWeights,
  weights: MeterWeights,
  { prefix }?: HelperOptions
) => GoldenAgeMeterPoints[];
/**
 * Civilization V's meter threshold, after `count` golden ages from the meter, for a player with `cities`: `first` +
 *  `step` × `count`, and `perCity` more of that for each city beyond the first, rounded down.
 */
export declare const civ5MeterThresholdAfter: (
  count: number,
  cities: number,
  {
    first,
    step,
    perCity,
  }?: {
    first?: number | undefined;
    step?: number | undefined;
    perCity?: number | undefined;
  }
) => number;
/** A `GoldenAgeMeterThreshold` rule, Civilization V's (`civ5MeterThresholdAfter`), counting the player's cities. */
export declare const civ5MeterThreshold: (
  game: Pick<Game, 'cities' | 'extension'>,
  {
    prefix,
    ...numbers
  }?: HelperOptions & {
    first?: number;
    step?: number;
    perCity?: number;
  }
) => GoldenAgeMeterThreshold[];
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
export declare const civ4Production: (
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  { prefix, bonus, priority, YieldTypes }?: Civ4ProductionOptions
) => CityTileYield[];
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
export declare const civ5Production: (
  game: Pick<Game, 'pendingEffects' | 'turn'>,
  { prefix, share, YieldType }?: Civ5ProductionOptions
) => YieldModifier[];
