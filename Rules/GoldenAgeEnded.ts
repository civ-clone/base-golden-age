import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';

/** `player`'s golden age has ended. For notices and the computer players. */
export class GoldenAgeEnded extends Rule<[player: Player], void> {}

export default GoldenAgeEnded;
