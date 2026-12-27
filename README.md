# base-golden-age

Golden ages for civ-clone, for any rule set's glue to use.

- **A golden age** is a `PendingEffect` on its player, under `base-golden-age:golden-age`, holding the first turn whose
  yields it adds to and the turn it ends on, so a save keeps it. `startGoldenAge(player, cause, game)` starts one, or
  lengthens one already on by as much. `inGoldenAge` (under way) and `turnsLeft` read it, and `goldenAgeApplies`
  (whether it adds to a turn's yields: one an order starts adds from the next turn) is what the bonuses ask.
  `endGoldenAge` ends one at once, as a defeated player's is, and as one over but not yet discharged is before the next.
- **Two counts** for each player, saved: golden ages from great people (`GREAT_PEOPLE`) and from the meter (`METER`).
  Each raises only its own next requirement.
- **The happiness meter,** saved for each player: each of their cities adds to it once a turn, during the set's own
  pass over its yields, what its `GoldenAgeMeterPoints` rules give from those yields. It never goes below nought. When
  it reaches what `GoldenAgeMeterThreshold` says, at the start of its player's turn, a golden age starts and it empties.
  It rests while its player has a golden age on, from whatever cause, as Civilization V's does: nothing is added or
  taken away until that golden age ends, and a meter that filled just before one waits for it to end.
- **Great person points** are doubled while one adds to its player's yields (`GoldenAgePointsFactor`).

## Rules

| Rule                      | Arguments                          | Answer                                                 |
| ------------------------- | ---------------------------------- | ------------------------------------------------------ |
| `GoldenAgeLength`         | `[Player, cause]`                  | its turns                                              |
| `GoldenAgeRequirement`    | `[Player]`                         | how many great people it takes                         |
| `GoldenAgeMeterPoints`    | `[City, yields]`                   | what the city adds to the meter this turn              |
| `GoldenAgeMeterThreshold` | `[Player]`                         | what the meter fills at                                |
| `GoldenAgePointsFactor`   | `[City]`                           | what great person points are multiplied by (2 without) |
| `GoldenAgeStarted`        | `[Player, cause, turns, extended]` | told                                                   |
| `GoldenAgeEnded`          | `[Player]`                         | told                                                   |

## Ready-made rules

- `goldenAgeLength(turns)`, `greatPeopleRequirement(game)` (1, 2, 3, then 3) and `civ5MeterThreshold(game)` (500 + 250
  for each golden age from the meter, and 1% more for each city beyond the first).
- `meterPoints(citizens, weights)`, from a set's own reading of a city's content, happy and unhappy citizens.
- **Production,** a set registers one or neither:
  - `civ4Production(game, { priority })`: a `CityTileYield` rule, +1 shield on each worked tile that already gives one,
    placed among the set's own tile rules by `priority`, so the city screen, worker placement and the city's total
    agree;
  - `civ5Production(game)`: a `YieldModifier`, +20% of the city's base production, rounded down.

`registerGoldenAges(game)` registers the handler and the rules. Importing this package registers nothing.
