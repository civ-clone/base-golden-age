import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * What `player`'s golden age meter fills at. The first answer that is a number above nought counts; with none, the
 *  meter never fills.
 */
export declare class GoldenAgeMeterThreshold extends Rule<
  [player: Player],
  number
> {}
export default GoldenAgeMeterThreshold;
