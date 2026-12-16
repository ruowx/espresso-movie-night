// Ticket artwork uses a 1110 × 600 drawing grid, printed at double resolution.
// Keep the serial independent of the guest's private response/edit identifier.
const fileName = 'تذكرة-ليلة-الفيلم.png';
const tau = Math.PI * 2;
const naskh = '"Noto Naskh Arabic", "Arabic Typesetting", Georgia, serif';
const sans = '"Noto Sans Arabic", Tahoma, sans-serif';

function render(c, { name, serial, title, venue, date, time }) {
  // Reprinting the same invitation keeps the fibres, wax and engraving identical.
  let seed = 1861;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const ink = '#122e26', garnet = '#702434', brass = '#8d5925', gold = '#ebc77d';
  function fill(p, color) {
    c.fillStyle = color;
    c.fill(typeof p === 'string' ? new Path2D(p) : p);
  }
  function line(p, color, width = 1) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(typeof p === 'string' ? new Path2D(p) : p);
  }
  function circle(x, y, r) {
    const p = new Path2D();
    p.arc(x, y, r, 0, tau);
    return p;
  }
  function gradient(g, ...colors) {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function star(x, y, r, color, points = 4) {
    const p = new Path2D();
    for (let i = 0; i < points * 2; i++) {
      const a = i * Math.PI / points, radius = i % 2 ? r * .23 : r;
      p.lineTo(x + radius * Math.cos(a), y + radius * Math.sin(a));
    }
    fill(p, color);
  }
  function rosette(x, y, r, color) {
    for (let i = 0; i < 9; i++) {
      const p = new Path2D();
      for (let j = 0; j <= 500; j++) {
        const a = j * tau / 500;
        const radius = r * (.70 + .22 * Math.cos(a * 18 + i * .27) + .08 * Math.cos(a * 6));
        p.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
      }
      line(p, color, .65);
    }
  }

  // Die-cut paper and the perforated cinema stub.
  const paper = new Path2D();
  if (paper.roundRect) paper.roundRect(8, 8, 1094, 584, 8);
  else paper.rect(8, 8, 1094, 584);
  for (const [x, y] of [[8, 300], [1102, 300], [810, 8], [810, 592]]) {
    paper.addPath(circle(x, y, 16));
  }
  c.save();
  c.beginPath();
  c.rect(8, 8, 1094, 584);
  c.clip();
  c.clip(paper, 'evenodd');
  // Soft tonal shifts need less resolution than print, ink or gold leaf.
  const base = document.createElement('canvas');
  base.width = 405;
  base.height = 300;
  const bg = base.getContext('2d');
  if (!bg) throw new Error('تعذّر إنشاء التذكرة.');
  bg.scale(.5,.5);
  const parchment = gradient(bg.createRadialGradient(405, 284, 70, 405, 284, 522),
    '#fff2cc', '#f8e6be', '#efd5a4', '#c5995d');
  bg.fillStyle = parchment;
  bg.fillRect(0, 0, 810, 600);
  // Dim water marks and pencil-thin engraved foliate corners.
  for (let i = 0; i < 360; i++) {
    const x = random() * 810, y = random() * 600, r = random() ** 3 * 85 + 3;
    bg.fillStyle = gradient(bg.createRadialGradient(x, y, 0, x, y, r), '#9458210c', '#a6602000');
    bg.fill(circle(x,y,r));
  }
  c.drawImage(base, 0, 0, 810, 600);
  for (const x of [39, 770]) for (const y of [40, 560]) rosette(x, y, 144, '#9a682438');
  for (const x of [28, 782]) rosette(x, 300, 90, '#915f3044');
  rosette(405, 270, 214, '#bf802116');

  function frame(x, width, color) {
    c.save();
    c.translate(x, 0);
    for (const [inset, weight] of [[16, 1], [21, 3], [28, .9]]) {
      const a = inset, b = width - inset, d = 600 - inset, r = 19;
      const p = new Path2D();
      p.moveTo(a, a + r);
      p.arc(a, a, r, tau/4, 0, true);
      p.lineTo(b - r, a);
      p.arc(b, a, r, tau/2, tau/4, true);
      p.lineTo(b, d - r);
      p.arc(b, d, r, -tau/4, -tau/2, true);
      p.lineTo(a + r, d);
      p.arc(a, d, r, 0, -tau/4, true);
      p.closePath();
      line(p, color, weight);
    }
    for (const left of [true,false]) for (const top of [true,false]) {
      c.save();
      c.translate(left ? 0 : width, top ? 0 : 600);
      c.scale(left ? 1 : -1, top ? 1 : -1);
      star(48, 48, 13, color, 8);
      line('M104 34 Q85 35 72 46 Q62 55 67 60 C77 69 81 53 73 56 M34 104 Q35 85 46 72 Q55 62 60 67 C69 77 53 81 56 73 M106 37 Q78 32 55 39 Q32 33 39 55 Q32 78 37 106', color, 1.35);
      fill('M38 112 Q30 82 43 83 Q43 92 38 112 M112 38 Q82 30 83 43 Q92 43 112 38 M53 53 Q73 42 87 40 Q64 56 53 53 M53 53 Q42 73 40 87 Q56 64 53 53', color);
      c.restore();
    }
    c.restore();
  }
  const foil = gradient(c.createLinearGradient(0,0,755,525), '#714417', '#b2823d', '#70431a', '#b7853d', '#704118');
  frame(6, 806, foil);
  // Night sky, gilded celestial rings, turrets and their reflection.
  c.save();
  c.translate(810, 0);
  c.beginPath();
  c.rect(0, 0, 300, 600);
  c.clip();
  bg.fillStyle = gradient(bg.createRadialGradient(138,246,20,145,244,326), '#355246', '#16352e','#071e1b');
  bg.fillRect(0,0,302,600);
  c.drawImage(base, 0,0,150,300, 0,0,300,600);
  for (let i = 0; i < 210; i++) {
    const x = 33 + random()*230, y = 42 + 414*random();
    if (i % 14) fill(circle(x, y, .25 + random()*.94), '#f2ce87bc');
    else star(x, y, 2 + 6 * random(), gold);
  }
  c.save();
  c.beginPath();
  c.rect(30,40,235,520);
  c.clip();
  const moon = circle(139,212,72);
  fill(moon, gradient(c.createLinearGradient(90,135,186,289), '#f8dda0', '#c59750','#836133'));
  for (const r of [76, 81, 103, 109, 141]) line(circle(139,212,r), '#efc174bc', .8);
  c.save();
  c.translate(139,212);
  for (let i=0; i<144; i++) {
    line(i % 6 ? 'M0 81 V88' : 'M0 81 V102', '#ffd48ba3', .9);
    c.rotate(tau/144);
  }
  c.restore();
  fill(circle(154, 209, 66), '#19372e');
  star(148, 71, 29, gold);
  star(190, 172, 13, gold);
  star(156, 196, 5, gold);
  line('M24 271 L47 255 L81 274 L170 218 L212 251 L268 201 M18 288 L80 305 L215 251 L268 237', '#d7b97991');
  function tower(x, y, w, roof) {
    c.save();
    c.translate(x, y);
    const h = 376-y, l = -w/2, r = w/2;
    const outline = new Path2D();
    outline.rect(l, 0, w, h);
    outline.rect(l-2, -4, w+4, 6);
    fill(outline, '#10261f');
    line(outline, gold, 1.25);
    for (let i=6; i<h; i+=4) line(`M${l+1} ${i} l${w*.34} -3`, '#c49c5e', .7);
    for (let i=10; i<h-10; i+=23) {
      const windows = w > 30 ? 3 : 2;
      for (let j=1; j<=windows; j++) {
        const cx = l+j*w/(windows+1);
        const p = `M${cx-1.6} ${i+10} v-8 l1.6 -3 1.6 3 v8Z`;
        fill(p, random() > .55 ? '#fee1a3' : '#6e6b42');
      }
    }
    const spire = `M${l-5} -4 Q${l+4} -13 0 ${-roof} Q${r-4} -13 ${r+5} -4 Z`;
    fill(spire, '#0b211c');
    line(spire, gold, 1.35);
    line(`M0 ${-roof-10} V-4 M0 ${-roof} L${l/2} -4`, '#edd397', .8);
    fill(circle(0, -roof-6, 2), gold);
    c.restore();
  }
  tower(200, 293, 34, 58);
  tower(181, 244, 21, 60);
  tower(133, 220, 38, 101);
  tower(103, 258, 25, 65);
  tower(74, 310, 24, 65);
  tower(151, 285, 42, 75);
  tower(229, 328, 22, 50);
  tower(115, 333, 28, 58);
  const island = 'M26 404 L62 368 90 357 117 369 138 343 173 349 207 366 232 362 267 378 V431 H26 Z';
  fill(island, '#0b211c');
  line(island, gold, 1.55);
  for (let i = 0; i<72; i++) {
    const x = 54+random()*194, y = 381+random()*42;
    line(`M${x} ${y}l-16 6`, '#c3925566', .9);
  }
  for (let i=0; i<180; i++) {
    const x = 37+random()*190, y = 435+random()**2*91;
    line(`M${x} ${y}h${random()*36}`, '#f6c26a89', .5+random());
  }
  star(149, 532, 19, gold, 8);
  c.restore();
  frame(-2, 296, gradient(c.createLinearGradient(0,0,220,590), '#9f753e', '#ffdb8b', '#a87b40', '#e6bc70'));
  c.restore();
  c.setLineDash([3,7]);
  c.lineCap = 'round';
  line('M810 30 V570', '#3b241c', 3);
  c.setLineDash([]);

  // Personalisation. Place by ink bounds so Arabic ascenders and descenders
  // stay centred even when a device only has fallback fonts.
  c.direction = 'rtl';
  c.textAlign = 'center';
  function label(value, y, size, weight, face, color, width, maxHeight = size) {
    c.font = `${weight} ${size}px ${face}`;
    const first = c.measureText(value);
    const ratio = Math.min(1, width / first.width, maxHeight / (first.actualBoundingBoxAscent + first.actualBoundingBoxDescent));
    c.font = `${weight} ${size * ratio}px ${face}`;
    const m = c.measureText(value);
    c.fillStyle = color;
    c.fillText(value, 409, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent)/2, width);
  }
  function flourish(y, gap, length) {
    for (const side of [-1, 1]) {
      c.save();
      c.translate(409 + side*gap, y);
      c.scale(side,1);
      star(0, 0, 8, brass);
      line(`M13 0 H${length} M20 4 H${length-8}`, foil, 1.2);
      fill(circle(length+4,0,2.5), brass);
      c.restore();
    }
  }
  flourish(76, 111, 141);
  label('تذكرة دخول', 76, 28, 600, sans, garnet, 182, 32);
  label(title, 153, 91, 700, naskh, ink, 620, 97);
  flourish(223, 24, 154);
  star(409,223,13,brass,8);
  const guest = name.trim().replace(/\s+/g,' ');
  c.font = `700 42px ${naskh}`;
  if (c.measureText(guest).width > 595) {
    // Split at a nearby word boundary or a grapheme boundary in unbroken names.
    const chars = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('ar').segment(guest), item => item.segment)
      : Array.from(guest);
    const mid = Math.floor(chars.length/2);
    let split = mid;
    for (let j=0; j<mid*.3; j++) {
      if (chars[mid-j] === ' ') { split = mid-j; break; }
      if (chars[mid+j] === ' ') { split = mid+j; break; }
    }
    label(chars.slice(0,split).join('').trim(), 266, 41, 700, naskh, garnet, 595, 44);
    label(chars.slice(split).join('').trim(), 315, 41, 700, naskh, garnet, 595, 44);
  } else {
    label(guest, 288, 64, 700, naskh, garnet, 595, 76);
  }
  line('M196 348 Q409 352 622 348', '#a46c3ea3');
  label(venue, 391, 43, 700, naskh, ink, 568, 49);
  label(date, 451, 32, 600, sans, ink, 604, 39);
  label(time, 496, 26, 400, sans, ink, 604, 34);
  c.direction = 'ltr';
  const number = String(serial || '').trim();
  if (number) {
    const gap = Math.min(228, 40+number.length*8);
    flourish(545, gap+9, 285-gap);
    label('Nº  ' + number, 545, 23, 700, '"Courier New", monospace', garnet, gap*2, 24);
  }

  // Stamped wax with hand-poured edge and an inset coffee cup & crescent.
  c.save();
  c.translate(810, 420);
  c.rotate(-.14);
  const wax = new Path2D();
  for (let i=0; i<=240; i++) {
    const a = tau*i/240, r = 74 + 3*Math.sin(a*7) + 2*Math.sin(a*5) + 1.6*Math.cos(a*13);
    wax.lineTo(r*Math.cos(a), r*Math.sin(a));
  }
  wax.closePath();
  c.shadowColor = '#1903009c';
  c.shadowOffsetY = 12;
  c.shadowBlur = 17;
  fill(wax, gradient(c.createLinearGradient(-45,-69,42,71), '#f79067','#9a1828','#5c0a1b','#921721','#33080e'));
  c.shadowBlur = c.shadowOffsetY = 0;
  line(wax,'#530819',1.9);
  const waxEdge = gradient(c.createLinearGradient(-22,-68,17,66), '#f59775','#6b0a1a','#b73135','#410815','#ff9174');
  line(circle(0,0,65), waxEdge, 7);
  fill(circle(0,0,60), gradient(c.createRadialGradient(2,21,3,0,0,64), '#bb3030','#871225','#530815'));
  line(circle(0,0,56), waxEdge, 3);
  for (let i=0; i<54; i++) fill(circle(50*Math.cos(i*tau/54),50*Math.sin(i*tau/54),1.28), '#ebb67c');
  const stamp = gradient(c.createLinearGradient(-33,-38,26,44), '#ffedac','#c78d42','#ffe2a1','#b17c32');
  c.shadowColor = '#3a0610';
  c.shadowOffsetY = 4;
  fill('M-25 2 H21 Q18 25 -2 25 Q-22 24 -25 2 M-26 28 Q0 31 24 28 Q18 35 -1 35 T-26 28', stamp);
  line('M18 6 C36 -4 36 18 15 18', stamp, 4);
  fill('M-2 -38 C-24 -26 -10 -5 10 -11 C-14 5 -35 -31 -2 -38', stamp);
  star(9,-26,11,stamp);
  star(30,-10,5,stamp);
  star(-32,-6,5,stamp);
  c.restore();
  // Print grain is deliberately subtle so it survives downsampling without
  // impairing the fine type or inflating the PNG with full-colour noise.
  base.width = base.height = 192;
  for (let i=0; i<1300; i++) {
    bg.fillStyle = random()<.5 ? '#fff8dc13' : '#3e240f12';
    bg.fillRect(Math.floor(random()*192), Math.floor(random()*192), i%30 ? 1 : 3, 1);
  }
  c.imageSmoothingEnabled = false;
  c.fillStyle = c.createPattern(base, 'repeat');
  c.fillRect(0,0,1110,600);
  c.restore();
  base.width = base.height = 0;
}

export async function createTicket(details) {
  if (document.fonts) {
    await Promise.allSettled([`700 48px ${naskh}`, `600 32px ${sans}`, `400 26px ${sans}`]
      .map(font => document.fonts.load(font, 'تذكرة دخول')));
  }
  const canvas = document.createElement('canvas');
  canvas.width = 2220;
  canvas.height = 1200;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('تعذّر إنشاء التذكرة.');
  try {
    c.scale(2,2);
    render(c, details);
    return await new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('تعذّر حفظ التذكرة.')), 'image/png');
    });
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export function downloadTicket(blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function shareTicket(blob) {
  // Called directly by a click handler so transient user activation is intact.
  if (navigator.share && navigator.canShare && typeof File === 'function') {
    try {
      const files = [new File([blob], fileName, { type: 'image/png' })];
      if (navigator.canShare({ files })) {
        await navigator.share({ files, title: 'تذكرة ليلة الفيلم' });
        return 'shared';
      }
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
    }
  }
  downloadTicket(blob);
  return 'downloaded';
}
