import City from '@civ-clone/core-city/City';
import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import { defineExtension } from '@civ-clone/core-game/Extension';

/** Points to a millionth, so sums of fifths don't drift. */
export const roundMeter = (value: number): number =>
  Math.round(value * 1e6) / 1e6;

/**
 * A player's golden age meter: the points their cities' happiness has added, never below nought, emptied when it
 *  fills. It also keeps the turn it last counted and the ids of the cities it counted in it (not the cities, which may
 *  be destroyed or captured since), so each city counts once a turn,
 *  however many of its yields the set's pass processes, and a game loaded part way through a turn's start counts none
 *  twice.
 */
export class GoldenAgeMeter extends DataObject {
  private _counted: string[] = [];
  private _countedTurn: number | null = null;
  private _player: Player;
  private _points: number = 0;

  constructor(player: Player) {
    super();

    this._player = player;

    this.addKey('counted', 'countedTurn', 'player', 'points');
  }

  /** Adds `value` (less than nought takes away), never leaving the meter below nought. */
  add(value: number): void {
    this._points = Math.max(0, roundMeter(this._points + value));
  }

  /** The ids of the cities counted in `countedTurn`. */
  counted(): string[] {
    return [...this._counted];
  }

  /** The turn the meter last counted a city in. */
  countedTurn(): number | null {
    return this._countedTurn;
  }

  /** Whether `city` has been counted in `turn`. */
  countedIn(city: City, turn: number): boolean {
    return this._countedTurn === turn && this._counted.includes(city.id());
  }

  /** Empties the meter, as when it fills. */
  empty(): void {
    this._points = 0;
  }

  /** Notes `city` as counted in `turn`: a new turn forgets the last turn's. */
  markCounted(city: City, turn: number): void {
    if (this._countedTurn !== turn) {
      this._countedTurn = turn;
      this._counted = [];
    }

    if (!this._counted.includes(city.id())) {
      this._counted.push(city.id());
    }
  }

  player(): Player {
    return this._player;
  }

  points(): number {
    return this._points;
  }
}

export class GoldenAgeMeterRegistry extends EntityRegistry<GoldenAgeMeter> {
  private _byPlayer = this.index(
    (meter: GoldenAgeMeter): Player => meter.player()
  );

  constructor() {
    super(GoldenAgeMeter);
  }

  /** The player's meter, if they have one yet: reading never makes one. */
  getByPlayer(player: Player): GoldenAgeMeter | null {
    return this._byPlayer.get(player)[0] ?? null;
  }

  /** The player's meter, made the first time it's asked for: only to add to, as one made is saved. */
  forPlayer(player: Player): GoldenAgeMeter {
    const existing = this.getByPlayer(player);

    if (existing !== null) {
      return existing;
    }

    const meter = new GoldenAgeMeter(player);

    this.register(meter);

    return meter;
  }
}

/** Each player's golden age meter, saved with the game. */
export const goldenAgeMeters = defineExtension('base-golden-age:meter', {
  create: () => new GoldenAgeMeterRegistry(),
  disposition: 'state',
});

export default GoldenAgeMeter;
