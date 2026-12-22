/**
 * The two red figures on Met 56.171.38. Hand-drawn paths in the coordinates of the
 * details in docs/research/berlin-painter.md. White reserves the clay, black lays slip.
 * The thinner, translucent lines on the clothes and skin stand for dilute glaze.
 */
import { CanvasTexture } from 'three';

const clay = '#fff';
const glaze = '#030303';
const wash = '#8e8e8e';

function brush(c: CanvasRenderingContext2D) {
  function line(path: string, width = 1.25, pigment = glaze): void {
    c.lineWidth = width;
    c.strokeStyle = pigment;
    c.stroke(new Path2D(path));
  }
  function fill(path: string, pigment = clay, border = 1.1): void {
    c.fillStyle = pigment;
    c.fill(new Path2D(path));
    if (border > 0) line(path, border);
  }
  function dot(x: number, y: number, r: number, pigment = glaze): void {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = pigment;
    c.fill();
  }
  c.lineJoin = c.lineCap = 'round';
  return { line, fill, dot };
}

/** The instrument, its tuning pegs and the flowered cloth suspended below the bridge. */
function kithara(c: CanvasRenderingContext2D): void {
  const { line, fill, dot } = brush(c);
  line('M307 250 C296 267 311 274 302 303 Q301 347 321 313 Q340 275 327 252', 1.35, '#795e50');
  fill('M250 249 Q251 311 280 341 Q295 354 280 422 Q301 437 325 436 C344 340 292 371 291 312 Q290 267 295 249 Z');
  line('M276 334 Q287 339 308 358 M281 419 Q303 434 325 433 M280 423 Q305 439 325 436');
  for (const [x, y] of [[259, 263], [279, 270], [268, 292], [286, 303], [270, 318], [291, 348], [306, 367], [295, 385], [314, 404], [302, 426]] as const) {
    for (let i = 0; i < 6; i++) dot(x + 1.95 * Math.cos(i * Math.PI / 3), y + 1.95 * Math.sin(i * Math.PI / 3), 0.65);
    dot(x, y, 0.68);
  }
  for (const [x, y] of [[269, 267], [280, 287], [287, 322], [314, 380], [301, 403], [308, 417]] as const) {
    c.save();
    c.translate(x, y);
    line('M-1.7 0 H1.7 M0 -1.9 V1.9', 0.87);
    c.restore();
  }
  for (let i = 0; i < 20; i++) {
    c.save();
    c.translate(279 + i * 2.36, 422 + 14 * (1 - (1 - i / 19) ** 2));
    line('M0 0 L-5 14', 1.1, '#c8c8c8');
    c.restore();
  }

  // Arms flare above the tortoise-shell soundbox. Their carved terminals curl into spirals.
  fill('M236 139 L236 103 L251 102 L252 144 L240 145 L240 136 Z M295 135 L289 99 L302 99 L311 143 L299 137 Z');
  fill('M230 251 L229 185 Q214 162 241 136 Q222 184 274 182 L314 181 Q333 175 315 144 Q339 156 334 182 L331 254 L249 254 Z');
  fill('M240 139 Q258 132 255 146 Q244 145 241 155 Q234 166 252 161 L258 159 L257 167 Q249 163 235 165 Q226 160 240 139 Z');
  fill('M301 138 Q317 139 326 157 C332 173 315 163 305 167 L304 159 Q324 166 315 154 L308 149 L300 149 Z');
  for (const x of [247, 307]) {
    c.save();
    c.translate(x, 144);
    line('M0 0 C5 -2 2 -5 -2 -4 C-9 -1 -3 5 2 4 Q9 0 3 -6 M-5 6 H6 M-5 13 H6', 1);
    dot(0, 10, 3.6);
    dot(0, 10, 2.5, clay);
    dot(0, 10, 1.25);
    c.restore();
  }
  line('M224 133 L323 132 M224 126 L224 141 M319 124 L324 144', 2.5, '#afafaf');
  for (let i = 0; i < 7; i++) {
    c.save();
    c.translate(257 + i * 5, 133);
    line('M0 -2.7 L1.6 3.5', 3.9, glaze);
    line('M0 -2.7 L1.6 3.5', 2.2, '#dedede');
    c.restore();
  }
  line('M231 182 Q245 185 259 199 L255 188 L256 182 M317 182 L313 198 Q328 191 334 193 M228 185 L336 184 M251 250 L281 249 M301 250 L331 249');
  fill('M274 226 L310 224 L311 232 L275 236 Z', glaze);
  line('M282 253 V237 H298 V253 M283 239 H298 M283 242 H298 M287 250 H294', 2);
  // Plucking hand behind the strings.
  fill('M267 182 L259 173 Q262 170 267 174 L273 164 Q276 160 277 163 L274 173 L281 162 Q285 161 284 164 L280 173 L289 164 Q293 164 289 169 L283 176 L294 169 Q300 170 292 175 L284 182 Z');
  for (let i = 0; i < 7; i++) {
    c.save();
    c.translate(274.5 + i * 3.23, 180);
    line('M0 -8 L9 57', 1.26);
    c.restore();
  }
  // Hanging cord, looping back at the end.
  line('M334 186 L351 308 Q355 317 359 308 L337 185', 1.86, '#cfcfcf');
  line('M335 184 L355 311 M336 182 L358 310', 1.07, '#dadada');
}

