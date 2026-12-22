import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * How many great people `player` needs together for their next golden age. The first answer that is a number above
 *  nought counts; with none, great people start no golden age.
 */
export declare class GoldenAgeRequirement extends Rule<
  [player: Player],
  number
> {}
export default GoldenAgeRequirement;
