import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
/** Points to a millionth, so sums of fifths don't drift. */
export declare const roundMeter: (value: number) => number;
/**
 * A player's golden age meter: the points their cities' happiness has added, never below nought, emptied when it
 *  fills. It also keeps the turn it last counted and the ids of the cities it counted in it (not the cities, which may
 *  be destroyed or captured since), so each city counts once a turn,
 *  however many of its yields the set's pass processes, and a game loaded part way through a turn's start counts none
 *  twice.
 */
export declare class GoldenAgeMeter extends DataObject {
  private _counted;
  private _countedTurn;
  private _player;
  private _points;
  constructor(player: Player);
  /** Adds `value` (less than nought takes away), never leaving the meter below nought. */
  add(value: number): void;
  /** The ids of the cities counted in `countedTurn`. */
  counted(): string[];
  /** The turn the meter last counted a city in. */
  countedTurn(): number | null;
  /** Whether `city` has been counted in `turn`. */
  countedIn(city: City, turn: number): boolean;
  /** Empties the meter, as when it fills. */
  empty(): void;
  /** Notes `city` as counted in `turn`: a new turn forgets the last turn's. */
  markCounted(city: City, turn: number): void;
  player(): Player;
  points(): number;
}
export declare class GoldenAgeMeterRegistry extends EntityRegistry<GoldenAgeMeter> {
  private _byPlayer;
  constructor();
  /** The player's meter, if they have one yet: reading never makes one. */
  getByPlayer(player: Player): GoldenAgeMeter | null;
  /** The player's meter, made the first time it's asked for: only to add to, as one made is saved. */
  forPlayer(player: Player): GoldenAgeMeter;
}
/** Each player's golden age meter, saved with the game. */
export declare const goldenAgeMeters: import('@civ-clone/core-game/Extension').Extension<GoldenAgeMeterRegistry>;
export default GoldenAgeMeter;
