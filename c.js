// Positions are percentages measured from the left edge of the frame.
// [landscape x/y, portrait x/y, apparent size, remaining wax, tilt]
const candles = [
  [ 5.7, 46,  4.5, 27, 1.00, 234,  2],
  [13.1, 33, 12.4, 17,  .62, 289, -3],
  [19.4, 25, 23.8, 11,  .38, 244,  3],
  [ 8.4, 22,  5.9, 63,  .54, 261,  1],
  [17.9, 45,  3.9, 43,  .42, 314, -2],
  [ 2.6, 19,  6.1, 80, 1.32, 212, -4],
  [95.2, 42, 94.8, 24, 1.06, 252, -3],
  [89.3, 27, 87.5, 15,  .58, 270,  2],
  [83.8, 38, 96.1, 57,  .73, 238, -1],
  [80.8, 24, 77.9, 12,  .37, 302,  2],
  [93.6, 18, 95.4, 38,  .45, 280, -3],
  [97.2, 57, 94.5, 74, 1.25, 226,  1],
];

// Sculpt individual pools and rivulets rather than repeating a single silhouette.
function wax(index, height) {
  const id = 'candle-wax-' + index;
  const variation = n => .5 + .5 * Math.cos(index * 3.56 + n * 8.91);
  const rim = 4 + Math.round(variation(1) * 7);
  let drips = '';
  for (let i = 0; i < 5; i++) {
    const x = 3 + i * 19 + Math.round(variation(i) * 4);
    const y = Math.round(12 + (.11 + variation(i + 4) ** 2 * .47) * height);
    const w = Math.round(5 + 9 * variation(i + 9));
    const path = `M${x-3},13 Q${x+3},24 ${x+1},${y-12}
      C${x-4},${y+11} ${x+w+5},${y+9} ${x+w},${y-14}
      Q${x+w-3},26 ${x+w+4},15 Z`;
    drips += `<path d="${path}" transform="translate(2 4)" fill="#652309" opacity=".35"/>
      <path d="${path}" fill="url(#${id}-drip)" opacity=".94"/>
      <path d="M${x+2} 24 l1 ${y-38}" stroke="#fff0bc" stroke-width="1.4" opacity=".6"/>`;
  }
  return `<svg viewBox="-4 -24 108 ${height+36}" xmlns="http://www.w3.org/2000/svg" focusable="false">
    <defs>
      <linearGradient id="${id}-wax">
        <stop stop-color="#a65a23"/><stop offset=".06" stop-color="#efb664"/>
        <stop offset=".21" stop-color="#d08b43"/><stop offset=".58" stop-color="#995023"/>
        <stop offset=".85" stop-color="#ac642c"/><stop offset=".97" stop-color="#efac54"/>
        <stop offset="1" stop-color="#69330d"/>
      </linearGradient>
      <linearGradient id="${id}-drip">
        <stop stop-color="#b87139"/><stop offset=".3" stop-color="#f7ce83"/>
        <stop offset=".62" stop-color="#d99247"/><stop offset="1" stop-color="#914715"/>
      </linearGradient>
      <linearGradient id="${id}-light" x2="0" y2="1">
        <stop stop-color="#ffffea"/><stop offset=".07" stop-color="#ffe896" stop-opacity=".96"/>
        <stop offset=".21" stop-color="#ff9d21" stop-opacity=".63"/>
        <stop offset=".58" stop-color="#ff9c20" stop-opacity=".04"/>
        <stop offset="1" stop-color="#542006" stop-opacity=".46"/>
      </linearGradient>
      <path id="${id}-body" d="M1 ${rim} Q14 -1 35 6 T71 7 Q95 1 99 10 L99 ${height-4}
        Q100 ${height+9} 72 ${height+6} T24 ${height+7} Q1 ${height+5} 1 ${height-3} Z"/>
    </defs>
    <path d="M50 17 Q53 -1 46 -16" fill="none" stroke="#42200d" stroke-width="5"/>
    <path d="M47 -12 L46 -15" stroke="#ff8e15" stroke-width="4"/>
    <use href="#${id}-body" fill="url(#${id}-wax)"/>
    ${drips}
    <use href="#${id}-body" fill="url(#${id}-light)"/>
    <path d="M1 ${rim} Q14 -1 35 6 T71 7 Q95 1 99 10 Q95 24 45 20 T1 ${rim}" fill="#fffad1"/>
    <ellipse cx="50" cy="${height}" rx="48" ry="8" fill="#78380f" stroke="#ffd18a" stroke-width="2"/>
    <path d="M6 ${height-3} q15 -7 66 -5" fill="none" stroke="#ac6533" stroke-width="3"/>
  </svg>`;
}

export function lightCandles(element) {
  const fragment = document.createDocumentFragment();
  element.setAttribute('aria-hidden', 'true');
  candles.forEach(([x,y,px,py,size,height,tilt], index) => {
    const node = document.createElement('span');
    node.className = size > 1.1 ? 'near' : size < .5 ? 'far' : '';
    node.style.cssText = `--x:${x}%;--y:${y}%;--px:${px}%;--py:${py}%;--size:${size};
      --lean:${tilt}deg;--drift:${7.9 + index % 5 * .77}s;--phase:${-.87 * index}s;
      --flicker:${1.67 + (index % 4) * .097}s`;
    node.innerHTML = `<i>${wax(index, height)}<b></b></i>`;
    fragment.append(node);
  });
  const nodes = [...fragment.childNodes];
  element.replaceChildren(fragment);
  const pause = () => element.classList.toggle('asleep', document.hidden);
  pause();
  document.addEventListener('visibilitychange', pause);
  return () => {
    document.removeEventListener('visibilitychange', pause);
    for (const node of nodes) node.remove();
  };
}
