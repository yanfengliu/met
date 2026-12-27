/**
 * The lines of works whose names mislead the rules: jars with a head for a lid, pots in the shape of a beast or a fruit, a tablet that is no table, a window that is
 * no sofa. Read by hand from the records and from The Met's own pictures of those named in docs/research/interior-images.md #220.
 */
export const SHAPED_THINGS: Readonly<Record<number, string>> = {
  // Egypt.
  548645: 'canopic skin:limestone', 548644: 'canopic skin:limestone @egypt ~smooth', 548640: 'canopic skin:limestone', 547052: 'canopic skin:limestone @egypt ~smooth', 548638: 'canopic skin:limestone', 553732: 'canopic skin:alabaster =.22,.42,.22',
  544689: 'canopic plain lid:0.36 @amarna ~wig woman skin:alabaster hair:#c79f5e white:#efe8d8 dark:#1d2430 =.24,.52,.24', 544696: 'letter skin:#b59468 =.052,.077,.022', 550173: 'knob coil skin:straw =.11,.11,.006',
  547686: 'stand stout beast:hippo woman nude r:belly l:belly skin:!#488b76 _slab high.05',
  // Greece, Cyprus, Etruria, Rome.
  256548: 'kernos skin:#cfae84', 255453: 'head @greek ~rows on:none skin:!#7fb0a4 hair:!#5a8a80 @@0,0.05,0.05,0,0.001 || head @african ~curls on:none skin:!#7fb0a4 hair:!#3f5f58 @@0,0.05,-0.05,180,0.001 || vessel aryballos plain skin:!#7fb0a4 @@0,0.12,0,0,0.12',
  257817: 'birdpot eagle skin:#c89a68 dark:#3a2a20', 258449: 'birdpot ketos skin:#c48a58 dark:#33241c', 247511: 'jarhandle skin:green-bronze =.09,.267,.12', 252888: 'knob skin:!#231d1a', 255400: 'censerstand skin:green-bronze =.21,.533,.21',
  248464: 'jewel medal skin:green-bronze =.092,.092,.008', 241816: 'squat child nude r:knee l:knee nod20 shut @african ~curls _slab high.05 skin:terracotta hair:#4a2c20', 255411: 'head @greek ~curls beard:46 ^wreath on:none skin:green-bronze =.178,.254,.09',
  257875: 'fruit mouse skin:glass', 249475: 'fruit grapes skin:glass', 249494: 'fruit fish skin:glass =.085,.24,.06', 242348: 'architecture capital ionic skin:limestone',
  // India, China, Korea, Japan, Siam.
  38102: 'stand woman nude r:stump l:stump stout @facet ~none ^polos skin:terracotta _none', 39496: 'birdpot duck skin:#b9a58e dark:#6a5a4a', 37443: 'khmerpot man skin:!#2f2420 cloth:#8f7458', 37441: 'khmerpot skin:!#2c2320 cloth:#94806a', 37436: 'khmerpot hare skin:!#4a4238 cloth:#94806a', 37437: 'khmerpot cock skin:!#332a24 cloth:#94806a',
  37558: 'phoenix skin:!#dfe2de dark:!#234584 cloth:!#6b8bb8', 37499: 'beast elephant stand skin:!#c9b48e dark:!#5a3a22 cloth:!#6a4a2c || ride nude strong r:knee l:knee @thai ~topknot skin:!#c9b48e cloth:!#6a4a2c =.12,.133,.07',
  // The long table's dimensions are given end first. Its trestles stand at the ends. Two pairs of yoke chairs make a set.
  42734: 'mingtable skin:red-wood', 39614: 'mingtable flush skin:dark-wood', 42735: 'mingtable trestle skin:red-wood =3.15,.886,.552', 42747: 'kang skin:dark-wood',
  42742: 'wardrobe skin:red-wood', 42744: 'wardrobe skin:red-wood', 42745: 'daybed skin:red-wood', 42746: 'mingstool skin:dark-wood', 60714: 'mingstool skin:dark-wood',
  42743: 'yokechair skin:dark-wood', 54283: 'yokechair skin:dark-wood', 54284: 'yokechair skin:dark-wood', 54285: 'yokechair skin:dark-wood',
  44905: 'jomon skin:#996947', 53154: 'jomon flame skin:#906446',
  // Africa.
  918357: 'vessel bottle one bands skin:!#2b2522', 918348: 'vessel gourd one bands skin:!#2b2522',
  // Europe.
  189295: 'table legs4 baluster stretcher slate skin:dark-wood',
  5579: 'table legs4 leaves taper inlaid skin:red-wood',
  232203: 'table legs4 deep drawers:1 fluted leather skin:red-wood gilt:gilt',
  193343: 'pane saint =1.683,3.032,.06', 192712: 'throne woman drape r:lap l:chest nod20 look20 @greek ~chignon _rock high.015 skin:marble || stand child nude r:up l:rest nod-20 @greek ~curls *wings _none skin:marble @@0.32,0.065,0.23,-64,0.57 || rock w:0.89 h:0.16 d:0.73 skin:marble @@0,-0.08,0.1,0,1 || slab w:0.9 h:0.09 d:0.75 moulded skin:marble @@0,-0.15,0.1,0,1',
  205250: 'vessel tankard loops ground =.264,.2,.198', 201890: 'vessel tankard lid steep ground', 231782: 'vessel tankard lid steep ground', 200368: 'vessel jug grip beak lid low plain skin:silver cloth:black-wood', 824691: 'fruit pomegranate skin:!#c9643c gilt:gilt',
  207039: 'jewelclock skin:gilt =.162,.26,.083', 207042: 'jewelclock elephant skin:#807868 =.115,.186,.07', 232145: 'bookstand skin:black-wood gilt:gilt cloth:#7a3426', 201400: 'beast elephant stand skin:!#a89a80 dark:!#5a4a3a cloth:!#4f7a5a || vessel ginger lid relief skin:!#a89a80 @@0,0.93,0,0,0.5',
  201635: 'springcup skin:!#f0e4cc hair:!#6a4630 =.125,.081,.24', 207145: 'pendant woman r:out l:lap gown @lady ~chignon skin:!#f0dcc8 cloth:!#d88a9a cloak:!#6f9fc0 hair:!#7a4a2c _rock || beast dog sit skin:!#e8dcc8 dark:!#6a4a34 @@0.42,0,0.3,-50,0.8 || vessel urn lid steep ground skin:porcelain @@-0.42,0,-0.24,0,1.5',
  // America. The two Schastey chairs give seat front, crest rail and front-to-back separately in the museum's Dimensions column.
  20498: 'chair padded turned carved seat:.454 skin:#9a6238 cloth:#45658f =.489,.937,.584',
  20499: 'chair padded turned carved seat:.454 skin:#9a6238 cloth:#b3914b =.489,.937,.584',
  899795: 'garden skin:iron =2.073,2.254,.09', 13370: 'pickle skin:porcelain =.2,.143,.2', 20121: 'vessel ginger grip spout lid steep plain skin:silver cloth:ivory',
  // Musical instruments: a pair on their stands.
  506174: 'drum pair kettle skin:silver cloth:#a8322c =1.2,.419,.584',
  // Armour shown in pieces, and a horseman at his record's own size, which hangs him on the wall.
  24660: 'halfplate etched skin:steel =.42,1.054,.41', 24661: 'halfsuit skin:steel =.38,.92,.31', 35827: 'tourney skin:steel gilt:gilt =.714,.94,.39', 27799: 'mirrors skin:steel =.8,.273,.11', 24793: 'charaina skin:blued-steel gilt:gilt =.315,.394,.25',
  22011: 'jawshan skin:iron white:steel gilt:gilt =.72,.787,.26', 39433: 'warmask skin:iron gilt:gilt =.155,.224,.09', 35961: 'lappets skin:silver gilt:gilt =.21,.552,.254', 35942: 'horseman skin:#4a3226 =1.36,1.397,.36',
  // Marble arms, and French frames with nothing in them.
  199013: 'escutcheon skin:marble =.737,1.245,.149', 461351: 'emptyframe ogee rail:0.146 skin:gilt =1.213,.975,.26', 460701: 'emptyframe swept rail:0.17 skin:gilt =1.18,1.4,.28', 461066: 'emptyframe ovolo oak rail:0.13 skin:wood =1.025,.865,.24', 461358: 'emptyframe ovolo rail:0.108 skin:gilt =.812,.72,.22',
};
