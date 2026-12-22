import City from '@civ-clone/core-city/City';
import Civilization from '@civ-clone/core-civilization/Civilization';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Generator from '@civ-clone/core-world-generator/Generator';
import { GreatScientistPoints } from '@civ-clone/core-great-person/Yields';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import Production from '@civ-clone/base-terrain-yield-production/Production';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TileYield from '@civ-clone/core-world/Rules/Yield';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import World from '@civ-clone/core-world/World';
import Yield from '@civ-clone/core-yield/Yield';
import High from '@civ-clone/core-rule/Priorities/High';
import registerGoldenAges from '../../goldenAge';

export class Plains extends Land {}

export class Testers extends Civilization {}

class PlainsGenerator extends Generator {
  async generate(): Promise<Terrain[]> {
    return new Array(this.height() * this.width())
      .fill(0)
      .map((): Terrain => new Plains());
  }
}

/** A set's base yield, as its own pass processes it. */
export class Food extends Yield {}

/**
 * A game with golden ages and one city of one player, making 5 shields and 3 Scientist points a turn, its tiles 2 shields each. Its set's pass
 *  at its player's turn start (`turn`) runs at `High`, as the sets' do: it works out the city's yields once, notes
 *  whether a golden age added to them (`passes`), and processes three base totals. `setRules` registers rules ahead
 *  of the package's own, as a set's glue does.
 */
export const setUp = async (
  setRules: (game: Game) => void = (): void => {}
) => {
  const game = new Game(),
    passes: { turn: number; shields: number; points: number }[] = [];

  // Each tile gives 2 shields.
  game.rules.register(
    new TileYield(new Effect((): Yield[] => [new Production(2)]))
  );
  setRules(game);
  registerGoldenAges(game);

  const world = await new World(
      new PlainsGenerator(8, 8),
      game.rules,
      game.landMasses
    ).build(),
    player = new Player(game.rules),
    city = new City(player, world.get(3, 3), 'City', game.rules),
    total = (yields: Yield[], Type: typeof Yield): number =>
      yields
        .filter((cityYield): boolean => cityYield instanceof Type)
        .reduce((sum, cityYield): number => sum + cityYield.value(), 0);

  game.rules.register(
    new CityYield(
      'test:city/yield/base',
      new Effect((): Yield[] => [
        new Production(5),
        new GreatScientistPoints(3),
      ])
    ),
    new TurnStart(
      'test:player/turn-start/process-city-yields',
      new High(),
      new Effect((turnPlayer: Player): void => {
        game.cities.getByPlayer(turnPlayer).forEach((turnCity: City): void => {
          const cityYields = turnCity.yields();

          passes.push({
            turn: game.turn.value(),
            shields: total(cityYields, Production),
            points: total(cityYields, GreatScientistPoints),
          });
          [new Food(2), new Production(5), new Food(1)].forEach((cityYield) =>
            game.rules.process(ProcessYield, cityYield, turnCity, cityYields)
          );
        });
      })
    )
  );
  player.setCivilization(new Testers());
  game.cities.register(city);
  game.players.register(player);

  // The player's next turn: the turn goes up, and its start rules run.
  const turn = (): void => {
    game.turn.increment();
    game.rules.process(TurnStart, player);
  };

  return { city, game, passes, player, total, turn, world };
};

export default setUp;
