import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import { GoldenAgeCause } from './causes';
import Player from '@civ-clone/core-player/Player';
import { defineExtension } from '@civ-clone/core-game/Extension';

/** Counts by cause, as a save holds them. */
export type CountsByCause = { [cause: string]: number };

/**
 * How many golden ages a player has started, by cause: those from great people raise how many great people the next
 *  takes, and those from the meter raise what the meter fills at, each apart from the other. One that lengthens a
 *  golden age already on counts too.
 */
export class GoldenAgesStarted extends DataObject {
  private _player: Player;
  private _started: CountsByCause = {};

  constructor(player: Player) {
    super();

    this._player = player;

    this.addKey('player', 'started');
  }

  /** Counts one more from `cause`. */
  add(cause: GoldenAgeCause): void {
    this._started[cause] = (this._started[cause] ?? 0) + 1;
  }

  /** How many have started from `cause`: from every cause, with none given. */
  count(cause?: GoldenAgeCause): number {
    if (cause !== undefined) {
      return this._started[cause] ?? 0;
    }

    return Object.values(this._started).reduce(
      (total: number, count: number): number => total + count,
      0
    );
  }

  player(): Player {
    return this._player;
  }

  /** How many have started from each cause, in the order of the causes. */
  started(): CountsByCause {
    return Object.fromEntries(
      Object.keys(this._started)
        .sort()
        .map((cause): [string, number] => [cause, this._started[cause]])
    );
  }
}

export class GoldenAgesStartedRegistry extends EntityRegistry<GoldenAgesStarted> {
  private _byPlayer = this.index(
    (started: GoldenAgesStarted): Player => started.player()
  );

  constructor() {
    super(GoldenAgesStarted);
  }

  /** The player's counts, if they have any yet: reading never makes one. */
  getByPlayer(player: Player): GoldenAgesStarted | null {
    return this._byPlayer.get(player)[0] ?? null;
  }

  /** How many golden ages `player` has started from `cause` (from every cause, with none given). */
  count(player: Player, cause?: GoldenAgeCause): number {
    return this.getByPlayer(player)?.count(cause) ?? 0;
  }

  /** The player's counts, made the first time they're asked for: only to add to, as one made is saved. */
  forPlayer(player: Player): GoldenAgesStarted {
    const existing = this.getByPlayer(player);

    if (existing !== null) {
      return existing;
    }

    const started = new GoldenAgesStarted(player);

    this.register(started);

    return started;
  }
}

/** Each player's golden ages started, by cause, saved with the game. */
export const goldenAgesStarted = defineExtension('base-golden-age:started', {
  create: () => new GoldenAgesStartedRegistry(),
  disposition: 'state',
});

export default GoldenAgesStarted;