/** DP-16774-002 with the face, sleeve and strings compared to DT374582. */
function singer(c: CanvasRenderingContext2D): void {
  const { line, fill, dot } = brush(c);
  kithara(c);
  // Sandals and toes beneath the pleated hem.
  fill('M148 491 L165 502 L161 513 Q166 522 186 530 Q193 536 184 536 Q169 534 160 529 L144 527 Q139 525 143 516 Z');
  line('M151 506 L150 516 L156 519 M178 531 Q180 531 179 535 M182 531 L182 535', 0.9);
  fill('M226 501 L241 500 L242 515 Q249 526 272 530 Q280 534 271 535 Q254 535 244 533 L225 534 Q220 533 223 524 Z');
  line('M232 514 L238 524 L228 526 L229 521 M262 529 Q265 531 264 534 M267 530 Q270 532 268 535', 1);
  // Neck, upturned chin and open lips.
  fill('M189 186 L192 163 L175 143 L201 134 L209 130 L211 135 L210 137 L215 136 L214 141 Q217 144 220 142 Q224 145 221 151 L218 155 L224 177 L236 195 L208 205 Z');
  line('M194 159 Q211 166 223 182 M212 157 Q218 158 219 154 M191 148 Q193 141 202 140 M196 148 Q199 143 202 143 Q200 149 196 148 Z', 1);
  dot(200, 145, 1.2);
  // Short curls and the fillet.
  fill('M160 161 Q155 143 173 136 L180 134 L188 139 L185 149 L192 157 L189 174 Q168 173 160 161 Z', '#1c1c1c', 1.1);
  line('M167 133 L175 137 Q181 150 176 171 M164 139 L174 138 M161 153 Q162 140 173 136 M172 168 Q177 154 169 141', 1.63, '#afafaf');
  for (let i = 0; i < 22; i++) {
    dot(164 + i % 7 * 3.3, 151 + Math.floor(i / 7) * 5 + Math.sin(i * 9) * 3, 0.8, '#888');
  }
  line('M184 154 C192 146 198 156 189 159 L185 158', 1.4, clay);
  line('M186 155 Q191 152 191 155 L187 157', 1.3);

  // Chiton, its raised hem at left and the long shallow folds that follow the step.
  fill('M177 202 Q175 251 182 277 Q152 302 177 333 L184 351 Q180 435 119 472 Q108 475 113 488 C126 505 182 518 223 513 L241 510 Q250 458 266 414 L248 327 L245 230 L219 192 Z');
  line('M181 268 Q193 277 216 276 M180 271 Q195 281 214 279 M181 265 Q195 274 217 273 M162 509 Q168 483 213 427 C232 417 231 364 233 334');
  line(
    'M185 278 Q177 321 194 345 C197 388 166 447 137 469 M200 277 Q215 310 202 333 Q198 396 175 432 M215 317 Q213 389 197 425 M247 335 Q260 376 246 417 ' +
    'M254 394 Q255 460 223 481 M242 353 Q245 423 230 421 M214 424 Q211 449 223 451', 0.89, wash,
  );
  for (let i = 0; i < 16; i++) {
    c.save();
    c.translate(115 + i * 7.92, 486 + 20 * (1 - (1 - i / 12) ** 2));
    line('M0 0 Q3 4 7 1', 1.28);
    c.restore();
  }
  // Himation over the shoulders, with a double border that reverses at each fold.
  fill(
    'M204 178 C180 169 168 190 165 215 L156 249 Q169 246 157 257 Q150 262 155 273 Q143 286 155 299 Q144 317 161 318 Q155 332 170 339 L177 347 Q156 317 178 275 ' +
    'L178 239 L214 223 L205 290 Q204 303 221 303 Q201 312 224 323 Q218 338 235 338 L252 336 Q242 292 251 245 Q248 205 220 188 Z',
  );
  line(
    'M157 247 L171 246 Q170 257 155 260 M154 274 L167 282 Q150 287 154 290 L167 298 L154 302 M151 309 Q159 316 168 314 M160 321 L168 320 M179 230 L161 316 ' +
    'M205 291 L221 291 L222 260 M206 295 L225 294 Q226 248 230 246 M220 303 L226 302 L225 309 L213 313 M224 322 Q239 321 236 315 L245 322 L226 330 ' +
    'M238 247 C233 275 238 310 241 315 M224 335 L251 332',
  );
  line('M173 338 Q171 356 167 362 M182 347 L178 371', 2, '#aaa');
  // Bent right arm and fingers holding the plectrum.
  fill('M235 223 L308 209 Q318 208 332 216 L335 224 L334 229 L330 226 Q326 232 325 224 L319 222 L315 217 L246 241 L238 242 Z');
  line('M336 226 L328 221 L324 224 M327 218 L332 222 M310 214 Q315 221 322 220 L329 218 M324 224 Q311 237 319 246', 1.12);
  fill('M178 235 Q181 177 207 186 Q230 186 245 219 L239 233 Q228 251 213 256 L197 223 L189 216', clay, 0);
  line(
    'M178 247 Q179 181 206 185 Q231 187 246 219 M199 224 Q195 226 201 229 Q196 232 203 234 Q199 238 205 239 Q201 244 208 244 Q205 249 211 249 Q210 255 216 254 ' +
    'Q220 258 224 251 Q230 251 231 246 Q236 246 236 241 Q243 241 242 234 L248 226 L245 219 M179 238 L183 265',
  );
  line('M183 236 Q188 215 203 194 L192 237 M200 221 Q213 188 220 194 L209 219 L230 204 M208 232 L234 208 M212 240 L240 214 M216 249 L240 223', 0.94, wash);
  line('M217 176 Q241 185 246 215 M219 173 Q237 181 245 201', 1.1);
}

