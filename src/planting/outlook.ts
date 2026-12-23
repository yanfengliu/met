/**
 * Which ways the world outside shows from inside the museum, so that a room without a window draws none of the planting and the street, and a window only what it
 * faces. One letter stands for a square of `CELL` metres on a floor: a point where nothing outside shows, a blank where nobody can stand, and otherwise one of
 * `WAYS`, each a set of sixteen directions: bit k from k to k + 1 sixteenths of the way round from +X toward +Z.
 * Found by casting rays through the finished model without its glass, from eyes 3 m apart at a visitor's height and then from some 80,000 random ones
 * (outlook.test.ts casts some again). A square has what every eye within 3 m of it sees, the grid's with one direction more on either side. A ray that can only
 * meet the sky does not count, nor does an opening that shows less than half a square degree of the outside, half a thumbnail at arm's length.
 */
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y, SECOND_FLOOR_Y } from '../model/frame.js';
import { insideFootprint } from '../model/site/footprint.js';

export const WAYS_ROUND = 16;
/** Every way at once: outside, and wherever the plan says nothing. */
export const ALL_WAYS = 0xffff;

const CELL = 6;
const FROM_X = -156;
const FROM_Z = -186;
/** Under the lowest of the roofs an eye might stand on; the roof garden and all above it is outside. */
const ROOFS = 17;

const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const WAYS: readonly number[] = [
  0x007e, 0x00ff, 0x80ff, 0x7e00, 0x0078, 0x001c, 0x07fe, 0xff81, 0xc3ff, 0x81ff, 0xffff, 0x1ffc, 0x003c, 0x00fe, 0xf81f, 0xc001,
  0x0008, 0x1800, 0x001e, 0xc0ff, 0x0810, 0x3c00, 0xe781, 0xf0ff, 0x3e00, 0x7800, 0x0038, 0xf007, 0x01fe, 0x0fff, 0x8100, 0xf9ff,
  0x0fe0, 0x3f80, 0x07c0, 0x03e0, 0x1008, 0x081f, 0x3e7e, 0xfc3f, 0xff00, 0x07f0, 0x3c18, 0x00f8, 0x1838, 0xffbd, 0xfc00, 0x7e18,
  0x810f, 0xe3ff, 0xffe0, 0xf801, 0x1c1e, 0x81c3, 0x903c, 0xffd1, 0xff1f, 0x3f3c, 0xfc03, 0x18fe, 0x99e7, 0x8914,
];

