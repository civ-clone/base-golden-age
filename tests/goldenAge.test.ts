import {
  GOLDEN_AGE,
  countInMeter,
  goldenAgeApplies,
  goldenAgeOf,
  inGoldenAge,
  meterOf,
  registerGoldenAgeHandler,
  requirementOf,
  startGoldenAge,
  turnsLeft,
} from '../goldenAge';
import { GREAT_PEOPLE, METER } from '../causes';
import GoldenAgeMeter, { goldenAgeMeters } from '../GoldenAgeMeter';
import GoldenAgesStarted, { goldenAgesStarted } from '../GoldenAgesStarted';
import {
  civ4Production,
  civ5MeterThreshold,
  civ5MeterThresholdAfter,
  civ5Production,
  goldenAgeLength,
  greatPeopleRequirement,
  meterPoints,
  meterPointsFrom,
  requirementAfter,
} from '../styles';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import CityTileYield from '@civ-clone/core-city/Rules/CityTileYield';
import Defeated from '@civ-clone/core-player/Rules/Defeated';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldenAgeEnded from '../Rules/GoldenAgeEnded';
import GoldenAgeMeterPoints from '../Rules/GoldenAgeMeterPoints';
import GoldenAgePointsFactor from '../Rules/GoldenAgePointsFactor';
import GoldenAgeStarted from '../Rules/GoldenAgeStarted';
import { PendingEffect } from '@civ-clone/core-pending-effect';
import Player from '@civ-clone/core-player/Player';
import Production from '@civ-clone/base-terrain-yield-production/Production';
import Tile from '@civ-clone/core-world/Tile';
import Yield from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';
import { gameForLoad } from '@civ-clone/core-save-game/gameForLoad';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { save } from '@civ-clone/core-save-game/save';
import setUp, { Plains, Testers } from './lib/setUp';

const eight = (game: Game): void =>
    game.rules.register(...goldenAgeLength(8, { prefix: 'test' })),
  // A meter that each city adds `points` to a turn, filling at `threshold`.
  meter =
    (points: number, threshold: number) =>
    (game: Game): void => {
      eight(game);
      game.rules.register(
        ...meterPoints(
          () => ({ content: points, happy: 0, unhappy: 0 }),
          { content: 1, happy: 1, unhappy: 1 },
          { prefix: 'test' }
        ),
        ...civ5MeterThreshold(game, { prefix: 'test', first: threshold })
      );
    },
  // Each pass's turn that a golden age doubled points in.
  boosted = (passes: { turn: number; points: number }[]): number[] =>
    passes.filter(({ points }) => points === 6).map(({ turn }) => turn);

