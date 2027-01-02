'use strict';
// =====================================================================================
//  LOS CAMINOS, LAS PISTAS Y LOS PARQUES de dentro de los barrios: los paseos peatonales entre fincas, las sendas de los pinares, las piscinas que
//  faltaban, las pistas de tenis, de básquet y de futbito de las urbanizaciones, con su red y su valla, los bancos y los columpios.
//  Medido sobre el mapa (© OpenStreetMap) y la foto aérea. Va antes de tierra.js: marca el suelo en la cuadrícula de calles.js y aparta los árboles.
// =====================================================================================
const CAMINOS = (() => {
  const C = [   // ancho, color y por dónde va: x, z, x, z…
    [3, 0xd3c8b3, -898.7, 192.2, -890, 194.3],
    [3, 0xd3c6b0, -887.1, 195, -855, 202.7],
    [3, 0xd0c3ae, -852, 203.4, -836, 207.2, -830, 207.6],
    [3, 0xd1c6af, -816.6, 206.6, -803.2, 204.9],
    [3, 0xd3c8b3, -800.2, 204.5, -760.1, 199.3],
    [3, 0xd3c8b2, -748.2, 197.8, -703.5, 192.6],
    [3, 0xd4cab6, -682.6, 190.2, -670.7, 188.8],
    [3, 0xd4c8b2, -652.8, 186.7, -572.3, 177.5],
    [3, 0xcfc4ad, -569.4, 177.1, -554.4, 175.6],
    [3, 0xd4c7b1, -551.5, 175.3, -536.5, 173.7],
    [3, 0xa6a288, -2034.2, 493.5, -2005.3, 199.5],
    [3, 0xc4b9a5, -1300.9, 414.4, -1251.7, 409],
    [3, 0xa6a18b, -1215.9, 405.1, -1144.3, 397.3],
    [3, 0xa39c8b, -1123.4, 395.5, -999.6, 382.3],
    [1.9, 0x938b7d, -2147.9, 205.2, -2053.4, 203.7, -2037, 202.2, -2004.2, 198.4, -1988.2, 194.1, -1975.3, 183.9, -1965.8, 172.3, -1946.4, 155.8,
      -1945.1, 155.1, -1930.7, 150.9, -1911.3, 153.1, -1868.4, 160.4, -1860.4, 164.4],
    [10, 0xd0c1aa, 678.2, 274.9, 651.9, 396.6],
    [9.8, 0xcdbea6, 638.6, 458.2, 623.5, 528.6, 609.7, 588.5],
    [1.9, 0xc3b7a1, -2165.9, 260.6, -2168, 262.6, -2183.8, 299.9, -2210.9, 366.6, -2222.9, 390.8, -2230.1, 400.3, -2262, 422.8, -2272.9, 427.6,
      -2285.7, 442.4, -2291.1, 451.3],
    [3, 0xa69c8a, -985.9, 272.6, -1012.7, 275.9],
    [3, 0xa19988, -1026.1, 277.5, -1042.5, 279.5],
    [3, 0xcec3ae, -1060.4, 281.7, -1090.1, 285.4],
    [3, 0xa59c8b, -1103.5, 287, -1121.4, 289.2],
    [3, 0xcfc4af, -1134.8, 290.9, -1185.4, 297],
    [1.9, 0xd2c5ae, 1035.3, 383.6, 1052.2, 305.9],
    [1.9, 0xbea07a, 1061.3, 261.9, 1080.1, 164.7],
    [1.9, 0xd4c4aa, -1022.5, 335, -1020.1, 358.8, -1105.1, 368.2, -1106.6, 368.3, -1107.9, 367.8, -1110, 365.6, -1122.5, 348.7, -1123.2, 347.4,
      -1123.8, 344.5],
    [1.9, 0xd2c6ae, -1041.8, 533.6, -1040.5, 532.7, -1036.1, 532.4, -1017.1, 536.7, -1014.2, 537.6, -1011.6, 539, -1009.9, 541.5, -1009.6, 544.4,
      -1010, 547.4, -1012.5, 554.4, -1016.3, 560.9, -1018.5, 562.9, -1020.1, 565.4, -1027.5, 589.8, -1028.4, 591, -1031.1, 592.1, -1048.9, 589.7,
      -1050, 588.7, -1050.6, 587.3, -1050.2, 584.4, -1047.2, 577.6, -1045.9, 573.3, -1044.1, 558.4, -1042.8, 540.4, -1042, 534.5],
    [1.9, 0xcdc1a9, -1221.7, 223.2, -1237.7, 231.6, -1242.2, 235.5, -1243.1, 236.6, -1246.8, 249.6, -1249.8, 258.1, -1250.7, 259.2, -1262.9, 268,
      -1263.8, 269.1, -1267.3, 275.7, -1268.5, 287.7, -1266.3, 299.5, -1262.6, 309.3, -1261.3, 312, -1260.1, 312.6, -1234.6, 311.6],
    [3.3, 0xd3c6b1, 543.8, 393.8, 485.5, 374.4, 491.6, 355.9],
    [9.7, 0xd1c5b0, 548.4, 379.7, 543.8, 393.8],
    [3.4, 0xcdc2ad, -1187.8, 461.6, -1191.9, 419.8, -1192.2, 418.3, -1193.6, 415.6, -1196.2, 414.4, -1218.6, 416.6, -1220, 417, -1221.2, 417.9,
      -1221.6, 420.8, -1217.9, 459.7],
    [1.9, 0xd1c2aa, -1159.3, 589.9, -1155.2, 583.7, -1143.1, 570.3, -1135.3, 563.3, -1132.7, 561.9, -1131.2, 561.6, -1129.7, 561.6, -1128.4, 562.3,
      -1126.7, 566.3, -1126.7, 572.3, -1128, 584.3],
    [1.9, 0xa69884, -1132.4, 619.9, -1148.3, 633.6],
    [3, 0xd5cbb5, -566.4, 106.9, -588.7, 109.4],
    [3, 0xcdc3af, -591.7, 109.8, -648.3, 116.2],
    [3, 0xd4cab3, -545.9, 87, -650.2, 98.9],
    [1.9, 0x91897a, -2267.5, 195.2, -2219.5, 192.9, -2188.8, 199.7, -2168.1, 203.3],
    [3.2, 0xc3b6a2, 1178, 633.5, 1219.9, 547.1],
    [1.9, 0xa39c8b, -995.7, 505.3, -998.6, 504.6, -1015.2, 497.5, -1027.2, 491.4, -1042.5, 482, -1049.9, 476.9, -1062.8, 466.5, -1069.5, 460.6,
      -1086.8, 443.9],
    [1.9, 0xd0c4ad, 873.8, 317.3, 880.1, 300.5],
    [1.9, 0xbea07a, 896.7, 253.9, 897.2, 249.4, 897.1, 202.9],
    [1.9, 0xccc0ab, -1010.2, 540.7, -1007.2, 540.4, -1004.2, 540.9, -998.5, 542.6, -984.5, 548, -982, 549.7, -981.1, 550.8, -980.8, 552.2, -980.9,
      555.2, -996, 592.8, -997, 593.9, -999.7, 595, -1001.2, 594.8, -1027.1, 588.8],
    [3, 0xbcb29c, -446.5, 75.6, -527, 84.8],
    [3, 0xd5cab4, -457.5, 94.9, -470.9, 96.4],
    [3, 0xd7cbb5, -482.9, 97.7, -508.2, 100.4],
    [3, 0xa79f8e, -511.2, 100.8, -524.6, 102.2],
    [3, 0xc4b7a4, -1018.8, 500.1, -1049, 491.4, -1049.9, 492.1, -1050.5, 493.5],
    [3, 0xc5baa1, -1091.6, 448.2, -1089.3, 446.3, -1077.6, 457.9, -1067.5, 466.9, -1055.9, 476.4, -1033.7, 491.7, -1017, 500.7, -1018.5, 500.2],
    [1.9, 0xcdbea8, 905.5, 314.1, 901.6, 328.6],
    [1.9, 0xd0c5af, 885.6, 373.8, 882.4, 382.2],
    [1.9, 0xd2c0a8, 876.3, 399.1, 865.9, 429.9],
    [3, 0xaba18e, -982, 380.5, -905.8, 373.3],
    [1.9, 0xccbfa7, -1615, 448.6, -1616.1, 453, -1618.5, 458.5, -1622, 465.1, -1623.1, 466, -1628.3, 469, -1634.1, 470.5, -1641.6, 469.9, -1642.9,
      469.3, -1647.7, 465.7, -1652.1, 461.7, -1657.7, 459.5, -1661.1, 456.6, -1661.9, 455.4, -1664.2, 449.9, -1663.4, 442.5, -1660.6, 435.9],
    [1.9, 0xd0c3ab, -1634.3, 418.3, -1635.4, 422.7, -1637.4, 428.3, -1638.1, 429.6, -1640.1, 431.8, -1645.5, 434.5, -1655.7, 437, -1658.6, 436.8,
      -1660, 436.2, -1662.1, 434.2, -1669.1, 420.9, -1678.4, 409.1, -1680.5, 405.2, -1682, 400.9],
    [1.9, 0xa79f88, -1642.3, 469.8, -1647.6, 472.6, -1656.2, 475.2, -1662.1, 476, -1667.9, 474.7, -1695.6, 467.8, -1702, 464, -1708.1, 459.6,
      -1714.5, 453.2],
    [1.9, 0xcbc0ab, -1059.9, 518.6, -1061.7, 520.9, -1065.6, 523, -1070.2, 526.9, -1072, 529.3, -1073.2, 532, -1079.3, 585.4],
    [1.9, 0xaba78b, -1708.1, 459.6, -1709.7, 450.7, -1709.3, 431.3, -1707.1, 424.1, -1705, 420.1, -1704.3, 418.8, -1701.3, 415.4, -1694.2, 413,
      -1688.4, 411.7, -1682.9, 409.3, -1679.5, 407.1],
    [3, 0xc9beaa, -1739.5, 221.4, -1749.2, 186.8, -1750.5, 161.3],
    [1.9, 0xcdbea8, -1587.7, 412.2, -1599.6, 413.2, -1603.9, 414.4, -1618.8, 421.6, -1621.7, 421.9, -1627.6, 420.8, -1634.6, 418.1, -1639.9, 415.2,
      -1642.7, 411.7, -1645.4, 406.4, -1646.9, 396],
    [3.1, 0xb3a490, 589.7, 524.5, 623.6, 530.8, 648.5, 536.5],
    [1.9, 0xcfc2ab, -1639.4, 431.3, -1636.3, 436.4, -1631.8, 442.4, -1620.3, 445.8, -1610.9, 450.6, -1606.5, 450.6, -1596.3, 448, -1593.7, 446.5,
      -1590.7, 443.2, -1589.3, 442.5, -1584.9, 442],
    [2.4, 0x999080, 1618.9, 356, 1619.2, 357.4, 1620.7, 359.9, 1623.4, 361.3, 1629.2, 360.1, 1634.1, 356.7, 1634.9, 355.5, 1637.4, 350.1, 1642.4,
      334.3, 1654.8, 300.5],
    [2.4, 0x887357, 1674, 248.5, 1677.6, 238.6],
    [1.9, 0xcebfa6, -1042.1, 468.4, -1037.1, 457.5],
    [1.9, 0xd4c5ac, -1036.3, 454.7, -1036.4, 453.2, -1037.9, 450.6, -1055.7, 436.9],
    [1.9, 0xccc0a9, -1573.2, 487.5, -1573.7, 493.5, -1575.6, 499.1, -1578.1, 500.8, -1582.6, 501.2, -1591.4, 499.5, -1598.4, 497, -1600.6, 495,
      -1604.7, 488.8, -1608.7, 486.7, -1619.9, 483.5],
    [1.9, 0xa49d88, -1681.8, 522, -1682.8, 517.6, -1689.2, 504.1, -1693.2, 492.8, -1694.5, 485.4, -1694.7, 476.4, -1693.6, 469],
    [1.9, 0xd3c5ac, -988.4, 475.2, -998.5, 472.3, -1004.4, 472.2, -1005.8, 471.7, -1032.8, 455.5],
    [1.9, 0xb1a590, -1049.1, 589.6, -1078.8, 585.5, -1089.3, 584.5, -1092.3, 584.8, -1093.5, 585.6, -1094.5, 586.7, -1095, 588, -1095.1, 589.5],
    [4.6, 0xc7bca6, 444.2, 387.8, 427.7, 432.9],
    [3.4, 0xccc1ac, -1207.6, 415.5, -1202.9, 455.7],
    [1.9, 0xb2ac8f, -1667.6, 423.9, -1674.8, 425.9, -1681.8, 428.5, -1691.2, 433.2, -1698.1, 436.1, -1703.9, 437.6, -1709.5, 437.5],
    [1.9, 0xcfc3ad, -1156.2, 591.8, -1157.3, 590.8, -1160.1, 589.9, -1163, 590.4, -1164.3, 591.3, -1165.2, 592.4, -1166.2, 595.2, -1166.2, 596.7,
      -1164.8, 599.3, -1162.4, 601, -1161, 601.3, -1158.1, 600.8, -1156.8, 600, -1155.8, 598.9, -1154.8, 596.1, -1155.3, 593.2, -1156.1, 592],
    [10, 0xc8bca5, 433.3, 633.4, 443.9, 602.1],
    [1.9, 0xd1c2aa, -1160.4, 601.4, -1160.2, 605.9, -1161.1, 610.3, -1163.2, 614.3, -1167, 618.9, -1172.4, 624.1, -1176.4, 628.6, -1179.7, 633.6],
    [1.9, 0xc9bda6, -1063.3, 415.4, -1079.7, 416.8, -1083.1, 413.9, -1088.3, 406.6, -1089.8, 402.4],
    [10, 0xd3c5ae, 1528.7, 307.9, 1564.5, 305.9],
    [3, 0xb7ac96, -595.2, 184.4, -592.2, 212.7],
    [3.4, 0xcec2ae, -1218.3, 455.1, -1188.4, 457.3],
    [1.9, 0xa0998a, -1049, 581.6, -1078.3, 577.6],
    [1.9, 0xd1c4af, -952.3, 552.5, -953.3, 551.4, -966.2, 543.7],
    [1.9, 0xcec4af, -972.6, 539.8, -984.2, 532.9, -1005, 524.2, -1033.9, 516.1, -1053.1, 513.1, -1059.1, 513, -1066.6, 513.7],
    [1.9, 0xcec4ae, -1084.1, 517.8, -1096.4, 523.3, -1100.3, 525.4],
    [1.9, 0xbea07a, -864.6, 46.6, -861.5, 38.1, -860.5, 37, -854.1, 30.8, -844.1, 24.1],
    [1.9, 0xd9c9b0, -1058.8, 338.9, -1056.2, 362.6],
    [1.9, 0xc0b199, 1564.5, 305.9, 1588.5, 304.9],
    [1.9, 0xd2c5ae, -1060.6, 515.4, -1060, 518.3, -1059.3, 519.6, -1055.4, 524.2, -1050.8, 528, -1041.9, 533.5],
    [1.9, 0xaaa28d, -1598.8, 391.9, -1597.8, 402.4, -1599.2, 412.8],
    [1.9, 0xd4c6ad, -1019.2, 563.6, -1023.2, 561.5, -1033.4, 559.1, -1043.3, 555.8],
    [1.9, 0xd2c7b3, 1589.4, 304.8, 1608.8, 306.1],
    [1.9, 0xbea07a, 1529.9, 347.6, 1529.9, 328.1],
    [1.9, 0xc6bba6, 1051.7, 392.1, 1082.6, 403.7],
    [1.9, 0xc3b8a1, 1100.4, 411.5, 1136.4, 438.6],
    [3.4, 0xcec3ad, -1140.5, 421, -1138.7, 426.7, -1135.5, 431.7, -1132.5, 435.1, -1129.9, 436.5],
    [1.9, 0xc3b69e, 1464.8, 333.9, 1465.2, 347.4],
  ];
  const PIS = [   // el contorno de las piscinas
    [[-477.9, 177.3], [-476.5, 192.5], [-482.3, 193.1], [-483.8, 177.9]],
    [[-536.5, 229.8], [-536.1, 233.5], [-545.9, 234.6], [-546.4, 230.9]],
    [[-946.1, 332.3], [-944.6, 345.6], [-950, 346.3], [-951.7, 333]],
    [[-965.1, 478.8], [-964, 495], [-968.9, 495.6], [-970.9, 479.4]],
    [[-1366.5, 295.8], [-1367.5, 285.3], [-1370.6, 285.9], [-1377, 293.9], [-1376.5, 296.7]],
    [[-1301.9, 616.3], [-1301.2, 615.7], [-1300.9, 611.7], [-1301.2, 610.6], [-1301.8, 610], [-1304.1, 609.8], [-1304.8, 610.4], [-1305.3, 611.3],
      [-1305.4, 615.1], [-1305, 616.1], [-1304.1, 616.6], [-1303, 616.8]],
    [[-1037.1, 441.8], [-1037.8, 436.9], [-1047.9, 438.1], [-1047.2, 443]],
    [[-1013.5, 461.7], [-1013.9, 452.3], [-1018.6, 452.3], [-1022.6, 449.6], [-1025.7, 453.8]],
    [[-1026.6, 443.1], [-1026.8, 442.2], [-1027.4, 441.4], [-1028.4, 440.6], [-1028.7, 439.8], [-1028.5, 437.1], [-1029, 436.3], [-1030.3, 435.8],
      [-1031.8, 436], [-1032.8, 436.4], [-1033.3, 437.5], [-1033.4, 438.4], [-1033, 441.1], [-1033, 442.6], [-1032.6, 444], [-1031.8, 445.4],
      [-1029.9, 446], [-1028.4, 445.5], [-1027.2, 444.5]],
    [[-1053.4, 434.6], [-1054.4, 426.6], [-1058.5, 427.2], [-1057.5, 435.2]],
    [[-1103.6, 350.5], [-1103.8, 349], [-1104.4, 347.6], [-1105.5, 346.6], [-1106.9, 345.9], [-1108.5, 345.8], [-1109.9, 346.3], [-1111.2, 347.2],
      [-1112, 348.4], [-1112.4, 349.8], [-1112.3, 351.1], [-1111.8, 352.4], [-1110.9, 353.5], [-1109.8, 354.2], [-1108.4, 354.6], [-1107.1, 354.5],
      [-1105.8, 354], [-1104.7, 353.1], [-1104, 352]],
    [[-1077.7, 352.2], [-1078.8, 342.2], [-1098.9, 344.3], [-1097.9, 354.2]],
    [[-692.4, 625], [-685.7, 624.1], [-687.2, 611.9], [-693.9, 612.7]],
    [[-891.8, 621.5], [-885.6, 626.1], [-875.8, 612.8], [-882.2, 608], [-885.2, 612], [-881.8, 614.5], [-884.9, 618.7], [-888, 616.4]],
    [[-853.7, 470.2], [-828.8, 470.2], [-828.8, 484.7], [-853.7, 484.7]],
    [[-2260.2, 513.8], [-2266.8, 513.8], [-2266.8, 508.2], [-2260.2, 508.2]],
    [[-1833.8, 602.2], [-1833.8, 604.8], [-1831.8, 605.2], [-1831.8, 607.2], [-1834.2, 608.2], [-1835.2, 611.2], [-1836.8, 624.8], [-1836.2, 627.2], [-1831.2, 628.2], [-1821.8, 627.2], [-1820.2, 629.2], [-1819.2, 633.8], [-1817.8, 632.8], [-1815.8, 632.8], [-1815.2, 633.8], [-1807.8, 633.8], [-1806.8, 622.2], [-1805.2, 617.2], [-1808.2, 616.8], [-1808.8, 615.8], [-1821.2, 614.8], [-1822.8, 610.8], [-1824.2, 610.2], [-1824.2, 608.2], [-1826.8, 606.2], [-1827.2, 603.2], [-1831.8, 603.2]],
    [[-1627.2, 605.8], [-1634.8, 605.8], [-1634.8, 602.2], [-1627.2, 602.2]],
    [[-1516.2, 625.8], [-1523.8, 625.8], [-1523.8, 623.2], [-1516.2, 623.2]],
    [[-996.2, 626.8], [-991.8, 626.8], [-985.2, 629.2], [-985.2, 633.8], [-988.2, 633.8], [-996.2, 629.2]],
    [[-1448.8, 635.8], [-1451.8, 635.8], [-1451.8, 629.8], [-1448.8, 629.8]],
    [[-1391.2, 639.8], [-1394.2, 639.8], [-1394.2, 633.2], [-1391.2, 633.2]],
    [[-607.8, 639.8], [-611.2, 639.8], [-611.2, 634.2], [-607.8, 634.2]],
  ];
  // centro, medidas de todo el recinto, giro (en grados), color, cuántas pistas hay de lado y de qué son
  const P = [[-1454, 132, 31.7, 15.6, 93, 0xb8745a, 1, 't'], [-1501, 345, 36.6, 35.9, 175, 0x6f9276, 2, 't'], [-1641, 592, 29.9, 13.9, 178, 0xb07a62, 1, 't'],
    [-2136, 391, 31.5, 16.4, 95, 0xbd7c62, 1, 't'], [-1484, 534, 36.7, 18.4, 174, 0xbd7c62, 1, 't'], [-1422, 136, 35.2, 17.6, 92, 0xb8745a, 1, 't'],
    [-1618, 584, 28.3, 11.4, 85, 0xb07a62, 1, 't'], [-1795, 561, 75.8, 37.5, 4, 0xbd7c62, 4, 't'], [-1533, 194, 37.4, 18.4, 174, 0x6f9276, 1, 't'],
    [-1556, 247, 68, 18.7, 174, 0xbd7c62, -2, 't'], [-2424, 544, 33.4, 16.9, 6, 0xb8745a, 1, 't'], [-484, 401, 36.3, 18.3, 2, 0xbd7c62, 1, 't'],
    [-629, 83, 30, 15.9, 174, 0xb0604e, 1, 't'], [-1401, 618, 33, 16.3, 170, 0xb07a62, 1, 't'], [-1486, 513, 36.3, 18.1, 174, 0xa8a49a, 1, 't'],
    [-1220, 298, 20.4, 20.2, 83, 0x5f8a6a, 2, 'p'], [-1360, 243, 35.8, 34.9, 173, 0xbd7c62, 2, 't'], [-1035, 575, 29, 16.5, 105, 0xb8745a, 1, 'f'],
    [-1039, 346, 27.3, 16.8, 174, 0xb8745a, 1, 'f'], [-2262, 437, 25, 11.7, 7, 0x6f8fa6, 1, 'b'], [-1854, 466, 38, 50, 87, 0xbd7c62, 3, 't'],
    [-1786, 463, 36, 37, 92, 0xb8604e, 2, 'b'], [-1592, 157, 36, 13.5, 93, 0x5f9a72, 1, 't'], [-1938, 278, 34, 17, 172, 0xc08a5e, 1, 't'],
    [-1461, 305, 24, 15, 174, 0xb08a80, 1, 'f'], [-876, 471.5, 21.5, 20, 88, 0x5f8a6a, 2, 'p'], [-865, 490, 12, 11.5, 3, 0xb0604e, 1, 'f'],
    [-815, 473, 25, 15, 87, 0xc2b69c, 1, 'f'], [-481, 368, 20.5, 20, 2, 0x7f8f6a, 2, 'p'], [-591, 627, 20, 20, 5, 0x6f9276, 2, 'p'],
    [-680, 540, 23, 11, 2, 0xb05a48, 1, 'f']];
  const JUEGOS = [[-878, 99, 1.8], [-650, 352, 0.3], [1194, 586, 2.0], [-2344, 229, 0.2]];   // los columpios: dónde y hacia dónde miran
  const PISTAS = P.map(([x, z, l, w, g, col, n, k]) => {
    const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return { x, z, l: l / 2, w: w / 2, c, s, col, n, k, W: (u, v) => [x + c * u - s * v, z + s * u + c * v], U: (X, Z) => [c * (X - x) + s * (Z - z),
      c * (Z - z) - s * (X - x)] };
  });
  const SENDAS = C.map(([w, col, ...q]) => ({ w, col, p: Array.from({ length: q.length / 2 }, (_, i) => [q[i * 2], q[i * 2 + 1]]) }));
  const dist = ([a, b], [c, d], x, z) => {
    const u = c - a, v = d - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1);
    return Math.hypot(a + u * k - x, b + v * k - z);
  };
  const cerca = new Map(), clave = (x, z) => Math.floor(x / 32) * 1000 + Math.floor(z / 32);   // los tramos, por casillas de 32 m
  for (const S of SENDAS) for (let i = 1; i < S.p.length; i++) {
    const a = S.p[i - 1], b = S.p[i], T = [a, b, S.w / 2], ya = new Set();
    for (let t = 0, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8); t <= n; t++) for (const dx of [-4, 4]) for (const dz of [-4, 4]) {
      const k = clave(a[0] + (b[0] - a[0]) * t / n + dx, a[1] + (b[1] - a[1]) * t / n + dz);
      if (!ya.has(k)) { ya.add(k); if (!cerca.has(k)) cerca.set(k, []); cerca.get(k).push(T); }
    }
  }
  const senda = (x, z, m = 0) => (cerca.get(clave(x, z)) || []).some(([a, b, w]) => dist(a, b, x, z) < w + m);
  const pista = (x, z, m = 0) => PISTAS.some(q => { if (Math.abs(x - q.x) + Math.abs(z - q.z) > 90) return false; const [u, v] = q.U(x, z);
    return Math.abs(u) < q.l + m && Math.abs(v) < q.w + m; });
  const libre = (x, z) => senda(x, z, 0.25) || pista(x, z, 0.8) || JUEGOS.some(j => Math.hypot(j[0] - x, j[1] - z) < 4.5);   // ahí no crece ningún árbol

  // la piscina del bloque grande de la avenida venía torcida en el mapa: se borra la mala y vale la de PIS
  const MALA = [-858, -822, 455, 490], enMala = (x, z) => x > MALA[0] && x < MALA[1] && z > MALA[2] && z < MALA[3];
  const repite = P => enMala(P.reduce((s, p) => s + p.x, 0) / P.length, P.reduce((s, p) => s + p.y, 0) / P.length);
  for (let x = MALA[0] + 0.5; x < MALA[1]; x++) for (let z = MALA[2] + 0.5; z < MALA[3]; z++) if (URB.cls(x, z) === 4) URB.inCell(x, z, 0);

  // ---- la cuadrícula: solo donde no había nada (ni calle, ni tapia, ni finca)
  const nada = (x, z) => URB.cls(x, z) === 0 && groundC(x, z) !== G_.BUILD;
  for (const { w, p } of SENDAS) for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1], [c, d] = p[i], L = Math.hypot(c - a, d - b) || 1;
    for (let t = 0; t <= L; t += 0.5) for (let o = -w / 2; o <= w / 2; o += 0.45) {
      const x = a + (c - a) * t / L - (d - b) / L * o, z = b + (d - b) * t / L + (c - a) / L * o;
      if (nada(x, z)) URB.inCell(x, z, 5);
    }
  }
  const dentro = (Q, x, z) => {
    let d = false;
    for (let i = 0, j = Q.length - 1; i < Q.length;
      j = i++) if (Q[i][1] > z !== Q[j][1] > z && x < (Q[j][0] - Q[i][0]) * (z - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) d = !d;
    return d;
  };
  for (const Q of PIS) {
    const X = Q.map(q => q[0]), Z = Q.map(q => q[1]);
    for (let x = Math.floor(Math.min(...X)) + 0.5; x < Math.max(...X); x++) for (let z = Math.floor(Math.min(...Z)) + 0.5; z < Math.max(...Z); z++)
      if (dentro(Q, x, z) && nada(x, z)) URB.inCell(x, z, 4);
  }
  // las vallas: los cuatro lados, con una puerta de dos metros y medio en el primer lado que da a un sitio abierto
  for (const q of PISTAS) {
    const e = [[-q.l, -q.w], [q.l, -q.w], [q.l, q.w], [-q.l, q.w]];
    q.lados = e.map((a, i) => [a, e[(i + 1) % 4]]);
    const abre = ([a, b]) => {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = Math.hypot(...m);
      return [0.8, 1.6, 2.6].every(d => { const [x, z] = q.W(m[0] * (1 + d / k), m[1] * (1 + d / k)); return URB.cls(x, z) !== 3 && groundC(x,
        z) !== G_.BUILD; });
    };
    q.puerta = Math.max(0, q.lados.findIndex(abre));
    q.lados.forEach(([a, b], i) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t <= L; t += 0.4) {
        if (i === q.puerta && Math.abs(t - L / 2) < 1.6) continue;
        const [x, z] = q.W(a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L);
        if (nada(x, z)) URB.inCell(x, z, 3);
      }
    });
  }

  // =====================================================================================
  //  LO QUE SE VE. Lo llama avenida.js, con los bares
  // =====================================================================================
  function pon() {
    const suelos = new Map(), rayas = new Map(), mallas = new Map(), cosas = new Map(), rgb = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
    const de = (m, x, z, n) => { const k = clave(x / 6, z / 6); if (!m.has(k)) m.set(k, Object.assign(n(), { cx: x, cz: z })); return m.get(k);
      }, geo = () => new Geo();
    const paño = (G, W, u0, v0, u1, v1, h, col, paso = 3) => {   // un rectángulo pegado al suelo
      const nu = Math.max(1, Math.ceil((u1 - u0) / paso)), nv = Math.max(1, Math.ceil((v1 - v0) / paso)), s = G.p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const [x, z] = W(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv);
        G.v(x, gH0(x, z) + h, z, 0, 1, 0, x / 2.4, z / 2.4, ...col);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = s + j * (nu + 1) + i; G.quad(k, k + nu + 1, k + nu + 2, k + 1); }
    };
    // ---- las sendas, con las esquinas a inglete y el borde algo más oscuro
    for (const { w, col, p } of SENDAS) {
      const k = rgb(col), q = [], N = [];
      for (let i = 0; i < p.length; i++) {
        if (i) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.ceil(Math.hypot(c - a, d - b) / 3); for (let t = 1; t <= n;
          t++) q.push([a + (c - a) * t / n, b + (d - b) * t / n]); } else q.push(p[0]);
      }
      for (let i = 0; i < q.length; i++) {
        const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        N.push([-(b[1] - a[1]) / L, (b[0] - a[0]) / L]);
      }
      for (let i = 1; i < q.length; i++) {
        const G = de(suelos, ...q[i], geo), s = G.p.length / 3;
        for (const j of [i - 1, i]) for (const [o, f] of [[-0.5, 0.72], [-0.42, 1], [0.42, 1], [0.5, 0.72]]) {
          const x = q[j][0] + N[j][0] * w * o, z = q[j][1] + N[j][1] * w * o;
          G.v(x, gH0(x, z) + 0.055, z, 0, 1, 0, x / 2.4, z / 2.4, k[0] * f, k[1] * f, k[2] * f);
        }
        for (let o = 0; o < 3; o++) G.quad(s + o, s + o + 1, s + o + 5, s + o + 4);
      }
    }
    // ---- las piezas: [geometría, color, sitio, giro]
    const M = (x, z) => de(cosas, x, z, () => []), palo = (L, a, b, r, c, n = 7) => {
      const A = V3(...a), B = V3(...b), d = B.clone().sub(A), l = d.length(),
        e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize()));
      L.push([new T.CylinderGeometry(r, r, l, n), c, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]]);
    };
    const tubo = (L, pts, r, c) => L.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V3(...q))), pts.length * 5, r, 7), c, [0, 0, 0]]);
    // ---- las pistas
    const BL = [0.93, 0.93, 0.9], LINEA = (q, W, u0, v0, u1, v1, g = 0.05) => paño(de(rayas, q.x, q.z, geo), W, Math.min(u0, u1) - g / 2,
      Math.min(v0, v1) - g / 2, Math.max(u0, u1) + g / 2, Math.max(v0, v1) + g / 2, 0.075, BL, 4);
    const arco = (q, W, u, v, r, a0, a1) => { for (let i = 0, n = 16; i < n; i++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n,
      G = de(rayas, q.x, q.z, geo), s = G.p.length / 3;
      for (const [b, e] of [[A, r - 0.04], [A, r + 0.04], [B, r + 0.04], [B, r - 0.04]]) { const [x, z] = W(u + Math.cos(b) * e, v + Math.sin(b) * e);
        G.v(x, gH0(x, z) + 0.075, z, 0, 1, 0, 0, 0, ...BL); } G.quad(s, s + 3, s + 2, s + 1); } };
    for (const q of PISTAS) {
      const k = rgb(q.col), n = Math.abs(q.n), largo = q.n < 0, L = M(q.x, q.z), y = gH0(q.x, q.z), FU = (largo ? q.l / n : q.l), FV = largo ? q.w : q.w / n;
      paño(de(suelos, q.x, q.z, geo), q.W, -q.l, -q.w, q.l, q.w, 0.05, k.map(v => v * 0.88));
      for (let i = 0; i < n; i++) {
        const c = (2 * i + 1 - n), cu = largo ? c * FU : n === 4 ? (i % 2 ? 1 : -1) * q.l / 2 : 0,
          cv = largo ? 0 : n === 4 ? (i < 2 ? -1 : 1) * q.w / 2 : c * FV;
        const W = (u, v) => q.W(cu + u, cv + v), fu = (n === 4 ? q.l / 2 : FU) - 0.7, fv = (n === 4 ? q.w / 2 : FV) - 0.7, r = (u0,
          v0, u1, v1) => LINEA(q, W, u0, v0, u1, v1);
        const punto = (u, h, v) => { const [x, z] = W(u, v); return [x, y + h, z]; };
        if (q.k === 't') {   // tenis: 23,77 × 10,97, y más pequeña si el sitio no da
          const e = Math.min(1, (fu - 1) / 11.9, (fv - 0.3) / 5.5), U = 11.885 * e, V = 5.485 * e, s = 4.115 * e, d = 6.4 * e;
          paño(de(rayas, q.x, q.z, geo), W, -U, -V, U, V, 0.062, k);
          for (const a of [-1, 1]) { r(a * U, -V, a * U, V); r(-U, a * V, U, a * V); r(-U, a * s, U, a * s); r(a * d, -s, a * d, s);
            r(a * U, 0, a * (U - 0.15), 0); }
          r(-d, 0, d, 0);
          for (const a of [-1, 1]) { palo(L, punto(0, 0, a * (V + 0.5)), punto(0, 1.07, a * (V + 0.5)), 0.045, 0x2f4a3c);
            OBST.push([...W(0, a * (V + 0.5)), 0.12]); }
          for (const o of [[-1, 0], [0, 1]]) red(q, W, 0, o[0] * (V + 0.5), 0, o[1] * (V + 0.5), y + 0.05, 1.02, 0.92);
        } else if (q.k === 'p') {   // pádel: red baja y el cristal del fondo
          const U = Math.min(fu, 10), V = Math.min(fv, 5);
          for (const a of [-1, 1]) { r(a * U * 0.7, -V, a * U * 0.7, V); palo(L, punto(0, 0, a * V), punto(0, 0.95, a * V), 0.04, 0x2b3a44); }
          r(-U * 0.7, 0, U * 0.7, 0);
          red(q, W, 0, -V, 0, V, y + 0.04, 0.9, 0.9);
        } else if (q.k === 'b') {   // básquet, con sus dos canastas
          const U = fu, V = fv, t = 4.6, z = 1.9;
          for (const a of [-1, 1]) {
            r(a * U, -V, a * U, V); r(-U, a * V, U, a * V); r(a * U, z, a * (U - t), z); r(a * U, -z, a * (U - t), -z); r(a * (U - t), -z, a * (U - t), z);
            arco(q, W, a * (U - t), 0, 1.5, a > 0 ? Math.PI / 2 : -Math.PI / 2, a > 0 ? Math.PI * 1.5 : Math.PI / 2);
            tubo(L, [punto(a * (U + 0.1), 0, 0), punto(a * (U + 0.1), 2.4, 0), punto(a * (U - 0.3), 3.1, 0), punto(a * (U - 0.9), 3.3, 0)], 0.07, 0x33404a);
            L.push([new T.BoxGeometry(0.05, 1.05, 1.7), 0xf2f2ee, punto(a * (U - 1), 3.35, 0), [0, -Math.atan2(q.s, q.c), 0]],
              [new T.TorusGeometry(0.23, 0.018, 6, 20), 0xd9622b, punto(a * (U - 1.3), 3.05, 0), [Math.PI / 2, 0, 0]]);
            OBST.push([...W(a * (U + 0.1), 0), 0.2]);
          }
          r(0, -V, 0, V); arco(q, W, 0, 0, 1.6, 0, TAU);
        } else {   // futbito, con sus porterías
          const U = fu - 0.4, V = fv;
          r(0, -V, 0, V); arco(q, W, 0, 0, 2, 0, TAU);
          for (const a of [-1, 1]) {
            r(a * U, -V, a * U, V); r(-U, a * V, U, a * V); arco(q, W, a * U, 0, 4, a > 0 ? Math.PI / 2 : -Math.PI / 2, a > 0 ? Math.PI * 1.5 : Math.PI / 2);
            for (const b of [-1.5, 1.5]) { palo(L, punto(a * U, 0, b), punto(a * U, 2, b), 0.045, 0xf4f4f0, 9);
              palo(L, punto(a * U, 2, b), punto(a * (U + 0.55), 0.05, b), 0.025, 0xf4f4f0); OBST.push([...W(a * U, b), 0.1]); }
            palo(L, punto(a * U, 2, -1.5), punto(a * U, 2, 1.5), 0.045, 0xf4f4f0, 9);
            red(q, W, a * (U + 0.3), -1.5, a * (U + 0.3), 1.5, y + 0.05, 1.5, 1.5);
          }
        }
      }
      q.lados.forEach(([a, b], i) => {   // la malla, con sus postes y el hueco de la puerta
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), P_ = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l], H = q.k === 't' ? 3.2 : 2.6;
        const tramos = i === q.puerta ? [[0, l / 2 - 1.3], [l / 2 + 1.3, l]] : [[0, l]];
        for (const [s, e] of tramos) {
          const m = Math.max(1, Math.round((e - s) / 3.2));
          red(q, q.W, ...P_(s), ...P_(e), y, H, H, 0.16);
          for (let j = 0; j <= m; j++) { const [x, z] = q.W(...P_(s + (e - s) * j / m)); palo(L, [x, y, z], [x, y + H, z], 0.035, 0x2c5a44, 6); }
          const A = q.W(...P_(s)), B = q.W(...P_(e));
          for (const h of [0.06, H]) palo(L, [A[0], y + h, A[1]], [B[0], y + h, B[1]], 0.022, 0x2c5a44, 5);
        }
      });
    }
    function red(q, W, u0, v0, u1, v1, y, h0, h1, cla = 0.09) {
      const G = de(mallas, q.x, q.z, geo), s = G.p.length / 3, [a, b] = W(u0, v0), [c, d] = W(u1, v1), l = Math.hypot(c - a,
        d - b), nx = -(d - b) / l, nz = (c - a) / l, v = cla > 0.1 ? [0.16, 0.36, 0.26] : [0.2, 0.22, 0.22], f = cla > 0.1 ? 1 : 2.4;
      for (const [x, z, t, h] of [[a, b, 0, 0], [c, d, l, 0], [c, d, l, h1], [a, b, 0, h0]]) G.v(x, y + h, z, nx, 0, nz, t * f, h * f, ...v);
      G.quad(s, s + 1, s + 2, s + 3);
    }
    // ---- los bancos, cada veinte metros de los paseos anchos, mirando al camino
    const MAD = 0x8a5f3c, HIE = 0x2b3033;
    for (const { w, p } of SENDAS) {
      if (w < 2.9) continue;
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1], [c, d] = p[i], l = Math.hypot(c - a, d - b), tx = (c - a) / l, tz = (d - b) / l;
        for (let t = 10, j = 0; t < l - 4; t += 20, j++) {
          const o = (j % 2 ? 1 : -1) * (w / 2 + 0.05), x = a + tx * t - tz * o, z = b + tz * t + tx * o, s = Math.sign(o);
          if (![0, 1.1, -1.1].every(k => { const X = x + tx * k, Z = z + tz * k, k_ = URB.cls(X, Z); return (k_ === 0 || k_ === 5) && groundC(X,
            Z) !== G_.BUILD; })) continue;
          const y = gH0(x, z) + 0.05, L = M(x, z), Q = (u, h, v) => [x + tx * u + tz * s * v, y + h, z + tz * u - tx * s * v];   // v: hacia el camino
          for (const [h, v] of [[0.44, 0.2], [0.45, 0.07], [0.44, -0.06], [0.62, -0.17], [0.78, -0.22]]) palo(L, Q(-0.9, h, v), Q(0.9, h, v), 0.042, MAD, 6);
          for (const u of [-0.7, 0.7]) tubo(L, [Q(u, 0, 0.24), Q(u, 0.4, 0.2), Q(u, 0.41, -0.06), Q(u, 0.8, -0.26)],
            0.026, HIE), palo(L, Q(u, 0, -0.24), Q(u, 0.41, -0.08), 0.024, HIE, 6);
          OBST.push([x, z, 0.55]);
        }
      }
    }
    // ---- los columpios, el tobogán y los muelles, en su redondel de goma
    for (const [x, z, a] of JUEGOS) {
      if (groundC(x, z) === G_.BUILD) continue;
      const y = gH0(x, z) + 0.06, c = Math.cos(a), s = Math.sin(a), L = M(x, z), Q = (u, h, v) => [x + c * u - s * v,
        y + h, z + s * u + c * v], RO = 0xd2433a, AM = 0xf0b62e, AZ = 0x2f78b8;
      L.push([new T.CylinderGeometry(4.3, 4.3, 0.08, 40), 0xb5624c, [x, y - 0.035, z]], [new T.CylinderGeometry(1.5,
        1.5, 0.085, 30), 0x4f8a6b, Q(2.3, -0.034, 1.9)]);
      for (const v of [-2.9, 0.1]) { tubo(L, [Q(-2.9, 0, v), Q(-2.1, 1.5, v), Q(-1.8, 2.2, v)], 0.045, AZ); tubo(L, [Q(-0.7, 0, v), Q(-1.5, 1.5, v),
        Q(-1.8, 2.2, v)], 0.045, AZ); OBST.push([...Q(-1.8, 0, v).filter((_, i) => i !== 1), 0.5]); }
      palo(L, Q(-1.8, 2.2, -3), Q(-1.8, 2.2, 0.2), 0.05, RO, 9);
      for (const v of [-2.1, -0.75]) {
        for (const o of [-0.22, 0.22]) palo(L, Q(-1.8, 2.2, v + o), Q(-1.8, 0.46, v + o), 0.011, 0x8d9498, 5);
        L.push([new T.CapsuleGeometry(0.07, 0.4, 3, 8).scale(1, 1, 1.9), 0x23282b, Q(-1.8, 0.45, v), [Math.PI / 2, 0, -a]]);
      }
      // el tobogán: la rampa es media caña curvada
      const g = new Geo(), n = 14, m = 7, kA = rgb(AM);
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n,
        b = Math.PI * (j / m), h = 1.45 * (0.5 + 0.5 * Math.cos(Math.PI * t)) + 0.2, [X, Y, Z] = Q(0.5 + 2.7 * t, h + 0.24 * (1 - Math.sin(b)),
        -1.6 + 0.3 * Math.cos(b)); g.v(X, Y, Z, 0, 1, 0, 0, 0, ...kA); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = i * (m + 1) + j; g.quad(k, k + 1, k + m + 2, k + m + 1); }
      const gg = g.build(); gg.computeVertexNormals(); gg.deleteAttribute('color');
      L.push([gg.index ? gg.toNonIndexed() : gg, AM, [0, 0, 0]]);
      for (const v of [-1.95, -1.25]) { tubo(L, [Q(0.1, 0, v), Q(0.15, 1.4, v), Q(0.3, 2.3, v), Q(0.7, 2.25, v), Q(0.95, 1.75, v)], 0.032, RO);
        tubo(L, [Q(-0.45, 0, v), Q(-0.1, 1.1, v), Q(0.25, 1.7, v)], 0.03, RO); }
      for (let i = 0; i < 5; i++) palo(L, Q(-0.38 + i * 0.13, 0.25 + i * 0.31, -1.95), Q(-0.38 + i * 0.13, 0.25 + i * 0.31, -1.25), 0.026, 0x8d9498, 6);
      OBST.push([...Q(0.4, 0, -1.6).filter((_, i) => i !== 1), 0.7]);
      for (const [u, v, k] of [[1.9, 2.3, RO], [2.9, 1.5, AZ]]) {   // los caballitos de muelle
        const pts = []; for (let i = 0; i <= 28; i++) pts.push(Q(u + 0.1 * Math.cos(i * 0.9), 0.02 + i * 0.0135, v + 0.1 * Math.sin(i * 0.9)));
        tubo(L, pts, 0.014, 0x2b3033);
        L.push([new T.CapsuleGeometry(0.15, 0.5, 4, 12), k, Q(u, 0.52, v), [0, -a, Math.PI / 2, 'YXZ']], [new T.SphereGeometry(0.16,
          12, 9), k, Q(u + 0.42, 0.78, v)]);
        palo(L, Q(u + 0.25, 0.8, v - 0.2), Q(u + 0.25, 0.8, v + 0.2), 0.018, AM, 6);
        OBST.push([...Q(u, 0, v).filter((_, i) => i !== 1), 0.4]);
      }
    }
    // ---- a la escena, por trozos de unos doscientos metros
    const pinta = canvasTex(256, 256, c => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, 256, 256); motas(c, 9000, 0.1, 256);
      c.strokeStyle = 'rgba(60,50,40,.16)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.strokeRect(i * 64, -4, 64, 264);
      c.strokeRect(-4, i * 64, 264, 64); } }, { repeat: true });
    const hilo = canvasTex(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = '#fff'; c.lineWidth = 2.6; for (let i = -64; i < 128; i += 16) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.moveTo(i + 64, 0); c.lineTo(i, 64); c.stroke(); } }, { repeat: true });
    const V = { vertexColors: true, side: T.DoubleSide, envMapIntensity: 0.5 }, po = f => ({ polygonOffset: true, polygonOffsetFactor: f,
      polygonOffsetUnits: f * 2 });
    const lejos = IS_MOBILE ? 1 : 1.5, mete = (o, x, z, r) => { o.receiveShadow = true; o.visible = false; world.add(o);
      URB.near.push([o, x, z, r * lejos]); };
    const ms = MAT(0xffffff, 0.94, 0, { ...V, map: pinta, ...po(-1) }), mr = MAT(0xffffff, 0.9, 0, { ...V, ...po(-3) }), mc = MAT(0xffffff, 0.6, 0.05, V);
    const mm = MAT(0xffffff, 0.6, 0.1, { ...V, map: hilo, transparent: true, depthWrite: false });
    for (const [q, m, r] of [[suelos, ms, 480], [rayas, mr, 260], [mallas, mm, 260]]) for (const G of q.values()) mete(new T.Mesh(G.build(),
      m), G.cx, G.cz, r);
    for (const L of cosas.values()) if (L.length) { const o = new T.Mesh(mergeParts(L), mc); o.castShadow = !IS_MOBILE; mete(o, L.cx, L.cz, 260); }
  }
  return { repite, PIS, PISTAS, SENDAS, senda, pista, libre, pon };
})();
