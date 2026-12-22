import { GoldenAgeCause } from '../causes';
import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * A golden age has started for `player`, from `cause`, adding `turns`: `extended` when one was on already, which it
 *  lengthens. For notices and the computer players.
 */
export declare class GoldenAgeStarted extends Rule<
  [player: Player, cause: GoldenAgeCause, turns: number, extended: boolean],
  void
> {}
export default GoldenAgeStarted;
