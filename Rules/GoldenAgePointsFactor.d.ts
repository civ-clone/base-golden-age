import City from '@civ-clone/core-city/City';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * What `city`'s great person points are multiplied by while its player has a golden age. The first answer that is a
 *  number counts; with none, 2.
 */
export declare class GoldenAgePointsFactor extends Rule<[city: City], number> {}
export default GoldenAgePointsFactor;
