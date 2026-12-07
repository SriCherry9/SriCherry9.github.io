/* ==========================================================
   sketches.js  -  hand-drawn product sketches (24 of them)

   Each sketch is drawn in greyscale on a white 200 x 200 board.
   app.js then runs it through an SVG "threshold" filter (the same
   idea as Photoshop's Threshold adjustment): every pixel becomes
   ink or paper, with a little grain mixed in so mid-greys break
   into a printed stipple. Two plates are made from the same drawing
   (dark linework + a lighter spot-colour plate) and printed slightly
   out of register, like a two-colour screen print.
   ========================================================== */
'use strict';

(function () {
  /* greyscale fills (defined in index.html) */
  const SR = 'url(#sR)';    // sphere shading, light from top-left
  const SRD = 'url(#sRd)';  // darker sphere
  const SH = 'url(#sH)';    // cylinder, light from left
  const SHD = 'url(#sHd)';  // darker cylinder
  const SV = 'url(#sV)';    // top light -> bottom dark
  const SVD = 'url(#sVd)';  // darker vertical
  const HA = 'url(#hA)';    // diagonal hatching
  const HB = 'url(#hB)';    // cross-hatching
  const DT = 'url(#dt)';    // stipple dots
  const W = '#fff', MID = '#8c8c8c', DK = '#222', LT = '#d6d6d6';

  const L = 'stroke="#141012" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const path = (d, fill = W, x = '') => `<path d="${d}" fill="${fill}" ${L} ${x}/>`;
  const ell = (cx, cy, rx, ry, fill = W, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${L} ${x}/>`;
  const circ = (cx, cy, r, fill = W, x = '') => ell(cx, cy, r, r, fill, x);
  const rect = (x, y, w, h, r, fill = W, xx = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${L} ${xx}/>`;
  const line = (d, w = 1.5) => `<path d="${d}" fill="none" stroke="#141012" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const g = (t, inner) => `<g transform="${t}">${inner}</g>`;
  const dots = (pts, r = 1.4) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#141012"/>`).join('');
  const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${HA}"/>`;
  const steam = (x, y) =>
    line(`M${x} ${y} c-7 -7 7 -13 0 -21 c-6 -7 6 -12 0 -18`) +
    line(`M${x + 14} ${y + 4} c-7 -7 7 -13 0 -21`);
  const leaf = (x, y, rot, s = 1, fill = SRD) =>
    g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
      path('M0 0 C8 -14 26 -14 34 0 C26 14 8 14 0 0Z', fill) + line('M2 0 H30') + line('M10 0 l5 -6 M10 0 l5 6 M20 0 l5 -5 M20 0 l5 5', 1.1));
  const lemonWedge = (x, y, rot = 0, s = 1) =>
    g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
      path('M-24 0 A24 24 0 0 1 24 0Z', W) +
      path('M-18 -1 A18 18 0 0 1 18 -1Z', LT, 'stroke-width="1.1"') +
      line('M0 -1 V-18 M-9 -1 L-13 -15 M9 -1 L13 -15', 1.1));
  const bowl = (cx, top, w, depth, fill = SH) =>
    path(`M${cx - w} ${top} H${cx + w} C${cx + w} ${top + depth * .85} ${cx + w * .62} ${top + depth} ${cx} ${top + depth} C${cx - w * .62} ${top + depth} ${cx - w} ${top + depth * .85} ${cx - w} ${top}Z`, fill) +
    path(`M${cx - w * .3} ${top + depth} h${w * .6} l-3 7 h${-w * .6 + 6}Z`, SVD);
  const squig = (x, y, n = 3) => line(`M${x} ${y} ` + 'q6 -9 12 0 '.repeat(1) + 't12 0 '.repeat(n - 1));

  const S = {};

  S['Almond Cookies'] = () => {
    const almond = (x, y, r) => g(`translate(${x} ${y}) rotate(${r})`, path('M0 -11 C8 -7 8 7 0 12 C-8 7 -8 -7 0 -11Z', SRD) + line('M0 -8 V8', 1));
    const cookie = (x, y, r) =>
      ell(x, y + 7, r, r * .82, SVD) + ell(x, y, r, r * .82, SR) +
      ell(x, y, r * .76, r * .6, 'none', 'stroke-dasharray="1 4.5" stroke-width="1.3"') +
      dots([[-.38, -.2], [.22, -.34], [.44, .1], [-.1, .26], [-.5, .2], [.1, -.05]].map(([a, b]) => [x + a * r, y + b * r]));
    return shadow(100, 176, 82, 9) + cookie(100, 66, 36) + almond(92, 62, -30) + almond(112, 72, 40) +
      cookie(62, 120, 38) + almond(54, 114, 20) + almond(72, 128, -50) +
      cookie(138, 122, 38) + almond(146, 116, -25) + almond(128, 130, 60) +
      almond(100, 160, 80) + almond(176, 158, 20);
  };

  S['Chicken Noodle Soup'] = () =>
    shadow(100, 176, 80, 7) + steam(78, 66) + steam(116, 62) +
    bowl(100, 96, 74, 70) + ell(100, 96, 74, 15, W) + ell(100, 98, 64, 10, LT, 'stroke-width="1.1"') +
    line('M44 99 q8 -10 16 0 t16 0 t16 0 t16 0') + line('M60 94 q8 8 16 0 t16 0 t16 0 t16 0') +
    path('M78 100 c2 -8 12 -8 16 -2 c2 6 -8 10 -16 2Z', SR) + path('M112 100 c4 -7 14 -6 16 0 c0 7 -12 8 -16 0Z', SR) +
    circ(100, 98, 5, W) + circ(140, 99, 4.5, W) + dots([[78, 112], [86, 124], [118, 116], [100, 128], [126, 128], [70, 126]], 1.6) +
    path('M38 120 C80 132 120 132 162 120', 'none', 'stroke-width="1.2" stroke-dasharray="2 5"') +
    line('M150 70 L186 22') + path('M186 22 c10 -8 16 2 8 10 c-6 4 -12 0 -8 -10Z', MID);

  S['Soy Milk'] = () => {
    const pod = (x, y, r, s) => g(`translate(${x} ${y}) rotate(${r}) scale(${s})`,
      path('M-32 0 C-20 -13 22 -13 32 -3 C24 11 -22 11 -32 0Z', SR) + circ(-16, 0, 7, SRD) + circ(0, -1, 7.5, SRD) + circ(16, -1, 7, SRD) + line('M-32 0 l-6 4', 2));
    return shadow(100, 178, 84, 8) +
      path('M60 66 H120 V170 H60Z', W) + path('M120 66 L146 52 V156 L120 170Z', SHD) +
      path('M60 66 L90 38 L120 66Z', W) + path('M90 38 L116 24 L146 52 L120 66Z', SVD) +
      line('M60 78 H120') + ell(90, 118, 24, 20, W) + pod(90, 118, -20, .55) +
      line('M72 146 H108') + line('M76 154 H104', 1.1) +
      pod(46, 160, -10, 1) + pod(150, 168, 12, .8) + circ(26, 150, 7, SRD) + circ(176, 148, 6, SRD);
  };

  S['Peanut Butter'] = () => {
    const peanut = (x, y, r, s = 1) => g(`translate(${x} ${y}) rotate(${r}) scale(${s})`,
      path('M-24 0 C-24 -13 -10 -14 -5 -7 C0 -13 16 -13 22 -3 C28 8 16 14 6 10 C1 8 -2 8 -5 10 C-12 16 -24 12 -24 0Z', SR) +
      dots([[-14, -3], [-10, 4], [-16, 3], [6, -4], [12, 2], [16, -2], [8, 5]], 1));
    return shadow(100, 178, 84, 8) +
      rect(64, 40, 72, 26, 6, SHD) + line('M74 44 v18 M84 44 v18 M94 44 v18 M104 44 v18 M114 44 v18 M124 44 v18', 1.1) +
      path('M60 68 H140 C148 68 152 76 152 84 V156 C152 168 144 174 134 174 H66 C56 174 48 168 48 156 V84 C48 76 52 68 60 68Z', SH) +
      rect(48, 92, 104, 58, 3, W) + peanut(100, 118, -8, 1.15) + line('M64 138 H136', 2) + line('M72 144 H128', 1.2) +
      peanut(40, 170, 30, .7) + peanut(164, 172, -20, .75) + peanut(180, 150, 70, .55);
  };

  S['Fish Sticks'] = () => {
    const stick = (x, y, r, bite) => g(`translate(${x} ${y}) rotate(${r})`,
      path('M15 -44 l8 -6 v88 l-8 6Z', SHD) +
      rect(-15, -44, 30, 88, 4, DT) + rect(-11, -40, 22, 80, 3, 'none', 'stroke-dasharray="1 4" stroke-width="1.1"') +
      (bite ? path('M-15 -44 L-15 -33 L-9 -37 L-3 -32 L3 -37 L9 -32 L15 -35 L15 -44Z', W) + line('M-9 -41 l4 3 M1 -42 l5 3 M-3 -37 l3 2', 1) : '') +
      path('M-15 -44 L-7 -50 H23', 'none', 'stroke-width="1.6"'));
    return shadow(100, 178, 86, 8) + stick(54, 108, -14, false) + stick(100, 98, 4, true) + stick(146, 110, 16, false) +
      ell(60, 170, 30, 9, W) + ell(60, 168, 22, 5, LT, 'stroke-width="1"') +
      lemonWedge(152, 174, -8, 1);
  };

  S['Lemonade'] = () =>
    shadow(104, 180, 70, 7) +
    path('M70 52 H132 L124 168 Q123 176 116 176 H86 Q79 176 78 168Z', W) +
    path('M73 84 H129 L123 166 Q122 172 116 172 H86 Q80 172 79 166Z', '#e6e6e6') +
    line('M76 84 Q101 92 127 84', 1.2) +
    path('M86 96 l12 -6 l8 10 l-12 6Z', W) + path('M104 118 l14 -4 l4 14 l-14 4Z', W) + path('M84 132 l14 4 l-2 14 l-14 -4Z', W) +
    circ(112, 100, 3, W, 'stroke-width="1"') + circ(98, 148, 2.5, W, 'stroke-width="1"') + circ(118, 140, 2, W, 'stroke-width="1"') +
    path('M96 20 L114 20 L112 126 L100 126Z', W, 'stroke-width="1.4"') + line('M99 36 L113 40 M98 56 L112 60 M98 76 L112 80 M97 96 L111 100', 1.8) +
    g('translate(136 56)', circ(0, 0, 21, W) + circ(0, 0, 16, LT, 'stroke-width="1"') + line('M0 0 V-16 M0 0 L11 -11 M0 0 L16 0 M0 0 L11 11 M0 0 V16 M0 0 L-11 11 M0 0 L-16 0 M0 0 L-11 -11', 1)) +
    path('M8 156 Q14 134 36 132 Q58 134 62 156 Q58 176 36 178 Q14 176 8 156Z', SR) +
    path('M8 156 l-6 -3 M62 156 l6 -3', W, 'stroke-width="2"') + leaf(34, 134, -70, .55) +
    dots([[24, 150], [38, 160], [48, 148], [28, 166]], 1);

  S['Cheddar Cheese'] = () => {
    const hole = (x, y, rx, ry) => ell(x, y, rx, ry, SRD) + `<ellipse cx="${x - rx * .2}" cy="${y - ry * .25}" rx="${rx * .45}" ry="${ry * .35}" fill="#fff"/>`;
    return shadow(100, 176, 84, 8) +
      path('M30 100 L100 54 L170 92 L150 104Z', SR) +
      path('M30 100 L150 104 L170 92 V146 L150 160 L30 154Z', W) +
      path('M150 104 L170 92 V146 L150 160Z', SHD) +
      path('M30 100 L150 104 V160 L30 154Z', SV) +
      hole(60, 124, 9, 11) + hole(100, 138, 13, 9) + hole(128, 124, 8, 10) + hole(84, 118, 5, 5) + hole(112, 111, 4, 4) +
      hole(100, 80, 6, 4) + hole(128, 92, 5, 3.5) + hole(70, 98, 4, 3) +
      line('M30 154 L150 160', 2.4) +
      path('M168 150 l16 -6 l4 18 l-16 6Z', SR) + hole(178, 154, 3, 3.5);
  };

  S['Tiramisu'] = () =>
    shadow(104, 178, 86, 8) + ell(100, 164, 84, 14, W) +
    path('M40 96 L66 84 L176 84 L150 96Z', DT) + path('M150 96 L176 84 V138 L150 150Z', SHD) +
    path('M40 96 H150 V150 H40Z', W) +
    path('M40 112 H150 V124 H40Z', DT) + path('M40 136 H150 V150 H40Z', DT) + line('M40 112 H150 M40 124 H150 M40 136 H150', 1.3) +
    dots([[60, 104], [90, 106], [120, 103], [140, 106], [70, 130], [110, 130], [50, 142], [130, 143]], 1.1) +
    dots([[80, 90], [100, 88], [120, 90], [140, 87], [60, 92], [160, 86]], 1.3) +
    g('translate(106 82) rotate(-14)', ell(0, 0, 9, 6, DK) + line('M-8 0 Q0 -3 8 1', 1.1)) +
    g('translate(128 86) rotate(20)', ell(0, 0, 9, 6, DK) + line('M-8 0 Q0 -3 8 1', 1.1)) +
    leaf(84, 82, -20, .5) +
    path('M168 152 l14 -3 l3 14 l-14 3Z', SRD) + circ(30, 160, 7, DK) + line('M26 158 Q30 155 34 162', 1);

  S['Miso Soup'] = () =>
    shadow(100, 180, 80, 7) + steam(76, 66) + steam(112, 62) +
    path('M30 92 H170 C170 128 148 154 100 154 C52 154 30 128 30 92Z', SHD) +
    path('M76 154 H124 L120 168 H80Z', SVD) +
    path('M44 104 C48 118 56 130 66 138', 'none', 'stroke="#fff" stroke-width="3.2"') +
    ell(100, 92, 70, 14, W) + ell(100, 94, 62, 10, LT, 'stroke-width="1.1"') +
    path('M70 94 l12 -5 l10 4 l-12 6Z', W, 'stroke-width="1.3"') + path('M104 97 l12 -4 l10 4 l-12 5Z', W, 'stroke-width="1.3"') +
    line('M126 92 q4 -4 8 0 q-3 5 -8 0') + circ(60, 94, 3.5, W, 'stroke-width="1.1"') + circ(86, 100, 3.5, W, 'stroke-width="1.1"') + circ(132, 99, 3.5, W, 'stroke-width="1.1"') +
    path('M92 90 q6 -6 14 0 q-2 6 -14 0', MID) + path('M62 98 q10 -3 14 2', 'none') +
    line('M150 36 L100 88', 2.4) + line('M158 40 L106 90', 2.4);

  S['Vanilla Ice Cream'] = () =>
    shadow(100, 186, 40, 5) +
    path('M68 100 L100 184 L132 100Z', HB) + path('M68 100 L100 184 L132 100Z', 'none') +
    path('M62 98 C58 74 76 62 100 62 C124 62 142 74 138 98 C134 108 126 102 120 110 C114 114 108 106 100 112 C92 114 88 106 82 108 C74 110 66 108 62 98Z', SR) +
    circ(100, 52, 30, SR) +
    dots([[90, 44], [108, 38], [96, 60], [118, 56], [84, 56], [110, 48], [76, 84], [104, 86], [126, 82], [92, 98]], 1.2) +
    path('M72 112 l10 -3', 'none') +
    g('translate(40 146) rotate(-35)', path('M0 0 C30 -6 56 -2 70 4 C56 8 30 8 0 4Z', DK, 'stroke-width="1.2"')) +
    g('translate(160 78)', Array.from({ length: 5 }, (_, i) => path('M0 0 C5 -8 11 -8 12 -16 C6 -16 0 -10 0 0Z', W, `transform="rotate(${i * 72})"`)).join('') + circ(0, 0, 3, DK));

  S['Orange Juice'] = () =>
    shadow(104, 182, 78, 7) +
    path('M72 58 H136 L130 164 Q129 172 122 172 H86 Q79 172 78 164Z', W) +
    path('M75 88 H133 L128 162 Q127 168 121 168 H87 Q81 168 80 162Z', '#dcdcdc') +
    line('M77 88 Q104 96 132 88', 1.2) + circ(96, 118, 3, W, 'stroke-width="1"') + circ(114, 140, 2.5, W, 'stroke-width="1"') + circ(102, 154, 2, W, 'stroke-width="1"') +
    path('M100 26 L116 26 L114 130 L104 130Z', W, 'stroke-width="1.4"') + line('M103 44 L115 48 M103 64 L115 68 M102 84 L114 88 M102 104 L113 108', 1.8) +
    g('translate(138 62)', circ(0, 0, 22, SR) + circ(0, 0, 17, W, 'stroke-width="1"') + line('M0 0 V-17 M0 0 L12 -12 M0 0 L17 0 M0 0 L12 12 M0 0 V17 M0 0 L-12 12 M0 0 L-17 0 M0 0 L-12 -12', 1)) +
    circ(40, 144, 30, SR) + dots([[26, 134], [38, 128], [52, 140], [30, 152], [44, 158], [54, 126], [22, 146], [40, 142]], 1.1) + leaf(38, 116, -60, .6) + line('M40 114 v-4', 2) +
    g('translate(156 160)', circ(0, 0, 24, SR) + circ(0, 0, 19, W, 'stroke-width="1"') + circ(0, 0, 4, LT, 'stroke-width="1"') + line('M0 0 V-19 M0 0 L13 -13 M0 0 L19 0 M0 0 L13 13 M0 0 V19 M0 0 L-13 13 M0 0 L-19 0 M0 0 L-13 -13', 1));

  S['Egg Salad Sandwich'] = () =>
    shadow(100, 178, 88, 8) +
    rect(28, 128, 144, 24, 8, W) + rect(28, 128, 144, 24, 8, 'none', 'stroke-width="3.2"') + dots([[46, 140], [70, 138], [100, 142], [130, 138], [156, 141]], 1.2) +
    path('M26 128 Q34 112 44 120 Q54 108 64 120 Q74 108 84 120 Q94 108 104 120 Q114 108 124 120 Q134 108 144 120 Q154 108 164 120 Q172 114 174 128Z', SRD) +
    path('M32 120 C30 96 60 92 100 92 C140 92 170 96 168 120Z', DT) + line('M44 110 q10 -6 18 0 M96 104 q10 -6 18 0 M132 110 q10 -6 18 0', 1.1) +
    rect(28, 62, 144, 32, 10, W) + rect(28, 62, 144, 32, 10, 'none', 'stroke-width="3.2"') +
    path('M36 70 H164', 'none', 'stroke="#141012" stroke-width="1.2" stroke-dasharray="2 5"') + dots([[52, 80], [80, 84], [112, 80], [140, 84], [96, 74]], 1.2) +
    line('M150 60 L170 24') + path('M170 24 l14 -4 l-4 14Z', MID) +
    g('translate(56 170) rotate(-8)', ell(0, 0, 24, 15, W) + ell(0, 0, 10, 8, SRD) + line('M-22 -6 q22 -12 44 0', 1)) +
    line('M110 176 q8 -18 14 -22 M118 178 q14 -14 22 -16 M126 176 q16 -8 30 -6', 1.6);

  S['Shrimp Scampi'] = () => {
    const shrimp = (x, y, r, s) => g(`translate(${x} ${y}) rotate(${r}) scale(${s})`,
      path('M0 0 C14 -30 54 -30 62 2 C66 16 56 24 46 18 C54 4 40 -8 24 0 C16 6 6 6 0 0Z', SR) +
      line('M14 -11 q6 10 2 17 M26 -14 q6 9 2 16 M38 -12 q6 8 4 16 M50 -6 q5 8 3 14', 1.1) +
      path('M46 18 l8 6 l-2 -10 l10 4 l-6 -10', W, 'stroke-width="1.3"') + circ(6, 0, 1.5, DK, 'stroke-width=".8"') + line('M0 0 q-10 -4 -18 -14 M0 0 q-12 0 -22 -4', 1.1));
    return shadow(104, 178, 86, 7) +
      ell(100, 142, 84, 28, W) + ell(100, 140, 62, 19, LT, 'stroke-width="1.2"') +
      path('M52 128 C52 98 148 98 148 128 C148 146 52 146 52 128Z', DT) +
      line('M60 122 q40 -26 80 0 M66 130 q34 -22 68 0 M74 114 q26 -14 52 0 M80 106 q20 -8 40 0', 1.2) +
      shrimp(56, 120, -8, 1) + shrimp(104, 128, 6, .9) + shrimp(76, 100, -30, .8) +
      leaf(130, 112, -20, .4, SRD) + leaf(120, 104, 20, .35, SRD) + dots([[96, 112], [140, 126], [60, 138], [116, 142]], 1.2) +
      lemonWedge(166, 170, 14, .8);
  };

  S['Apple'] = () => {
    const apple = 'M100 60 C84 44 50 54 48 92 C46 130 70 168 92 164 C98 162 102 162 108 164 C130 168 154 130 152 92 C150 54 116 44 100 60Z';
    return shadow(100, 182, 70, 7) +
      g('translate(46 14) scale(.74)', path(apple, SR) +
        path('M100 60 C100 48 104 40 112 32', 'none', 'stroke-width="4"') + leaf(106, 46, -28, .85) +
        path('M64 96 C60 112 64 130 76 144', 'none', 'stroke="#fff" stroke-width="3.2"') +
        line('M126 80 C134 96 132 120 120 140 M134 88 C142 104 138 126 128 142 M142 100 C146 112 144 124 138 134', 1.1)) +
      g('translate(8 78) scale(.58)', path(apple, W) +
        path('M100 62 C86 48 58 58 56 92 C54 124 72 156 92 156 C98 154 102 154 108 156 C128 156 146 124 144 92 C142 58 114 48 100 62Z', MID, 'stroke-width="3" opacity=".6"') +
        path('M84 84 C88 70 112 70 116 84 C120 100 112 116 100 116 C88 116 80 100 84 84Z', LT) +
        path('M94 94 C92 100 94 104 98 104 C102 104 104 100 102 94Z', DK, 'stroke-width="1.2"') +
        path('M92 74 L100 98 M108 74 L100 98', 'none', 'stroke-width="1.4"'));
  };

  S['Chocolate Cake'] = () =>
    shadow(104, 180, 86, 7) + ell(104, 164, 84, 14, W) +
    path('M40 88 L84 64 L168 76 L122 88Z', DK) +
    path('M122 88 L168 76 V138 L122 152Z', SHD) +
    path('M40 88 H122 V152 H40Z', W) +
    path('M40 108 H122 V118 H40Z', W) + path('M40 100 H122 V108 H40Z', DT) + path('M40 118 H122 V132 H40Z', DT) + path('M40 132 H122 V152 H40Z', DT) + path('M40 118 H122 M40 132 H122 M40 108 H122', 'none') +
    path('M40 88 q4 20 10 0 q4 14 10 0 q4 22 10 0 q4 12 10 0 q4 18 10 0 q4 10 10 0 q4 16 12 0 L122 88Z', DK) +
    dots([[52, 112], [78, 108], [104, 112], [60, 142], [92, 140], [112, 146]], 1.2) +
    circ(110, 66, 10, SRD) + ell(107, 62, 3, 2, W, 'stroke="none"') + line('M110 56 Q118 42 130 40', 1.6) +
    dots([[150, 160], [158, 166], [60, 168], [74, 172]], 1.4);

  S['Quinoa Salad'] = () => {
    const cuke = (x, y) => g(`translate(${x} ${y})`, circ(0, 0, 12, W) + circ(0, 0, 8, LT, 'stroke-width="1"') + dots([[-3, -2], [3, 1], [0, 4], [-2, 3]], .9));
    const tom = (x, y) => g(`translate(${x} ${y})`, circ(0, 0, 11, SRD) + path('M-6 -3 q6 -5 12 0', 'none', 'stroke="#fff" stroke-width="2"') + line('M0 -11 v-4', 1.6));
    return shadow(100, 178, 82, 7) +
      bowl(100, 98, 76, 68) + ell(100, 98, 76, 14, W) +
      leaf(54, 80, -50, 1.1) + leaf(92, 76, -92, 1.15) + leaf(118, 78, -128, 1.05) + leaf(134, 90, -150, .9) +
      path('M30 98 C34 70 66 62 100 62 C134 62 166 70 170 98 C150 110 50 110 30 98Z', DT) +
      line('M44 90 q6 -5 12 0 M118 82 q6 -5 12 0 M84 94 q6 -5 12 0 M146 94 q6 -5 12 0 M60 82 q6 -5 12 0 M104 88 q6 -5 12 0', 1.2) +
      cuke(68, 92) + cuke(138, 78) + tom(104, 96) + tom(48, 98) + tom(150, 98) +
      path('M76 80 C86 70 100 74 104 82 C94 90 82 90 76 80Z', SR) +
      path('M38 120 C60 136 140 136 162 120', 'none', 'stroke-width="1.2" stroke-dasharray="2 5"');
  };

  S['Banana Bread'] = () => {
    const slice = (x, y, r) => g(`translate(${x} ${y}) rotate(${r})`,
      path('M-24 38 V4 C-24 -14 -10 -22 0 -22 C10 -22 24 -14 24 4 V38Z', DT) + path('M-24 38 V4 C-24 -14 -10 -22 0 -22 C10 -22 24 -14 24 4', 'none', 'stroke-width="3.4"') +
      dots([[-8, 0], [8, 6], [0, 20], [-12, 24], [12, 26], [4, -8], [-4, 12], [14, 12]], 1.5) + line('M-14 -6 q6 -3 12 0 M6 -2 q6 -3 12 1', 1.1));
    return shadow(100, 182, 88, 8) +
      path('M28 144 V108 C28 86 50 74 100 74 C150 74 172 86 172 108 V144Z', SV) +
      path('M28 108 C28 86 50 74 100 74 C150 74 172 86 172 108 C150 96 50 96 28 108Z', DT) +
      path('M60 90 Q100 76 140 90', 'none', 'stroke-width="2.4"') + line('M72 86 q12 6 30 -2 M112 84 q14 6 26 2', 1.1) +
      path('M28 144 H172 V152 H28Z', SVD) +
      slice(66, 148, -8) + slice(106, 152, 6) +
      path('M118 176 C138 184 178 172 186 138 C188 130 196 130 194 140 C186 182 140 198 116 186Z', SR) + line('M130 178 C150 178 172 164 182 146', 1.1) + path('M192 136 l4 -8', 'none', 'stroke-width="4"');
  };

  S['Tuna Salad'] = () =>
    shadow(100, 184, 84, 6) +
    path('M18 40 C48 12 110 14 152 36 C112 62 52 64 18 40Z', SH) +
    path('M152 36 L184 16 L174 36 L184 58Z', SHD) + path('M68 20 L84 4 L98 18', SVD) + path('M86 56 L92 66 L102 56', SVD) +
    path('M34 38 C66 26 110 26 142 36', 'none', 'stroke-width="1.2"') + circ(42, 36, 3, W, 'stroke-width="1.2"') + dots([[42, 36]], 1.1) +
    line('M106 27 v22 M114 29 v22 M122 31 v18 M130 33 v14', 1.1) +
    path('M34 118 V148 C34 164 166 164 166 148 V118Z', SH) + line('M34 130 C34 144 166 144 166 130', 1.2) +
    ell(100, 118, 66, 17, LT) + ell(100, 118, 58, 13, W, 'stroke-width="1.1"') +
    path('M44 116 C46 94 74 86 100 86 C128 86 154 94 156 116 C136 128 64 128 44 116Z', DT) +
    line('M56 108 q8 -6 14 0 M90 98 q8 -6 14 0 M124 108 q8 -6 14 0 M76 116 q8 -5 14 0 M108 118 q8 -5 14 0', 1.2) +
    path('M150 104 C178 104 186 84 170 74 C164 70 156 74 160 82', 'none', 'stroke-width="2.4"') + ell(168, 76, 8, 4, W, 'transform="rotate(-30 168 76)"') +
    g('translate(176 182) rotate(28)', line('M0 0 V-52', 3) + path('M-7 -52 V-70 M0 -52 V-74 M7 -52 V-70', 'none', 'stroke-width="2.2"') + path('M-7 -52 H7', 'none', 'stroke-width="2.4"')) +
    leaf(14, 160, -20, 1.2, SR);

  S['Gulab Jamun'] = () => {
    const ball = (x, y, r) => circ(x, y, r, SRD) + `<ellipse cx="${x - r * .35}" cy="${y - r * .4}" rx="${r * .32}" ry="${r * .2}" fill="#fff" transform="rotate(-30 ${x} ${y})"/>`;
    return shadow(100, 182, 80, 7) +
      bowl(100, 108, 68, 60) + ell(100, 108, 68, 13, W) + ell(100, 110, 60, 9, HA, 'stroke-width="1"') +
      ball(76, 90, 19) + ball(120, 88, 20) + ball(98, 70, 18) +
      path('M60 108 q10 6 20 0 M110 110 q12 6 22 0', 'none', 'stroke-width="1.2"') +
      ell(52, 150, 6, 3.5, SR) + ell(150, 146, 5, 3, SR, 'transform="rotate(30 150 146)"') +
      line('M40 36 q4 10 12 14 M48 30 q4 12 14 16 M56 28 q2 10 10 16', 1.3) +
      g('translate(158 52)', Array.from({ length: 5 }, (_, i) => path('M0 0 C6 -10 14 -10 14 -18 C6 -18 -2 -10 0 0Z', W, `transform="rotate(${i * 72})"`)).join('') + circ(0, 0, 3, DK));
  };

  S['Pesto Chicken'] = () =>
    shadow(104, 180, 86, 7) + ell(100, 142, 84, 30, W) + ell(100, 140, 62, 20, LT, 'stroke-width="1.2"') +
    path('M36 128 C30 100 62 78 100 80 C140 82 170 102 164 130 C158 154 120 160 90 158 C60 156 40 150 36 128Z', SR) +
    path('M62 98 L80 148 M84 90 L106 154 M108 88 L130 150 M132 94 L148 138', 'none', 'stroke="#141012" stroke-width="5" opacity=".9"') +
    line('M46 122 C80 114 124 114 158 124 M50 136 C84 128 124 128 152 138', 1.2) +
    path('M82 100 C74 94 78 82 92 84 C100 78 114 82 112 94 C122 98 116 112 104 110 C98 118 86 114 82 100Z', DT) +
    dots([[90, 96], [100, 92], [104, 102], [92, 106]], 1.1) +
    leaf(106, 78, -60, .55) + leaf(92, 76, -130, .55) + leaf(150, 96, -20, .5) +
    path('M122 118 l8 -4 l-2 10Z', W, 'stroke-width="1.2"') + path('M60 112 l8 -2 l-3 9Z', W, 'stroke-width="1.2"') + path('M140 130 l8 -3 l-3 9Z', W, 'stroke-width="1.2"');

  S['Masala Dosa'] = () => {
    const bowl = (x, y, content, extra = '') =>
      path(`M${x - 19} ${y} C${x - 19} ${y + 22} ${x + 19} ${y + 22} ${x + 19} ${y}Z`, W) + ell(x, y, 19, 6.5, W) + ell(x, y + 0.6, 15, 4.5, content, 'stroke-width="1"') + extra;
    const band = (x) => `<path d="M${x} -22 C${x + 7} -8 ${x + 7} 8 ${x} 22" fill="none" stroke="#686868" stroke-width="7" stroke-linecap="round"/>`;
    const dosa = g('translate(108 96) rotate(-24)',
      path('M-72 -22 C-30 -26 40 -20 74 -14 C82 -12 82 12 74 14 C40 20 -30 26 -72 22 C-80 8 -80 -8 -72 -22Z', '#b4b4b4') +
      [-52, -36, -20, -4, 12, 28, 44, 60].map(band).join('') +
      `<path d="M-72 -22 C-30 -26 40 -20 74 -14" fill="none" stroke="#141012" stroke-width="1.4"/>` +
      /* open end with the golden potato masala */
      ell(-72, 0, 10, 22, W) + ell(-72, 0, 8, 18, SR, 'stroke-width="1.2"') +
      circ(-72, -9, 5, SR, 'stroke-width="1"') + circ(-70, 1, 6, SR, 'stroke-width="1"') + circ(-72, 12, 5, SR, 'stroke-width="1"') +
      dots([[-74, -10], [-68, 0], [-74, 11], [-71, 5], [-70, -6]], 1.2));
    return ell(100, 130, 96, 52, LT) + ell(100, 128, 82, 43, LT, 'stroke-width="1.2"') +
      bowl(40, 82, W) + bowl(80, 68, W, ell(84, 68, 5, 2.5, DK, 'stroke-width="0.8"')) + bowl(124, 56, SRD) +
      dosa;
  };

  S['Chicken Satay'] = () => {
    const chunk = (x, y) => path(`M${x - 15} ${y} C${x - 15} ${y - 14} ${x + 15} ${y - 14} ${x + 15} ${y} C${x + 15} ${y + 14} ${x - 15} ${y + 14} ${x - 15} ${y}Z`, SR) + line(`M${x - 8} ${y - 8} l6 14 M${x + 2} ${y - 9} l6 14`, 1.4);
    const skewer = (x, y) => g(`translate(${x} ${y}) rotate(-16)`,
      line('M-96 0 H98', 3.6) + path('M98 0 l10 -1.5 l-10 -1.5', W, 'stroke-width="1.2"') +
      chunk(-62, 0) + chunk(-30, 0) + chunk(2, 0) + chunk(34, 0) + dots([[-60, -4], [-32, 3], [4, -3], [36, 4]], 1));
    return shadow(100, 184, 90, 6) + skewer(104, 56) + skewer(100, 94) + skewer(96, 132) +
      path('M118 148 C118 176 176 176 176 148Z', SHD) + ell(147, 148, 29, 9, W) + ell(147, 149, 22, 5, DT, 'stroke-width="1"') +
      circ(28, 168, 13, W) + circ(28, 168, 9, LT, 'stroke-width="1"') + dots([[25, 166], [31, 170]], 1) +
      circ(60, 176, 11, W) + circ(60, 176, 7, LT, 'stroke-width="1"') + dots([[58, 175], [63, 178]], 1) +
      g('translate(150 140) rotate(30)', ell(0, 0, 5, 3, SR));
  };

  S['Oatmeal'] = () => {
    const berry = (x, y) => circ(x, y, 7, SRD) + `<circle cx="${x}" cy="${y - 1}" r="2.2" fill="#fff" stroke="#141012" stroke-width="1"/>`;
    return shadow(100, 182, 80, 7) + steam(70, 70) + steam(108, 66) +
      bowl(100, 100, 74, 66) + ell(100, 100, 74, 14, W) +
      path('M32 100 C40 64 80 56 100 56 C124 56 160 66 168 100 C150 112 50 112 32 100Z', DT) +
      g('translate(92 82)', circ(0, 0, 11, W) + circ(0, 0, 3, SRD, 'stroke-width="1"')) + g('translate(116 90)', circ(0, 0, 11, W) + circ(0, 0, 3, SRD, 'stroke-width="1"')) +
      berry(66, 86) + berry(76, 94) + berry(140, 84) + berry(130, 74) + berry(60, 98) +
      path('M36 120 C60 136 140 136 164 120', 'none', 'stroke-width="1.2" stroke-dasharray="2 5"') +
      line('M170 32 C176 62 178 100 172 150', 2) +
      [[170, 46, 24], [174, 62, -26], [176, 78, 24], [176, 94, -24], [174, 110, 22]].map(([x, y, r]) => g(`translate(${x} ${y}) rotate(${r})`, ell(0, 8, 4, 11, W))).join('') +
      line('M24 44 L56 18') + path('M56 18 c10 -8 16 2 8 10 c-6 4 -12 0 -8 -10Z', MID);
  };

  S['Lobster Roll'] = () => {
    const meat = (x, y, r) => g(`translate(${x} ${y}) rotate(${r})`, path('M-14 0 C-14 -10 14 -10 14 0 C14 10 -14 10 -14 0Z', SR) + line('M-8 -4 q4 8 0 10 M0 -6 q4 10 0 12 M8 -4 q3 7 0 9', 1.1));
    return shadow(100, 182, 86, 7) +
      path('M24 118 C24 98 176 98 176 118 C176 142 158 152 100 152 C42 152 24 142 24 118Z', W) +
      path('M28 130 C40 146 160 146 172 130 C172 144 156 152 100 152 C44 152 28 144 28 130Z', DT) +
      line('M30 116 C44 108 156 108 170 116', 2.6) + line('M40 124 C60 130 140 130 160 124', 1.1) + dots([[44, 118], [70, 122], [100, 124], [132, 122], [158, 118]], 1.1) +
      meat(44, 100, -20) + meat(66, 92, 10) + meat(90, 88, -8) + meat(114, 88, 12) + meat(138, 92, -10) + meat(158, 100, 22) +
      path('M30 110 C30 96 170 96 170 110', 'none') +
      path('M26 120 C20 140 50 154 100 154', 'none', 'stroke-width="1" stroke-dasharray="2 5"') +
      line('M70 82 l-6 -26 M78 82 l0 -30 M130 82 l8 -26 M120 84 l4 -28', 1.2) +
      g('translate(26 170) rotate(-8) scale(1.1)', ell(0, 0, 24, 15, SR) + line('M-20 -6 q18 -8 38 0 M-18 6 q16 6 36 0', 1.1) +
        path('M18 -8 C38 -24 62 -18 72 -4 C58 -6 42 -4 24 4Z', SR) + path('M20 6 C40 6 58 12 68 24 C52 26 36 20 18 12Z', SR) + line('M30 -10 l4 6 M44 -12 l3 6 M32 12 l3 4 M46 15 l2 4', 1.1)) +
      lemonWedge(158, 176, 10, .8);
  };

  S.__fallback = () => shadow(100, 176, 70, 8) + circ(100, 110, 56, SR) + dots([[80, 90], [118, 96], [100, 130]], 2);

  window.SKETCHES = S;
})();
