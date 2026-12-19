// 짝꿍 찾기 동물 그림: 400x400 SVG, one animal each, in the 동물 퍼즐 style (thick outline, round eyes, rosy cheeks).
// Every animal has its own colour and outline so even small 8x8 cards are easy to tell apart.
(function (root) {
  'use strict';
  const OL = '#4A3A3A';
  const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<style>.o{stroke:${OL};stroke-width:6;stroke-linejoin:round;stroke-linecap:round}.t{stroke:${OL};stroke-width:5;fill:none;stroke-linecap:round;stroke-linejoin:round}</style>${body}</svg>`;

  const eyes = (cx, cy, gap, ry = 20) => [-1, 1].map(s =>
    `<ellipse cx="${cx + s * gap}" cy="${cy}" rx="${ry * 0.75}" ry="${ry}" fill="#2B2330"/>` +
    `<circle cx="${cx + s * gap + ry * 0.25}" cy="${cy - ry * 0.4}" r="${ry * 0.3}" fill="#fff"/>`).join('');
  const cheeks = (cx, cy, gap, col = '#FF8FA3') => [-1, 1].map(s => `<ellipse cx="${cx + s * gap}" cy="${cy}" rx="20" ry="12" fill="${col}" opacity=".55"/>`).join('');
  const smile = (cx, cy, w = 14) => `<path class="t" d="M${cx},${cy} q${-w * 0.8},${w * 1.1} ${-w * 1.7},${w * 0.3} M${cx},${cy} q${w * 0.8},${w * 1.1} ${w * 1.7},${w * 0.3}"/>`;
  const nose = (cx, cy, rx = 16, ry = 11, col = '#3A2A2E') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col}"/><ellipse cx="${cx - rx * 0.3}" cy="${cy - ry * 0.35}" rx="${rx * 0.3}" ry="${ry * 0.25}" fill="#fff" opacity=".6"/>`;
  const el = (cx, cy, rx, ry, fill, extra = '') => `<ellipse class="o" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const ci = (cx, cy, r, fill) => `<circle class="o" cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
  const pa = (d, fill) => `<path class="o" d="${d}" fill="${fill}"/>`;
  const whiskers = (cx, cy) => `<path class="t" stroke-width="3" d="M${cx - 50},${cy} h-55 M${cx - 50},${cy + 14} l-50,14 M${cx + 50},${cy} h55 M${cx + 50},${cy + 14} l50,14"/>`;
  const pair = (f) => f(-1) + f(1);

  const A = [];
  const add = (id, name, body) => A.push({ id, name, svg: wrap(body) });

  add('cat', '고양이', pa('M90,170 L100,50 L180,120Z', '#F6A04D') + pa('M310,170 L300,50 L220,120Z', '#F6A04D') +
    `<path d="M108,145 L112,82 L160,122Z M292,145 L288,82 L240,122Z" fill="#FFB3C0"/>` + el(200, 225, 150, 130, '#F6A04D') +
    `<path d="M180,105 l7,38 M200,100 v44 M220,105 l-7,38" stroke="#D9762A" stroke-width="10" stroke-linecap="round"/>` +
    `<ellipse cx="200" cy="280" rx="62" ry="42" fill="#FFE3C2"/>` + eyes(200, 215, 55) + cheeks(200, 270, 95) +
    `<path d="M187,252 h26 l-13,14Z" fill="#FF6F91" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>` + smile(200, 266) + whiskers(200, 265));

  add('dog', '강아지', el(200, 220, 135, 130, '#C98B4F') + pa('M85,120 C30,140 30,260 75,280 C105,260 110,170 110,130Z', '#7A4B2A') + pa('M315,120 C370,140 370,260 325,280 C295,260 290,170 290,130Z', '#7A4B2A') +
    `<ellipse cx="160" cy="190" rx="34" ry="30" fill="#7A4B2A" opacity=".5"/>` + el(200, 280, 70, 50, '#F3DCC0') + eyes(200, 200, 50) + nose(200, 258, 22, 15) +
    `<path class="o" d="M188,300 q12,40 24,0Z" fill="#FF7A8A"/>` + smile(200, 275, 18) + cheeks(200, 260, 95));

  add('bear', '곰', pair(s => ci(200 + s * 105, 105, 45, '#9A6234') + `<circle cx="${200 + s * 105}" cy="105" r="22" fill="#E8B887"/>`) + el(200, 225, 145, 135, '#9A6234') +
    el(200, 280, 68, 52, '#E8B887') + eyes(200, 205, 55) + nose(200, 262, 24, 16) + smile(200, 278, 16) + cheeks(200, 265, 100));

  add('rabbit', '토끼', pair(s => el(200 + s * 55, 95, 34, 90, '#F2F2F5', `transform="rotate(${s * 10} ${200 + s * 55} 95)"`) + `<ellipse cx="${200 + s * 55}" cy="100" rx="16" ry="65" fill="#FFB3C6" transform="rotate(${s * 10} ${200 + s * 55} 100)"/>`) +
    el(200, 250, 135, 120, '#F2F2F5') + eyes(200, 235, 52) + cheeks(200, 285, 90) +
    `<path d="M186,270 h28 l-14,13Z" fill="#FF7A9A" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>` + smile(200, 283, 14) +
    `<rect class="o" x="190" y="300" width="20" height="20" rx="4" fill="#fff" stroke-width="4"/>`);

  let mane = '';
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; mane += ci(200 + Math.cos(a) * 138, 210 + Math.sin(a) * 138, 48, '#D9822B'); }
  add('lion', '사자', mane + `<circle cx="200" cy="210" r="140" fill="#D9822B"/>` + pair(s => ci(200 + s * 80, 110, 28, '#F7C04A')) + el(200, 215, 120, 115, '#F7C04A') +
    el(200, 265, 55, 40, '#FFE7B0') + eyes(200, 195, 45) + nose(200, 248, 20, 13, '#7A3E1C') + smile(200, 262, 15) + cheeks(200, 250, 82));

  add('penguin', '펭귄', el(200, 215, 145, 150, '#2F3E5C') + pa('M200,150 C150,90 70,140 95,230 C110,300 170,330 200,330 C230,330 290,300 305,230 C330,140 250,90 200,150Z', '#fff') +
    eyes(200, 205, 50) + pa('M175,245 L225,245 L200,280Z', '#FFA62B') + cheeks(200, 255, 85));

  add('pig', '돼지', pa('M85,130 L95,55 L160,100Z', '#F7A8B8') + pa('M315,130 L305,55 L240,100Z', '#F7A8B8') + el(200, 220, 150, 135, '#F7A8B8') +
    eyes(200, 190, 60) + el(200, 255, 55, 38, '#F48AA0') + `<ellipse cx="182" cy="255" rx="9" ry="13" fill="#9C4A5E"/><ellipse cx="218" cy="255" rx="9" ry="13" fill="#9C4A5E"/>` +
    smile(200, 300, 12) + cheeks(200, 250, 105));

  add('elephant', '코끼리', pair(s => el(200 + s * 125, 200, 75, 100, '#9FB3C8') + `<ellipse cx="${200 + s * 125}" cy="200" rx="45" ry="68" fill="#F2B8C6"/>`) + el(200, 190, 110, 105, '#9FB3C8') +
    pa('M170,240 C170,300 160,340 130,360 C125,375 150,385 160,372 C200,345 230,300 230,240Z', '#9FB3C8') + eyes(200, 180, 45) + cheeks(200, 225, 80) +
    `<path class="t" d="M178,300 q15,-6 28,-2 M172,330 q15,-6 25,-6" stroke-width="3"/>`);

  add('fox', '여우', pa('M80,150 L95,40 L170,110Z', '#F07B2C') + pa('M320,150 L305,40 L230,110Z', '#F07B2C') + `<path d="M98,125 L104,68 L145,105Z M302,125 L296,68 L255,105Z" fill="#3A2A2E"/>` +
    pa('M60,180 C80,110 140,95 200,95 C260,95 320,110 340,180 C320,250 250,330 200,345 C150,330 80,250 60,180Z', '#F07B2C') +
    pa('M70,195 C110,215 160,230 200,345 C240,230 290,215 330,195 C300,270 250,330 200,345 C150,330 100,270 70,195Z', '#FFF5EA') +
    eyes(200, 195, 55, 18) + nose(200, 320, 16, 11) + cheeks(200, 245, 95));

  add('panda', '판다', pair(s => ci(200 + s * 110, 100, 45, '#2E2B30')) + el(200, 225, 150, 135, '#FAFAFA') +
    pair(s => `<ellipse cx="${200 + s * 55}" cy="210" rx="35" ry="45" fill="#2E2B30" transform="rotate(${s * -25} ${200 + s * 55} 210)"/>`) +
    pair(s => `<circle cx="${200 + s * 55}" cy="208" r="14" fill="#fff"/><circle cx="${200 + s * 55}" cy="210" r="8" fill="#2B2330"/>`) +
    nose(200, 262, 20, 13) + smile(200, 276, 14) + cheeks(200, 285, 95));

  add('koala', '코알라', pair(s => ci(200 + s * 125, 140, 65, '#A9AFB8') + `<circle cx="${200 + s * 125}" cy="140" r="38" fill="#F3C9D4"/>`) + el(200, 225, 130, 125, '#A9AFB8') +
    eyes(200, 200, 55, 17) + `<ellipse class="o" cx="200" cy="245" rx="32" ry="45" fill="#3A3238"/>` + smile(200, 300, 12) + cheeks(200, 275, 85));

  add('monkey', '원숭이', pair(s => ci(200 + s * 140, 210, 42, '#8B5A33') + `<circle cx="${200 + s * 140}" cy="210" r="24" fill="#F2C9A0"/>`) + el(200, 210, 135, 130, '#8B5A33') +
    pa('M200,180 C175,130 110,135 105,195 C95,240 120,300 200,320 C280,300 305,240 295,195 C290,135 225,130 200,180Z', '#F2C9A0') +
    eyes(200, 200, 42, 18) + `<circle cx="190" cy="250" r="5" fill="#3A2A2E"/><circle cx="210" cy="250" r="5" fill="#3A2A2E"/>` + smile(200, 270, 22) + cheeks(200, 265, 75));

  add('giraffe', '기린', pair(s => `<line x1="${200 + s * 40}" y1="95" x2="${200 + s * 48}" y2="45" stroke="${OL}" stroke-width="12" stroke-linecap="round"/>` + ci(200 + s * 48, 42, 16, '#B5651D')) +
    pair(s => el(200 + s * 105, 130, 45, 20, '#F7C948', `transform="rotate(${s * 20} ${200 + s * 105} 130)"`)) + el(200, 185, 100, 100, '#F7C948') + el(200, 290, 85, 75, '#F9DC8C') +
    `<circle cx="140" cy="140" r="17" fill="#C8792E"/><circle cx="262" cy="150" r="13" fill="#C8792E"/><circle cx="230" cy="105" r="10" fill="#C8792E"/>` +
    eyes(200, 185, 45, 18) + `<ellipse cx="175" cy="285" rx="8" ry="11" fill="#6B3F1D"/><ellipse cx="225" cy="285" rx="8" ry="11" fill="#6B3F1D"/>` + smile(200, 315, 16) + cheeks(200, 235, 80));

  let zs = '';
  for (const [x, y, r] of [[120, 150, 20], [280, 150, -20], [105, 200, 10], [295, 200, -10], [200, 100, 0]]) zs += `<path d="M${x - 25},${y} q25,-14 50,0" stroke="#2E2B30" stroke-width="14" fill="none" stroke-linecap="round" transform="rotate(${r} ${x} ${y})"/>`;
  add('zebra', '얼룩말', pa('M150,85 L170,20 L195,70 L210,15 L230,70 L255,25 L255,90Z', '#2E2B30') + pair(s => el(200 + s * 80, 85, 22, 45, '#F5F5F5', `transform="rotate(${s * 25} ${200 + s * 80} 85)"`)) +
    el(200, 180, 110, 110, '#F5F5F5') + zs + el(200, 295, 80, 70, '#5C5560') +
    eyes(200, 175, 50, 18) + `<ellipse cx="175" cy="290" rx="8" ry="11" fill="#1E1A20"/><ellipse cx="225" cy="290" rx="8" ry="11" fill="#1E1A20"/>` + cheeks(200, 225, 82));

  let ts = '';
  for (const [x, y, w, r] of [[200, 105, 34, 0], [178, 108, 24, -10], [222, 108, 24, 10], [88, 210, 40, 0], [92, 245, 34, 12], [312, 210, 40, 0], [308, 245, 34, -12]]) ts += `<path d="M${x - w / 2},${y} L${x + w / 2},${y}" stroke="#2E2B30" stroke-width="11" stroke-linecap="round" transform="rotate(${90 * (x === 200 || x === 178 || x === 222 ? 1 : 0) + r} ${x} ${y})"/>`;
  add('tiger', '호랑이', pair(s => ci(200 + s * 105, 105, 40, '#F7931E') + `<circle cx="${200 + s * 105}" cy="105" r="20" fill="#fff"/>`) + el(200, 225, 150, 130, '#F7931E') + ts +
    el(200, 280, 70, 48, '#FFF6E8') + eyes(200, 205, 55) + nose(200, 260, 20, 13) + smile(200, 275, 15) + cheeks(200, 265, 100));

  add('cow', '소', pair(s => pa(`M${200 + s * 80},95 C${200 + s * 100},55 ${200 + s * 125},50 ${200 + s * 135},40 C${200 + s * 140},70 ${200 + s * 120},100 ${200 + s * 100},112Z`, '#F3E2B3')) +
    pair(s => el(200 + s * 130, 150, 48, 24, '#fff', `transform="rotate(${s * 20} ${200 + s * 130} 150)"`)) + el(200, 190, 115, 110, '#fff') +
    pa('M240,95 C300,100 310,160 285,190 C255,200 235,160 240,95Z', '#2E2B30') + el(200, 290, 95, 65, '#F7B5C3') +
    `<ellipse cx="170" cy="290" rx="11" ry="15" fill="#9C4A5E"/><ellipse cx="230" cy="290" rx="11" ry="15" fill="#9C4A5E"/>` + eyes(200, 180, 50, 18) + cheeks(200, 225, 85));

  let wool = '';
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; wool += ci(200 + Math.cos(a) * 125, 205 + Math.sin(a) * 118, 50, '#FFFDF5'); }
  add('sheep', '양', wool + `<circle cx="200" cy="205" r="130" fill="#FFFDF5"/>` + pair(s => el(200 + s * 100, 200, 45, 20, '#5A4A48', `transform="rotate(${s * 25} ${200 + s * 100} 200)"`)) +
    el(200, 225, 75, 95, '#5A4A48') + ci(170, 135, 30, '#FFFDF5') + ci(230, 135, 30, '#FFFDF5') + ci(200, 125, 32, '#FFFDF5') +
    pair(s => `<circle cx="${200 + s * 32}" cy="215" r="13" fill="#fff"/><circle cx="${200 + s * 32}" cy="217" r="8" fill="#2B2330"/>`) +
    `<path d="M190,265 h20 l-10,10Z" fill="#FFB3C0"/>` + smile(200, 275, 10) + cheeks(200, 250, 50));

  add('horse', '말', pair(s => pa(`M${200 + s * 45},80 L${200 + s * 70},20 L${200 + s * 85},90Z`, '#A0603A')) + el(200, 180, 100, 115, '#A0603A') +
    pa('M150,80 C170,40 230,40 250,80 C235,90 225,130 200,140 C180,120 165,95 150,80Z', '#4A2C1C') + el(200, 300, 82, 70, '#C98B63') +
    `<ellipse cx="175" cy="300" rx="9" ry="13" fill="#4A2C1C"/><ellipse cx="225" cy="300" rx="9" ry="13" fill="#4A2C1C"/>` + eyes(200, 185, 50, 18) + smile(200, 335, 14) + cheeks(200, 230, 75));

  add('chicken', '닭', pa('M160,95 C150,55 180,45 190,70 C195,35 230,35 228,70 C245,45 275,60 255,100Z', '#E8323C') + el(200, 220, 130, 135, '#FFFFFF') +
    eyes(200, 195, 50) + pa('M175,230 L225,230 L200,265Z', '#FFB21E') + pa('M188,262 C180,300 220,300 212,262Z', '#E8323C') + cheeks(200, 245, 85));

  add('chick', '병아리', pa('M185,80 C175,50 195,45 200,75 C205,40 230,50 212,82Z', '#FFD43B') + pair(s => el(200 + s * 128, 250, 35, 55, '#FFC61A', `transform="rotate(${s * -25} ${200 + s * 128} 250)"`)) +
    el(200, 220, 135, 140, '#FFE14D') + eyes(200, 200, 48) + pa('M180,235 L220,235 L200,262Z', '#FF8A1E') + cheeks(200, 250, 85));

  add('duck', '오리', el(200, 200, 125, 125, '#FAFAFA') + pa('M128,250 C130,225 270,225 272,250 C272,285 220,300 200,300 C180,300 128,285 128,250Z', '#FF9A1E') +
    `<path class="t" d="M150,262 q50,14 100,0" stroke-width="4"/>` + eyes(200, 175, 50) + cheeks(200, 225, 95) + pa('M190,78 C185,55 200,50 205,72 C215,50 230,62 215,82Z', '#FAFAFA'));

  add('owl', '부엉이', pa('M90,120 L80,45 L150,95Z', '#8A5A3B') + pa('M310,120 L320,45 L250,95Z', '#8A5A3B') + el(200, 215, 140, 150, '#8A5A3B') +
    el(200, 285, 85, 75, '#E9C9A0') + `<path class="t" d="M160,270 q10,10 20,0 M190,270 q10,10 20,0 M220,270 q10,10 20,0 M175,300 q10,10 20,0 M205,300 q10,10 20,0" stroke-width="3"/>` +
    pair(s => ci(200 + s * 55, 175, 48, '#FFF8E7')) + eyes(200, 178, 55, 22) + pa('M188,205 L212,205 L200,232Z', '#FFA62B'));

  add('frog', '개구리', pair(s => ci(200 + s * 75, 125, 50, '#6CC24A') + `<circle cx="${200 + s * 75}" cy="125" r="30" fill="#fff"/>`) + el(200, 235, 155, 110, '#6CC24A') +
    eyes(200, 128, 75, 17) + `<path class="t" d="M110,245 q90,70 180,0"/>` + cheeks(200, 235, 115) + `<circle cx="188" cy="205" r="4" fill="${OL}"/><circle cx="212" cy="205" r="4" fill="${OL}"/>`);

  add('turtle', '거북', pair(s => el(200 + s * 105, 300, 30, 24, '#7BC96F')) + el(325, 200, 50, 45, '#7BC96F') + `<circle cx="338" cy="190" r="9" fill="#2B2330"/><circle cx="341" cy="187" r="3" fill="#fff"/>` +
    `<path class="t" d="M330,215 q12,8 24,-2" stroke-width="4"/>` + pa('M70,290 C70,150 140,110 200,110 C260,110 300,150 300,290Z', '#3E8E41') +
    `<path class="t" d="M160,170 h80 l25,50 l-25,50 h-80 l-25,-50Z M160,170 l-30,-35 M240,170 l30,-35 M135,220 h-60 M265,220 h40 M160,270 l-10,20 M240,270 l10,20" stroke="#A8D88A" stroke-width="6"/>` + pa('M60,290 L310,290 Q310,305 295,305 L75,305 Q60,305 60,290Z', '#7BC96F'));

  add('fish', '물고기', pa('M300,200 L380,130 L370,200 L380,270Z', '#3FA9F5') + pa('M40,200 C80,110 220,100 300,200 C220,300 80,290 40,200Z', '#FF9B42') +
    pa('M150,120 C170,80 220,90 230,130Z', '#3FA9F5') + `<path class="t" d="M170,170 q15,30 0,60 M210,165 q15,35 0,70 M250,175 q12,25 0,50" stroke-width="4" stroke="#D96B1C"/>` +
    `<circle cx="100" cy="185" r="16" fill="#2B2330"/><circle cx="105" cy="180" r="5" fill="#fff"/>` + `<path class="t" d="M60,215 q12,8 22,0" stroke-width="4"/>`);

  add('whale', '고래', `<path d="M140,95 C130,60 110,55 100,70 M140,95 C150,60 170,55 180,70 M140,95 V60" stroke="#6EC6FF" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    pa('M300,210 C330,160 370,150 385,165 C370,190 355,200 345,215 C360,230 375,250 380,275 C355,280 325,265 305,240Z', '#4A7FD4') +
    pa('M30,230 C30,140 120,110 200,120 C280,130 320,190 310,240 C300,300 220,320 140,315 C70,310 30,280 30,230Z', '#4A7FD4') +
    pa('M50,260 C100,300 220,305 295,262 C280,300 220,318 140,315 C90,312 60,290 50,260Z', '#CFE6FF') + eyes(120, 210, 1, 16) + smile(150, 248, 16) + cheeks(90, 240, 1));

  let legs = '';
  for (let i = 0; i < 6; i++) { const x = 85 + i * 46; legs += `<path d="M${x},240 C${x - 20},290 ${x + 20},320 ${x - 5},365" stroke="${OL}" stroke-width="40" fill="none" stroke-linecap="round"/><path d="M${x},240 C${x - 20},290 ${x + 20},320 ${x - 5},365" stroke="#C77DDB" stroke-width="28" fill="none" stroke-linecap="round"/>`; }
  add('octopus', '문어', legs + pa('M60,240 C50,110 130,50 200,50 C270,50 350,110 340,240Z', '#C77DDB') + eyes(200, 180, 50) + cheeks(200, 220, 95) + `<ellipse class="o" cx="200" cy="222" rx="14" ry="10" fill="#F09BD0"/>`);

  add('crab', '게', pair(s => `<path class="t" d="M${200 + s * 90},250 l${s * 60},30 l${s * 5},40 M${200 + s * 100},220 l${s * 70},10 l${s * 15},35" stroke-width="10"/>`) +
    pair(s => `<path class="t" d="M${200 + s * 90},190 L${200 + s * 125},120" stroke-width="10"/>` + pa(`M${200 + s * 125},120 C${200 + s * 100},70 ${200 + s * 140},40 ${200 + s * 165},70 L${200 + s * 140},95 L${200 + s * 175},100 C${200 + s * 170},130 ${200 + s * 140},140 ${200 + s * 125},120Z`, '#E84A3B')) +
    pair(s => `<line x1="${200 + s * 35}" y1="170" x2="${200 + s * 40}" y2="120" stroke="${OL}" stroke-width="7"/>` + ci(200 + s * 40, 115, 20, '#fff') + `<circle cx="${200 + s * 40}" cy="117" r="10" fill="#2B2330"/>`) +
    el(200, 230, 120, 80, '#E84A3B') + smile(200, 240, 18) + cheeks(200, 235, 70));

  add('mouse', '쥐', pair(s => ci(200 + s * 100, 120, 62, '#B8B8C4') + `<circle cx="${200 + s * 100}" cy="120" r="38" fill="#F7B8C8"/>`) +
    pa('M80,210 C80,150 140,130 200,130 C260,130 320,150 320,210 C320,260 240,320 200,330 C160,320 80,260 80,210Z', '#B8B8C4') +
    eyes(200, 205, 48, 18) + `<circle class="o" cx="200" cy="300" r="14" fill="#FF7A9A"/>` + whiskers(200, 285) + cheeks(200, 250, 85));

  add('squirrel', '다람쥐', pa('M290,360 C400,330 400,150 330,90 C300,60 260,90 290,140 C320,190 300,260 250,300Z', '#C8783A') +
    `<path class="t" d="M320,120 q30,60 0,150" stroke="#E7A56A" stroke-width="12"/>` + pair(s => pa(`M${185 + s * 60},120 L${185 + s * 75},55 L${185 + s * 95},130Z`, '#B9682E')) +
    el(185, 215, 115, 110, '#B9682E') + el(185, 260, 75, 55, '#F7DDB8') + eyes(185, 205, 45, 18) + nose(185, 245, 12, 8) + smile(185, 255, 12) + cheeks(185, 260, 80));

  add('hippo', '하마', pair(s => ci(200 + s * 90, 85, 25, '#9A8FC2')) + el(200, 165, 115, 95, '#9A8FC2') + el(200, 270, 150, 95, '#B3A9D6') +
    `<ellipse cx="160" cy="245" rx="12" ry="16" fill="#5C4F8A"/><ellipse cx="240" cy="245" rx="12" ry="16" fill="#5C4F8A"/>` +
    `<path class="t" d="M110,300 q90,40 180,0"/>` + `<rect class="o" x="140" y="300" width="22" height="24" rx="5" fill="#fff" stroke-width="4"/><rect class="o" x="238" y="300" width="22" height="24" rx="5" fill="#fff" stroke-width="4"/>` +
    eyes(200, 150, 50, 18) + cheeks(200, 200, 85));

  add('crocodile', '악어', pa('M30,200 C30,165 80,150 160,155 L370,170 C390,172 392,205 370,210 L160,225 C80,232 30,225 30,200Z', '#4FAF5A') +
    `<path d="M170,214 l12,16 l12,-16 l12,16 l12,-16 l12,16 l12,-16 l12,16 l12,-16 l12,16 l12,-16 l12,16 l12,-15" fill="#fff" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path class="t" d="M160,190 L372,190"/>` + pair(s => '') + ci(110, 145, 34, '#4FAF5A') + ci(175, 140, 34, '#4FAF5A') +
    `<circle cx="112" cy="142" r="14" fill="#2B2330"/><circle cx="177" cy="137" r="14" fill="#2B2330"/><circle cx="117" cy="137" r="5" fill="#fff"/><circle cx="182" cy="132" r="5" fill="#fff"/>` +
    `<circle cx="345" cy="180" r="6" fill="${OL}"/>` + pa('M60,240 C70,300 300,310 330,232 L160,240Z', '#7FCB76') +
    `<circle cx="80" cy="200" r="7" fill="#2F7A3A"/><circle cx="230" cy="175" r="6" fill="#2F7A3A"/>`);

  const MGART = { ANIMALS: A };
  root.MGART = MGART;
})(typeof window !== 'undefined' ? window : this);
