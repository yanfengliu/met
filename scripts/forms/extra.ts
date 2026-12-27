/**
 * Additional small works and furnishings. Read from the Met records in src/model/galleries/objects-*.ts, including the object name, medium and measures.
 * The poses, lost details and colours of separate parts are interpretations. A size after the line gives width, height and depth in metres.
 */
export const EXTRA: Readonly<Record<number, string>> = {
  // Early India. Two ornaments of a pair are displayed separately, with the open ends opposed.
  39320: 'kundala skin:gilt',
  39676: 'kundala reverse skin:gilt',
  38084: 'ringstone skin:grey-stone',
  38431: 'stand woman full r:hip l:out sari @india ~rows ^polos +deity +beads skin:#45332b _slab high.055',

  // The western Himalayas and the east of India.
  38258: 'stand r:fear l:hold monk @buddha ~snail long low skin:silver lips:copper cloth:bronze _lotus high.12',
  38245: 'reliquary skin:ivory gilt:gilt @@0,0,0,0,1,.89',
  72383: 'stand r:fear l:hold l=vase dhoti @gandhara ~topknot ^diadem long low +bodhisattva skin:gilt cloth:silver _lotus high.11 @@0,0,0,0,1,.928',
  38583: 'mahisha skin:schist || stand r:hold l:belly r2:high l2:out r3:out l3:up r=trident l=noose r2=sword l2=wheel r3=bow l3=lotus woman full sari @india ~topknot ^mukuta +deity skin:schist @@0,.368,-.045,0,.77',
  38931: 'shrinearch stand r:give l:hold wetrobe @india ~snail ^crown long low +necklace +armlets _lotus high.17 skin:bronze gilt:copper lips:copper',

  // Sri Lanka, Thailand, Vietnam and Burma.
  74832: 'lotus r:teach l:teach shawl @india ~snail long low size1.15 skin:dark-bronze _lotus high.09',
  889442: 'jewelcase skin:ivory gilt:gilt',
  39197: 'stand r:fear l:give wetrobe @india ~snail long low size1.1 skin:gilt _lotus high.06',
  38974: 'padded ease r:rest l:knee dhoti @india ~topknot ^diadem low +deity skin:bronze _lotus high.12',
  75413: 'stand r:fear l:hold monk @buddha ~snail ^flame long low size1.14 skin:gilt cloth:gilt _octagon high.09',
  75586: 'cuffed stand stout r:hold l:chest r=sceptre doublet @india ~short ^turban beard12 +necklace skin:ivory hair:black-wood cloth:#94483d gilt:gilt _slab high.045',
  38616: 'earrings @india ~locks ^diadem low worn:.28 on:block high:.075 skin:terracotta',
  39173: 'stand r:hold l:give r=lotus dhoti @india ~topknot ^diadem +bodhisattva skin:bronze _lotus high.09',
  75407: 'padded ease stout r:knee l:hold l=fruit dhoti @india ~smooth ^mukuta +deity skin:brass _lotus high.15',
  38177: 'stand r:elbow l:stump sampot @khmer ~topknot long size1.12 low +necklace skin:sandstone _slab high.035',
  51170: 'contra r:give l:hold l=lotus dhoti @khmer ~rows ^diadem long +bodhisattva skin:gilt _lotus high.085',
  38958: 'stand r:give l:hold r2:high l2:up l=vase r2=lotus sampot @thai ~topknot +deity skin:dark-bronze _plinth high.055',
  38949: 'contra r:elbow l:hold l=vase sampot @khmer ~topknot long low +necklace skin:bronze _slab high.025',
  73150: 'lotus r:earth l:lap shawl @buddha ~snail long low nod5 size1.14 skin:bronze _lotus high.21',
  65556: 'stand r:chest l:give dhoti @thai ~topknot long low +sash skin:gilt _slab high.025 @@0,0,0,0,1,.79',

  // Benin, Kuyu and Kuba works. The saltcellar has a pierced support below its bowl.
  309900: 'saltcup skin:ivory',
  310745: 'idol oval tresses woman straight arms:breast head:0.215 girth:.84 scars skin:ivory dark:iron stands:block',
  316582: 'idol oval crown seated arms:bowl head:.29 skin:brass @@0,.06,0,0,1 || slab w:.237 h:.226 d:.198 skin:brass @@0,.05,-.026,0,1 || beast goat lie skin:brass @@-.32,.06,.19,-32,.34 || beast ram lie skin:brass @@.32,.06,.19,28,.34 || slab w:.98 h:.08 d:.84 moulded skin:brass',
  319799: 'threeheads skin:dark-wood cloth:#91553a dark:black-wood',
  318397: 'overskirt skin:straw cloth:#64381f dark:#342318',

  // Arms, early tools and furnishings.
  32256: 'sword curved skin:iron cloth:dark-wood',
  815449: 'biface skin:#746856',
  26832: 'staffwork mace skin:#9a5235 gilt:#c1a066',
  193344: 'floodglass skin:iron =1.702,3.613,.08',
  193346: 'roundel prophet skin:glass',
  189156: 'cradle skin:dark-wood',
  208978: 'bust r:stump l:stump coat @portrait ~waves look11 skin:marble _drum high.13',
  239210: 'contra r:up l:hip r=torch woman chiton @greek ~chignon ^band skin:plaster cloth:gilt gilt:gilt base:gilt _drum high.16',
  841280: 'grotto skin:!#7e6951',
  208206: 'hearth back skin:iron =1.029,1.219,.075',

  // Enamel, goldwork, porcelain and silver.
  207251: 'pendantwork charity skin:gilt =.078,.129,.034',
  207255: 'pendantwork cross skin:gilt =.073,.108,.022',
  207257: 'pendantwork centaur skin:gilt =.081,.089,.028',
  // The lid and the case are read as a whole. The first record's half-centimetre measurement is too thin to contain snuff.
  207075: 'snuffbox flowers skin:porcelain gilt:gilt cloth:#3c7392 =.095,.04,.095',
  207221: 'snuffbox portrait skin:porcelain gilt:gilt cloth:#8d4661 =.089,.04,.089',
  207213: 'casket feet skin:porcelain gilt:gilt cloth:!#3a6944',
  197462: 'silverpot skin:silver cloth:black-wood =.305,.295,.165',
  // Each shell is measured separately. Show the two side by side.
  200354: 'scallops skin:silver =.268,.048,.133',
  206677: 'shopsign skin:iron gilt:gilt',
  231547: 'casket bound skin:leather gilt:brass cloth:#804736',
  825985: 'casket handle skin:#813029 gilt:brass cloth:gilt',
  881761: 'fishchain skin:gilt',
  881757: 'pendantwork medal skin:gilt',

  // The American Wing.
  7492: 'staffwork shovel skin:brass =.165,.987,.066',
  8716: 'staffwork tongs skin:brass dark:iron =.103,.762,.042',
  210007: 'hearth grate skin:iron =.806,.543,.36',
  10913: 'bust thin r:stump l:stump suit @portrait ~waves look-18 age1 size1.09 nod5 skin:dark-bronze _drum high.272',
  10360: 'bust r:stump l:stump child woman dress @lady ~curls look18 nod7 skin:marble _none',
  932282: 'poet skin:dark-wood =.152,.203,.027',
  3017: 'staffwork pole skin:wood gilt:gilt',
  283: 'aviary skin:brass dark:dark-wood',
  770850: 'familypark skin:dark-wood',

  // Degas. The dancer stands on one leg, the bather leans and turns. The two horses lower their muzzles to different heights.
  196452: 'stepover stride woman lean32 turn-23 nod33 r:rest l:down @plain ~chignon skin:bronze @@0,0,0,0,1,.824',
  196464: 'stepover dance woman lean-12 turn21 nod-8 look-25 r:up l:hip @plain ~chignon skin:bronze',
  196499: 'beast horse graze look:6 skin:dark-bronze || slab w:.49 h:.04 d:2.11 skin:dark-bronze @@0,-.035,.16,0,1',
  196502: 'beast horse drink look:-7 skin:bronze @@0,0,0,0,1,.88 || trough skin:bronze @@0,0,.947,0,1 || slab w:.85 h:.07 d:2.01 skin:bronze @@0,-.06,.177,0,1',
};
