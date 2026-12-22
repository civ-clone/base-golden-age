import City from '@civ-clone/core-city/City';
import Rule from '@civ-clone/core-rule/Rule';
import Yield from '@civ-clone/core-yield/Yield';
/**
 * What `city` adds to its player's golden age meter this turn, from `cityYields`, its yields as its set's own pass
 *  worked them out, so the set's happiness is read from them rather than worked out again. Every answer that is a
 *  number is added; less than nought takes away.
 */
export declare class GoldenAgeMeterPoints extends Rule<
  [city: City, cityYields: Yield[]],
  number
> {}
export default GoldenAgeMeterPoints;