/** DP-16774-003. The judge reaches left. A wreath sits above his ear and a double line borders his mantle. */
function judge(c: CanvasRenderingContext2D): void {
  const { line, fill, dot } = brush(c);
  fill('M1308 2161 Q1313 2219 1294 2231 L1247 2263 L1214 2269 Q1191 2289 1235 2280 L1297 2277 L1350 2285 Q1347 2213 1376 2172 Z', clay, 4);
  fill('M1438 2186 Q1442 2222 1416 2240 L1376 2266 Q1318 2266 1325 2288 Q1358 2296 1434 2282 L1467 2285 Q1477 2285 1481 2266 L1491 2183 Z', clay, 4);
  line(
    'M1323 2284 Q1323 2276 1361 2267 M1336 2287 Q1344 2276 1376 2271 M1347 2289 Q1356 2277 1381 2275 M1362 2285 Q1368 2278 1385 2278 ' +
    'M1449 2259 L1467 2256 L1463 2210 M1446 2254 L1457 2226 M1311 2253 H1335 L1330 2224 M1311 2247 L1326 2226', 3,
  );
  // Profile, bare chest and outstretched hand.
  fill(
    'M1362 1170 Q1369 1190 1366 1214 L1382 1217 L1385 1228 L1398 1230 L1381 1258 C1337 1288 1314 1333 1248 1363 C1202 1370 1111 1416 1053 1397 L1006 1375 ' +
    'L1001 1380 L1023 1396 L984 1385 L983 1392 L1008 1405 L996 1420 L1030 1426 C1108 1451 1252 1420 1353 1343 Q1377 1398 1365 1491 L1547 1501 L1590 1262 ' +
    'L1526 1242 L1494 1174 L1443 1146 Z', clay, 3,
  );
  line(
    'M1005 1393 Q1037 1399 1035 1405 Q1035 1422 1022 1422 M1026 1404 L1006 1400 L998 1406 L1020 1406 Q1038 1410 1021 1413 L1006 1415 L999 1410 ' +
    'M1022 1414 L1008 1419 L997 1417 M1354 1344 Q1369 1377 1403 1369 L1458 1360 M1439 1250 C1420 1343 1419 1374 1505 1363 L1560 1342 ' +
    'M1441 1272 Q1489 1260 1528 1244 M1379 1196 Q1388 1183 1401 1188 Q1394 1196 1379 1196 Z M1373 1186 Q1386 1176 1404 1180 M1381 1216 Q1400 1206 1400 1226', 3.4,
  );
  dot(1386, 1192, 4.2);
  dot(1533, 1342, 3.8);
  line('M1236 1411 Q1253 1402 1243 1366 Q1281 1369 1325 1315 M1277 1391 Q1275 1361 1346 1331 M1373 1417 Q1400 1362 1428 1406 Q1461 1364 1492 1401 M1372 1450 Q1398 1467 1419 1444 M1455 1192 L1496 1244', 2.7, wash);
  // Black hair and beard are outlined in reserved clay.
  fill('M1344 1175 Q1328 1169 1355 1155 Q1396 1084 1471 1110 Q1528 1125 1503 1189 L1463 1184 L1450 1175 L1440 1174 L1446 1212 Q1444 1252 1355 1283 L1397 1224 L1431 1192 L1426 1173 Z', glaze, 0);
  line('M1343 1176 Q1329 1165 1355 1155 Q1396 1083 1474 1110 Q1516 1126 1505 1163 M1447 1188 C1436 1162 1466 1164 1462 1175 L1454 1185 M1397 1226 L1356 1281', 3, '#bfbfbf');
  line('M1336 1148 Q1415 1157 1509 1162', 6, '#505050');
  for (let i = 0; i < 14; i++) {
    c.save();
    c.translate(1342 + i * 12, 1150 + i);
    fill('M0 0 Q-10 -2 -12 -14 Q-3 -12 0 0 L-7 9 Q-16 9 0 0', '#707070', 0);
    c.restore();
    dot(1358 + i * 6, 1281 - 2.1 * i - i * i * .1, 2.8);
  }

  // Drapery passes over one shoulder and beneath the hand that holds the wand.
  fill(
    'M1365 1439 L1333 1452 L1346 1478 L1327 1493 L1346 1513 L1328 1534 L1347 1567 Q1292 1704 1289 1880 Q1307 2060 1293 2186 Q1402 2200 1482 2191 ' +
    'Q1523 2199 1562 2170 Q1606 2175 1619 2136 L1641 1717 L1653 1775 L1685 1680 L1685 1518 Q1742 1474 1743 1453 L1629 1262 Q1612 1261 1596 1223 ' +
    'Q1583 1207 1538 1244 Q1580 1241 1584 1253 Q1552 1397 1502 1456 Q1368 1523 1365 1439 Z', clay, 4,
  );
  line(
    'M1584 1251 L1582 1219 M1630 1264 Q1601 1284 1574 1374 L1530 1450 M1664 1305 C1586 1357 1625 1368 1540 1444 M1703 1360 Q1640 1350 1555 1440 ' +
    'M1335 1452 Q1378 1497 1425 1489 M1327 1492 Q1405 1520 1456 1503 M1328 1532 Q1416 1526 1468 1523 M1340 1593 C1379 1574 1468 1578 1496 1530 ' +
    'M1375 1584 Q1368 1777 1394 1881 Q1387 1922 1404 1946 L1437 2192 M1368 1674 Q1400 1717 1492 1690 Q1539 1672 1550 1571 ' +
    'M1363 1854 C1435 1919 1570 1774 1583 1638 M1347 2059 C1448 2091 1589 1810 1597 1649 M1315 1699 Q1318 1766 1359 1775 M1290 1880 Q1328 1984 1364 1979 ' +
    'M1632 1691 L1599 2100 Q1595 2177 1529 2141 L1542 2160 M1615 1645 L1565 2078 Q1561 2110 1599 2114 M1604 1645 Q1605 1825 1529 2111 Q1512 2163 1563 2171 ' +
    'M1592 1647 C1599 1858 1514 2022 1468 2161 Q1468 2181 1510 2182 Q1551 2186 1556 2135 M1295 2176 Q1397 2184 1471 2183 M1471 2154 Q1528 2190 1537 2158 ' +
    'M1536 2112 Q1586 2144 1586 2110 M1565 2078 L1596 2100 M1595 2115 L1619 2130 M1640 1720 L1633 1685 L1681 1684', 3.7,
  );
  line('M1574 1447 Q1645 1408 1724 1422 M1574 1451 Q1673 1434 1715 1492 M1580 1450 Q1635 1464 1680 1535', 3.3, wash);
  // Forked wand and fingers.
  line('M1738 2135 Q1420 1472 1341 1275 Q1314 1204 1287 1172 L1242 1007 M1287 1172 Q1171 1100 1174 1020', 19);
  line('M1738 2135 Q1420 1472 1341 1275 Q1314 1204 1287 1172', 11, clay);
  line('M1291 1177 Q1260 1042 1242 1007 M1291 1177 Q1171 1100 1174 1020', 6, '#ccc');
  fill('M1457 1482 Q1614 1367 1647 1622 Q1625 1651 1586 1647 L1555 1624 L1550 1584 L1539 1552 L1570 1526 Q1505 1484 1457 1482 Z', clay, 4);
  line('M1463 1486 Q1575 1405 1603 1533 L1606 1582 L1558 1619 M1571 1525 L1548 1548 Q1540 1578 1606 1575 M1552 1583 L1603 1587 M1565 1614 Q1590 1657 1644 1614', 3.7);
  fill('M1575 1514 L1541 1484 L1506 1488 Q1453 1451 1413 1462 Q1407 1468 1417 1473 Q1397 1480 1422 1489 Q1408 1497 1429 1500 Q1421 1512 1442 1515 Q1475 1532 1532 1533 L1537 1545 Z', clay, 4);
  line('M1415 1472 L1435 1474 M1421 1488 L1434 1489 M1428 1499 L1444 1501 M1524 1487 Q1534 1510 1535 1535', 3.5);
}

/** Two masks, each 768 × 1,152, with room outside the outlines for mipmap filtering. */
export function figureMasks(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1152;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Cannot draw the Berlin Painter figures.');
  c.fillRect(0, 0, canvas.width, canvas.height);
  // The two drawings have different scales. Register each to its vessel's axis and mid-height.
  const place = (slot: number, x: number, y: number, diameter: number, height: number): void => {
    c.setTransform(1, 0, 0, 1, (slot + 0.5) * 768, 0.365 * 1152 / 0.6);
    c.scale(768 / (0.58 * diameter), 1152 / (0.6 * height));
    c.translate(-x, -y);
  };
  place(0, 234, 357, 592, 880);
  singer(c);
  place(1, 1426, 1810, 1712, 2500);
  judge(c);
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture;
}
