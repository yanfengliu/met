/**
 * Real daylight in a museum is a two-hundredth of the daylight outside, and an eye that has settled sees both. The page's eye settles over a few seconds and
 * must show both through one doorway, so the light keeps that order and shortens the range: lamps, and daylight that has come through glass, count this many
 * times over. An artistic choice; the sun's own beam is not changed. This module imports nothing, so that the bake (scripts/light/bake.ts) can load it as it is.
 */
export const LAMP_GAIN = 4.5;