/** From the park's side to the avenue's, south on the left. */
const PLANS: readonly { readonly level: number; readonly rows: readonly string[] }[] = [
  {
    level: GROUND_FLOOR_Y,
    rows: [
      '                        ....                        ',
      '                       ......                       ',
      '                      ........                      ',
      '  pEEEEEEEEE         ..........         wwwwwwwwww  ',
      '  99EEEEEEEE        uu..ppJJ...         33wwwwwwww  ',
      '  u9p..EE...        uu.Z6hhHI..         uu........  ',
      ' uuu........        rGGZ6hhHk11         uu........  ',
      ' uuu......ppwwwJEEpwwi3H6hhHBiiwwwEEEEEE9u........  ',
      '  uu......ppwwwJEOhhhhhH....ZhhhhhhEEEEE9r........  ',
      '  uu.............zdddyyy....zdddddy...............  ',
      '  uu.............zdddyyy....ddddddy...............  ',
      '  uu.............zdddyyv....dddddyy...............  ',
      '  uu.............zdddVVy....zddvyyy...............  ',
      '..rr.............zdVVVVy....zddvyVV...............qq',
      '.................zdVQyyy....zzVVy50.ffmA.AAqq.....KK',
      '.................zvvvvyy....zzVVy50fffmmAAAeef....KK',
      '.................zvvvvyy....zzVVV50fffmmAmmeee....KK',
      '.................zvvQQyy....vvvvQ00ffmmmmmaeee....KK',
      '.................zQQQQvv....vvvvV00ssammmmaaee....KK',
      '.............qq..f0QQQQ.....zvvQQ00ssbAmmaaaee....KK',
      '...........fffAAAA0QQQu.....zvVSSLLLsbammaaaee....KK',
      '..........qfffmAAASSSuurr...K00SSLLLLbbbaaaaee....KK',
      '..........qfffmAAASSSurrr...K00SSfLLLbbbbbaaee....KK',
      '...........sammaamm77Srrr...K0222NNbbbbbbbbccc..ff22',
      'RJCCgCRR.sssaaaaaamma7rrr...KK222NNccbbccccttttttNxx',
      'JPgggggCCCCjbaaannmmaerr.....K22mcccccccccctttttxNxo',
      'GllggggCCCCjjnnann77a.........saaxxcccccccctttxxxxxx',
      'GGlgggggCgnCCCCann77a.........saaxxcccccccctttxxxxxx',
      'JGgiDgggCbbCCCCnnnnam.........faabccccccccttxxXXxxFF',
      'GGgiDgggCbbbjCnnnnaaa.........sa77ccccccccttXXXFFxFF',
      'gggggiijjjWjjjjjjjjjjjjjjjjjjjjj77cccccckkiiXXXFFxFF',
      'ggDDniicjitj11111888jjjjjjjjjjjj     DD kkiiXXXXFFkk',
      'DgDDnabbntte                            NkiiiXXXFFkk',
      '                                                    ',
    ],
  },
  {
    level: MAIN_FLOOR_Y,
    rows: [
      '                                                    ',
      '                       .Wbe.                        ',
      '                      ..ttPI.                       ',
      '                     ..FFkkkI.          33wwwwwwww  ',
      '  zdOOddddII         .UFFhkkHI.         33wwkkwwww  ',
      '  UOOOOOOOHI         ZZ6U HHHH.         uu..ss....  ',
      '  U6hhhhhhHI         ZZhhHUhhH.         SSssss....  ',
      '  zZkkhhhhHhhhhTTT     h33hhhH   .hhhhhTTlasssss..  ',
      '  zYYY3OOOhhhhhTTTddddyO33hOOdyddd4kkkkkklgDDDWWE.  ',
      '  pYYY3hHHhhhhTTTTddddyvzddyddydddN4kkkkklgIJDWW9.  ',
      '  zYY3HHHrUUOOkkTTddyyv..44zddyvvvUOOOOOHHI..BBBWs  ',
      '  z333JGGrzzddkkT5.......ff.zzrzvvdUOOOOHHI..BBBoo  ',
      '  .IIIRJJ.zUUdkkk5.......qq......rdUOdOHHH...ZZBoo  ',
      '...IIIJIEJhhUd4MMT...............rzdddhhhHpp.ZZZUU4s',
      'llgPPPJPPJhhddd55T................z66hkT4hhpBBBB66kx',
      'lllgPPJPPJYYdddVQQ...............rz6N4TT4hhpBcoB66kF',
      'llllPPPJJRYYddvQQQ...............rr.W4QV.....LL   FF',
      'llllPPPGJJJYdvrQQv...............rr..rrr.....tt   FF',
      'lllllPPGGJJYvvrzvv...............rr.qSrr..qq.oo   FF',
      'llllllPGGJYYvvrvvv..................qKr0q.qq.oo   FF',
      'llllllGGGJYYKSSQvVq...........ee....qKr0q.qq.oo   FF',
      'kklllGGGGIIIffuu.qq.ff.......eee....qKK...qq.BB   oo',
      'kkllGGGGIIIIffuuufq.ff.......ee.....qq..qqqq.BBBoooo',
      'llllGGGIIIIIffuuufq..ss......ee...ppLLDDWqqWBBBooooo',
      'llllllgggPPIAAASLfq..ssf.aa.ee...pppNNZZppooBBB6oooo',
      'JggnngCnnRf.AAAMMAf.sssfsaaeee...22pWoZZppttBBBB6ooo',
      'PggggCCCCCfssnRMMee.saaaaaaaaeeeec2p22NoppftppZBBooB',
      'PgggggggCCjCCnCllnannnnannanneeanRuWcnns..stppZZpooo',
      'PlDDDggPCCjjjbjjCnannnnbbnanneeanbbsnntpbbLttaMMaxoo',
      'llDDDggPggjbbbbjjnbbbbbbbbbbbnccbbccccccbcccttttxxxx',
      'DDDDkkkiigbbbbbbbnbbbiiiijjiiiicbbccccccbjjjiiiixxxx',
      'DDDDiiiiiXxx        .iiiijjiiii.        lkkiiiiXXFFF',
      'GkDDiiiiiXxx                            GkkiiiiXXFkF',
      '         RRR                                        ',
    ],
  },
  {
    level: SECOND_FLOOR_Y,
    rows: [
      '                                                    ',
      '                                                    ',
      '                        kk                          ',
      '                       Ykk                          ',
      '                       YY.                          ',
      '                       ...                          ',
      '                                                    ',
      '                HhpEEwJJ    pEEwwwJ                 ',
      '                H4tjjigg.ii.2jjiiiJ                 ',
      '                y5555DDkokkITxxxNNuNN               ',
      '                IMkHHHH4okkGhUUU44uNN    yy         ',
      '                vMMly.yTTfmmzzzz0MeNN    yy..       ',
      '                 MMe...mm.fmA...5Me44      ..       ',
      '                MMM....mm..mmae.5MeUU               ',
      '                MMMe...mm..mmae.27eUU.........      ',
      '                MMMe...AA..AAee.5Fb......ee... tte  ',
      '                SMMe........qee.5FLLu.AA.ee... NNe  ',
      '                SSSe.ff.....smAq.LLLu.AA...... NN   ',
      '                uMM..ff..ff.fmAq..............      ',
      '                rvv......mm.........qq........ ..   ',
      '                rr.......mm.qq......qq........ ..   ',
      '                 ........mm.qq....fsqfu.......      ',
      '                 ....ff .maaf.....fssfu.......      ',
      '                 ....ff.ffeamA....fssLL.............',
      '                 .....mmffeeAA......qWp.pp.ppppBBBBB',
      '..qRRR.ffu       ....saaaaaaaaAu...     pp.ppppttxoo',
      '..gggnmnas       KrrLsaaaaaaaaee...     ....WWcttxoo',
      '.GlggmmJCa..     rrrLsaaaaaaaaee...     ....WWcttBoo',
      '.GDDg..Iga..     rrrLss      eRR...     eeqqWWbR.Boo',
      '..DDlgaDie..     rrrLLbbbbnbbnRR...     RRfmA.ppWBoo',
      '..DDGgaWbe 1111118888LbbbbbbbbR....     RRnCCatNBtFo',
      '..         1111118888    pp pp          llgjjcbtNNFo',
      '..                                      lkibccbbNNoo',
      '                                         pp         ',
    ],
  },
];

const onPlan = (floor: number, x: number, z: number): number => {
  const letter = PLANS[floor]?.rows[Math.floor((z - FROM_Z) / CELL)]?.[Math.floor((x - FROM_X) / CELL)] ?? ' ';
  return letter === ' ' ? ALL_WAYS : letter === '.' ? 0 : (WAYS[LETTERS.indexOf(letter)] ?? ALL_WAYS);
};

/** Whether an eye there is in the museum. */
export const indoors = (x: number, y: number, z: number): boolean => y < ROOFS && insideFootprint(x, z);

/** The ways the outside shows to an eye in the museum. One that is not at a visitor's height, as a mirrored one is not, takes the floors above and below it. */
export function outlook(x: number, y: number, z: number): number {
  const over = PLANS.findIndex(({ level }) => y < level + 0.6);
  const floor = (over < 0 ? PLANS.length : over) - 1;
  const own = onPlan(floor, x, z);
  return y < (PLANS[floor]?.level ?? -Infinity) + 2.6 ? own : own | onPlan(floor + 1, x, z);
}
