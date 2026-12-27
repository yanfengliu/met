/**
 * The gallery works, by object ID, whose pedestals the page's one sun (src/viewer/sun.ts) reaches, or the floor within 35 cm of them, which is as far as the edge of a
 * shadow is soft: found by rays from each pedestal's sides and top and from round them toward the sun through the finished building, where a pane lets it by and a
 * laylight spreads it. One that is missing here shows a faint strip of shade at its foot in the sun; one too many costs 48 triangles.
 */
export const IN_SUN: ReadonlySet<number> = new Set([
  35, 1029, 1524, 2383, 2473, 3577, 4474, 4475, 4596, 4923, 5762, 5879, 6802, 7212, 7874, 8022, 8391, 9319, 9359, 9489, 9850, 14318, 14319, 14343, 15547,
  15980, 16298, 17653, 19405, 19860, 20121, 20282, 20325, 20356, 21586, 241816, 245493, 247590, 247593, 247875, 248306, 248644, 250569, 250673, 250947,
  251098, 251467, 251800, 252468, 253370, 254508, 254698, 255152, 255391, 255946, 307630, 311262, 311294, 311944, 313386, 314299, 314366, 314778, 317802,
  318345, 543864, 544102, 544127, 544185, 544189, 544211, 544227, 544234, 544448, 544803, 545111, 545488, 545546, 548519, 634951,
]);
