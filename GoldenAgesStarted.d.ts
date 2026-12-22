import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import { GoldenAgeCause } from './causes';
import Player from '@civ-clone/core-player/Player';
/** Counts by cause, as a save holds them. */
export type CountsByCause = {
  [cause: string]: number;
};
/**
 * How many golden ages a player has started, by cause: those from great people raise how many great people the next
 *  takes, and those from the meter raise what the meter fills at, each apart from the other. One that lengthens a
 *  golden age already on counts too.
 */
export declare class GoldenAgesStarted extends DataObject {
  private _player;
  private _started;
  constructor(player: Player);
  /** Counts one more from `cause`. */
  add(cause: GoldenAgeCause): void;
  /** How many have started from `cause`: from every cause, with none given. */
  count(cause?: GoldenAgeCause): number;
  player(): Player;
  /** How many have started from each cause, in the order of the causes. */
  started(): CountsByCause;
}
export declare class GoldenAgesStartedRegistry extends EntityRegistry<GoldenAgesStarted> {
  private _byPlayer;
  constructor();
  /** The player's counts, if they have any yet: reading never makes one. */
  getByPlayer(player: Player): GoldenAgesStarted | null;
  /** How many golden ages `player` has started from `cause` (from every cause, with none given). */
  count(player: Player, cause?: GoldenAgeCause): number;
  /** The player's counts, made the first time they're asked for: only to add to, as one made is saved. */
  forPlayer(player: Player): GoldenAgesStarted;
}
/** Each player's golden ages started, by cause, saved with the game. */
export declare const goldenAgesStarted: import('@civ-clone/core-game/Extension').Extension<GoldenAgesStartedRegistry>;
export default GoldenAgesStarted;