describe('golden ages', (): void => {
  it('should register nothing when the package is imported', (): void => {
    expect(new Game().rules.entries()).to.have.length(0);
  });

  it("should last 8 of its player's turns, from the next, when started in a turn", async (): Promise<void> => {
    const { game, passes, player, turn } = await setUp(eight);

    turn();
    expect(startGoldenAge(player, GREAT_PEOPLE, game)).to.equal(true);
    expect(inGoldenAge(player, game)).to.equal(true);
    expect(turnsLeft(player, game)).to.equal(8);

    for (let i = 0; i < 12; i++) {
      turn();
    }

    expect(boosted(passes)).to.eql([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(goldenAgeOf(player, game)).to.equal(null);
    expect(inGoldenAge(player, game)).to.equal(false);
    expect(turnsLeft(player, game)).to.equal(0);
  });

  it("should last 8 of its player's turns, from that turn, when the meter fills at its start", async (): Promise<void> => {
    const { game, passes, player, turn } = await setUp(meter(100, 250));

    // 100 a turn: full after the third turn's pass, so it starts at the fourth turn's start, and adds to its last on
    //  the eleventh (the meter rests meanwhile, so nothing lengthens it).
    for (let i = 0; i < 8; i++) {
      turn();
    }

    expect(boosted(passes)).to.eql([4, 5, 6, 7, 8]);
    expect(turnsLeft(player, game)).to.equal(4);
    expect(game.extension(goldenAgesStarted).count(player, METER)).to.equal(1);
    expect(
      game.extension(goldenAgesStarted).count(player, GREAT_PEOPLE)
    ).to.equal(0);
  });

  it('should lengthen one already on, by as much, counting it too', async (): Promise<void> => {
    const { game, passes, player, turn } = await setUp(eight),
      started: [string, number, boolean][] = [];

    game.rules.register(
      new GoldenAgeStarted(
        new Effect(
          (who: Player, cause: string, turns: number, extended: boolean) =>
            started.push([cause, turns, extended])
        )
      )
    );
    turn();
    startGoldenAge(player, GREAT_PEOPLE, game);

    for (let i = 0; i < 3; i++) {
      turn();
    }

    startGoldenAge(player, METER, game);
    // This turn's among them, as it adds to it: 4 to 17.
    expect(turnsLeft(player, game)).to.equal(14);

    for (let i = 0; i < 20; i++) {
      turn();
    }

    expect(boosted(passes)).to.have.length(16);
    expect(started).to.eql([
      [GREAT_PEOPLE, 8, false],
      [METER, 8, true],
    ]);
    expect(
      game.extension(goldenAgesStarted).forPlayer(player).started()
    ).to.eql({ [GREAT_PEOPLE]: 1, [METER]: 1 });
  });

  it('should lengthen one on its last turn, so none of its turns is lost', async (): Promise<void> => {
    const { game, passes, player, turn } = await setUp(eight);

    turn();
    startGoldenAge(player, GREAT_PEOPLE, game);

    for (let i = 0; i < 8; i++) {
      turn();
    }

    // Its last turn's yields are done: the next is the first it doesn't add to.
    expect(turnsLeft(player, game)).to.equal(1);
    startGoldenAge(player, GREAT_PEOPLE, game);

    for (let i = 0; i < 12; i++) {
      turn();
    }

    expect(boosted(passes)).to.eql([
      2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
    ]);
  });

  it('should tell its end once, as its record is discharged', async (): Promise<void> => {
    const { game, player, turn } = await setUp(eight),
      ended: Player[] = [];

    game.rules.register(
      new GoldenAgeEnded(new Effect((who: Player) => ended.push(who)))
    );
    turn();
    startGoldenAge(player, GREAT_PEOPLE, game);

    for (let i = 0; i < 15; i++) {
      turn();
    }

    expect(ended).to.eql([player]);
  });

  it('should start none where no rule says how long, and none for the barbarians', async (): Promise<void> => {
    const { game, player } = await setUp(),
      barbarian = new Player(game.rules);

    barbarian.setCivilization(new Barbarian());

    expect(startGoldenAge(player, GREAT_PEOPLE, game)).to.equal(false);
    expect(goldenAgeOf(player, game)).to.equal(null);

    eight(game);
    expect(startGoldenAge(barbarian, GREAT_PEOPLE, game)).to.equal(false);
    expect(game.extension(goldenAgesStarted).entries()).to.be.empty;
  });

  it('should double great person points while one is on, by the factor its rule gives', async (): Promise<void> => {
    const { city, game, player, total, turn } = await setUp(eight),
      points = (): number =>
        total(
          city.yields(),
          // Any points class counts: the Scientist's here.
          city.yields().find((cityYield) => cityYield.value() === 3)!
            .constructor as typeof Yield
        );

    expect(points()).to.equal(3);
    turn();
    startGoldenAge(player, GREAT_PEOPLE, game);
    // Started in this turn, it doubles the next turn's.
    expect(points()).to.equal(3);
    turn();
    expect(points()).to.equal(6);

    game.rules.register(new GoldenAgePointsFactor(new Effect((): number => 3)));
    expect(points()).to.equal(9);
    // Shields aren't points.
    expect(total(city.yields(), Production)).to.equal(5);
  });
});

describe('the golden age meter', (): void => {
  it('should count each city once a turn, however many of its yields are processed', async (): Promise<void> => {
    const { game, player, turn } = await setUp(meter(3, 1000));

    turn();
    turn();

    expect(meterOf(player, game).points).to.equal(6);
  });

  it('should keep the ids of the cities it counted, not the cities, so none destroyed is held on to', async (): Promise<void> => {
    const { city, game, player, turn } = await setUp(meter(3, 1000));

    turn();

    const counted = game.extension(goldenAgeMeters).getByPlayer(player)!;

    expect(counted.counted()).to.eql([city.id()]);
    expect(counted.countedIn(city, game.turn.value())).to.equal(true);

    expect(counted.counted().every((id) => typeof id === 'string')).to.equal(
      true
    );
  });

  it('should never go below nought', async (): Promise<void> => {
    const { city, game, player, turn } = await setUp(meter(3, 1000));

    turn();
    game.rules.register(
      new GoldenAgeMeterPoints(new Effect((): number => -10))
    );
    turn();

    expect(meterOf(player, game).points).to.equal(0);
    expect(countInMeter(city, [], game, game.turn.value())).to.equal(null);
  });

  it('should empty when it fills, and fill again at more, from the meter golden ages alone', async (): Promise<void> => {
    const { game, player, turn } = await setUp(meter(100, 200));

    expect(meterOf(player, game).threshold).to.equal(200);

    for (let i = 0; i < 3; i++) {
      turn();
    }

    expect(inGoldenAge(player, game)).to.equal(true);
    // Emptied at the third turn's start, and resting through its golden age.
    expect(meterOf(player, game)).to.eql({ points: 0, threshold: 450 });

    startGoldenAge(player, GREAT_PEOPLE, game);
    expect(meterOf(player, game).threshold).to.equal(450);
  });

  it('should rest while a golden age is on, from the meter or from great people, and go on once it ends', async (): Promise<void> => {
    const { game, player, turn } = await setUp(meter(100, 250));

    // Full after the third turn's pass: the golden age adds to the fourth to the eleventh turns' yields.
    for (let i = 0; i < 3; i++) {
      turn();
    }

    expect(meterOf(player, game).points).to.equal(300);

    for (let i = 0; i < 8; i++) {
      turn();
      expect(inGoldenAge(player, game)).to.equal(true);
      expect(meterOf(player, game).points).to.equal(0);
    }

    turn();
    expect(inGoldenAge(player, game)).to.equal(false);
    expect(meterOf(player, game).points).to.equal(100);

    // One from great people rests it too, from the turn after it starts (this turn's pass had come already).
    startGoldenAge(player, GREAT_PEOPLE, game);
    turn();
    expect(meterOf(player, game).points).to.equal(100);
  });

  it('should hold a full meter until a golden age already on ends', async (): Promise<void> => {
    const { game, player, turn } = await setUp(meter(100, 200));

    // Full after the second turn's pass, when great people start a golden age: the third to the tenth turns'.
    turn();
    turn();
    expect(meterOf(player, game).points).to.equal(200);
    startGoldenAge(player, GREAT_PEOPLE, game);

    for (let i = 0; i < 8; i++) {
      turn();
      expect(meterOf(player, game).points).to.equal(200);
      expect(game.extension(goldenAgesStarted).count(player, METER)).to.equal(
        0
      );
    }

    // It ends on the eleventh turn, so the meter's starts then.
    turn();
    expect(game.extension(goldenAgesStarted).count(player, METER)).to.equal(1);
    expect(meterOf(player, game).points).to.equal(0);
    expect(turnsLeft(player, game)).to.equal(8);
  });

  it("should read nothing into a game it isn't counting yet", async (): Promise<void> => {
    const { game, player } = await setUp(meter(3, 1000));

    expect(meterOf(player, game)).to.eql({ points: 0, threshold: 1000 });
    expect(game.extension(goldenAgeMeters).entries()).to.be.empty;
  });

  it('should weigh content, happy and unhappy citizens', (): void => {
    expect(
      meterPointsFrom(
        { content: 5, happy: 2, unhappy: 3 },
        { content: 0.2, happy: 1, unhappy: 1 }
      )
    ).to.equal(0);
  });
});

describe('the rule helpers', (): void => {
  it('should ask 1, 2, 3 and then 3 great people, by golden ages from great people only', async (): Promise<void> => {
    const { game, player } = await setUp((game) => {
      eight(game);
      game.rules.register(...greatPeopleRequirement(game, { prefix: 'test' }));
    });

    expect([0, 1, 2, 3, 7].map((count) => requirementAfter(count))).to.eql([
      1, 2, 3, 3, 3,
    ]);
    expect(requirementOf(player, game)).to.equal(1);
    startGoldenAge(player, METER, game);
    expect(requirementOf(player, game)).to.equal(1);
    startGoldenAge(player, GREAT_PEOPLE, game);
    expect(requirementOf(player, game)).to.equal(2);
  });

  it("should give Civilization V's meter threshold, a hundredth more for each city beyond the first", (): void => {
    expect(civ5MeterThresholdAfter(0, 1)).to.equal(500);
    expect(civ5MeterThresholdAfter(2, 1)).to.equal(1000);
    expect(civ5MeterThresholdAfter(1, 11)).to.equal(825);
  });

  describe("Civilization IV's production", (): void => {
    const tileWith = (...yields: Yield[]): Yield[] => yields,
      bonus = async (yields: Yield[], on: boolean): Promise<number> => {
        const { city, game, player, total } = await setUp((game) => {
          eight(game);
          game.rules.register(...civ4Production(game, { prefix: 'test' }));
        });

        if (on) {
          startGoldenAge(player, GREAT_PEOPLE, game, {
            firstTurn: game.turn.value(),
          });
        }

        const before = total(yields, Production);

        game.rules.process(CityTileYield, city, city.tile() as Tile, yields);

        return total(yields, Production) - before;
      };

    it('should add a shield to a tile that gives one or more, while one is on', async (): Promise<void> => {
      expect(await bonus(tileWith(new Production(1)), true)).to.equal(1);
      expect(
        await bonus(tileWith(new Production(3), new Production(-1)), true)
      ).to.equal(1);
    });

    it('should add none to a tile with no shields, or with none on', async (): Promise<void> => {
      expect(await bonus(tileWith(), true)).to.equal(0);
      expect(
        await bonus(tileWith(new Production(1), new Production(-1)), true)
      ).to.equal(0);
      expect(await bonus(tileWith(new Production(2)), false)).to.equal(0);
    });

    it("should be among the city's own tile yields, on the city screen and in its total", async (): Promise<void> => {
      const { city, game, player } = await setUp((game) => {
        eight(game);
        game.rules.register(...civ4Production(game, { prefix: 'test' }));
      });

      startGoldenAge(player, GREAT_PEOPLE, game, {
        firstTurn: game.turn.value(),
      });

      const yields = city.tileYields(city.tile());

      expect(
        yields
          .filter((tileYield) => tileYield instanceof Production)
          .flatMap((tileYield) => tileYield.values())
          .map(([, provider]) => provider)
      ).to.include(GOLDEN_AGE);
    });
  });

  it("should add a fifth of the city's base production, rounded down, in Civilization V's style", async (): Promise<void> => {
    const { city, game, player, total } = await setUp((game) => {
      eight(game);
      game.rules.register(...civ5Production(game, { prefix: 'test' }));
    });

    expect(total(city.yields(), Production)).to.equal(5);
    startGoldenAge(player, GREAT_PEOPLE, game, {
      firstTurn: game.turn.value(),
    });
    expect(total(city.yields(), Production)).to.equal(6);
  });

  it('should add nothing to a city in the turn an order starts one, and from the next turn on', async (): Promise<void> => {
    const { city, game, player, total, turn } = await setUp((game) => {
      eight(game);
      game.rules.register(...civ4Production(game, { prefix: 'test' }));
    });

    turn();

    const now = game.turn.value(),
      shields = (): number => total(city.tileYields(city.tile()), Production);

    expect(shields()).to.equal(2);
    startGoldenAge(player, GREAT_PEOPLE, game);

    // Under way, with all 8 of its turns left, but not adding to this turn's yields, worked out before it began.
    expect(inGoldenAge(player, game)).to.equal(true);
    expect(goldenAgeApplies(player, game)).to.equal(false);
    expect(turnsLeft(player, game)).to.equal(8);
    expect(shields()).to.equal(2);

    turn();
    expect(goldenAgeApplies(player, game)).to.equal(true);
    expect(turnsLeft(player, game)).to.equal(8);
    expect(shields()).to.equal(3);

    // Its last turn is the eighth after the one it began in.
    expect(goldenAgeApplies(player, game, now + 8)).to.equal(true);
    expect(goldenAgeApplies(player, game, now + 9)).to.equal(false);
    expect(turnsLeft(player, game, now + 8)).to.equal(1);
  });

  it('should end it once, telling its end, when its player is defeated', async (): Promise<void> => {
    const { game, player, turn } = await setUp(eight),
      ended: Player[] = [];

    game.rules.register(
      new GoldenAgeEnded(new Effect((who: Player) => ended.push(who)))
    );
    turn();
    startGoldenAge(player, GREAT_PEOPLE, game);
    game.rules.process(Defeated, player, null);

    expect(goldenAgeOf(player, game)).to.equal(null);
    expect(ended).to.eql([player]);

    game.rules.process(Defeated, player, null);
    expect(ended).to.eql([player]);
  });

  it('should end one over but not yet discharged, telling its end, before starting the next', async (): Promise<void> => {
    const { game, player } = await setUp(eight),
      told: string[] = [];

    game.rules.register(
      new GoldenAgeEnded(new Effect(() => told.push('ended'))),
      new GoldenAgeStarted(new Effect(() => told.push('started')))
    );
    // Over in turn 1, its record waiting for its player's next turn start.
    game.pendingEffects.register(
      new PendingEffect(GOLDEN_AGE, player, { firstTurn: '-8', endTurn: '0' })
    );
    expect(inGoldenAge(player, game)).to.equal(false);

    startGoldenAge(player, GREAT_PEOPLE, game);

    expect(told).to.eql(['ended', 'started']);
    expect(
      game.pendingEffects
        .getByTarget(player)
        .filter((pendingEffect) => pendingEffect.handler() === GOLDEN_AGE)
    ).to.have.length(1);
  });
});

describe('saving', (): void => {
  const PLUGINS = { '@civ-clone/base-golden-age': 'test' };

  it('should save the golden age, the counts and the meter, and end it once loaded', async (): Promise<void> => {
    const { game, player, turn } = await setUp(meter(30, 1000));

    game.engine.registerPlugins(PLUGINS);
    registerClasses(game);
    game.classes.register(Plains, Testers);
    turn();
    turn();
    // After this turn's pass: the meter counted it, then rests from the next.
    startGoldenAge(player, GREAT_PEOPLE, game);

    const file = save(game, { name: 'test', createdAt: 0 }),
      loaded = gameForLoad(game);

    hydrate(file, loaded);
    registerGoldenAgeHandler(loaded.pendingEffects, loaded);

    const [loadedPlayer] = loaded.players.entries(),
      [started] = loaded.extension(goldenAgesStarted).entries(),
      [loadedMeter] = loaded.extension(goldenAgeMeters).entries(),
      [record] = loaded.pendingEffects.getByHandler(GOLDEN_AGE);

    expect(record).to.be.instanceOf(PendingEffect);
    expect(record.target()).to.equal(loadedPlayer);
    expect(record.data()).to.eql(goldenAgeOf(player, game)!.data());
    expect(turnsLeft(loadedPlayer, loaded)).to.equal(turnsLeft(player, game));
    expect(started).to.be.instanceOf(GoldenAgesStarted);
    expect(started.player()).to.equal(loadedPlayer);
    expect(started.count(GREAT_PEOPLE)).to.equal(1);
    expect(loadedMeter).to.be.instanceOf(GoldenAgeMeter);
    expect(loadedMeter.points()).to.equal(60);
    // Counted this turn, as saved part way through it: a second pass counts nothing.
    expect(
      countInMeter(
        loaded.cities
          .entries()
          .find((city) => city.id() === loadedMeter.counted()[0])!,
        [],
        loaded,
        loaded.turn.value()
      )
    ).to.equal(null);

    const ended: Player[] = [];

    loaded.rules.register(
      new GoldenAgeEnded(new Effect((who: Player) => ended.push(who)))
    );

    for (let i = 0; i < 10; i++) {
      loaded.turn.increment();
      loaded.pendingEffects
        .getByHandler(GOLDEN_AGE)
        .filter(() => !inGoldenAge(loadedPlayer, loaded))
        .forEach((effect) => loaded.pendingEffects.discharge(effect));
    }

    expect(ended).to.eql([loadedPlayer]);
  });
});
