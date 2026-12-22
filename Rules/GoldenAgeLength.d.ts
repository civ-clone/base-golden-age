import { GoldenAgeCause } from '../causes';
import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * How many turns a golden age `player` starts from `cause` lasts. The first answer that is a whole number above nought
 *  counts; with none, no golden age starts.
 */
export declare class GoldenAgeLength extends Rule<
  [player: Player, cause: GoldenAgeCause],
  number
> {}
export default GoldenAgeLength;
