const digits = new Intl.NumberFormat('ar-IQ-u-nu-arab', {
  minimumIntegerDigits: 2, useGrouping: false
});
const baghdad = new Intl.DateTimeFormat('en-GB-u-nu-latn', {
  timeZone: 'Asia/Baghdad', year: 'numeric', month: 'numeric', day: 'numeric',
  hourCycle: 'h23', hour: 'numeric', minute: 'numeric', second: 'numeric'
});

// Resolve the civil date in the venue's timezone regardless of the visitor's
// computer timezone. This is only the start of the DAY, never a screening time.
function midnight(isoDate) {
  const intended = Date.parse(isoDate + 'T00:00:00Z');
  if (!Number.isFinite(intended)) return NaN;
  let instant = intended;
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(baghdad.formatToParts(instant).map(p => [p.type, +p.value]));
    const wall = Date.UTC(parts.year, parts.month-1, parts.day, parts.hour, parts.minute, parts.second);
    instant += intended - wall;
  }
  return instant;
}

function mechanism() {
  const marks = Array.from({length:60}, (_, i) => i%5 === 0
    ? `<path transform="rotate(${i*6})" d="M0 -294l4 10-4 10-4-10Z" fill="#ffde95"/>`
    : `<path transform="rotate(${i*6})" d="M0 -292v9" stroke="#e3af63" stroke-width="1.7"/>`
  ).join('');
  const sparks = Array.from({length:10}, (_,i) =>
    `<path transform="rotate(${i*36}) translate(0 -${i%2 ? 292 : 263}) scale(${i%3 ? .42 : .72})"
       d="M0 -14Q1 -1 11 0Q1 1 0 14Q-1 1 -11 0Q-1 -1 0 -14" fill="#fff2af"/>`
  ).join('');
  const medallions = Array.from({length:12}, (_,i) =>
    `<g transform="rotate(${i*30}) translate(0 -383)">
      <circle r="58" fill="#0f201b" stroke="#ad7d3f" stroke-width="4"/>
      <circle r="49" stroke="#f9c787" stroke-dasharray="2 6" stroke-width="3"/>
      <path d="M0 -42L7 -9 29 -29 9 -7 42 0 9 7 29 29 7 9 0 42 -7 9 -29 29 -9 7 -42 0 -9 -7 -29 -29 -7 -9Z" fill="#deaf63"/>
      <circle r="10" fill="#691825" stroke="#ffe5a0" stroke-width="3"/>
      <path d="M-58 0Q-88 -10 -92 -40Q-66 -30 -58 0 M58 0Q88 -10 92 -40Q66 -30 58 0 M-58 0Q-88 10 -92 40Q-66 30 -58 0 M58 0Q88 10 92 40Q66 30 58 0" fill="#a88040"/>
    </g>`
  ).join('');
  // All paths share the optical centre of the green dial in clock.webp.
  return `<svg class="dial" aria-hidden="true" viewBox="0 0 960 960" fill="none">
    <defs>
      <linearGradient id="clock-comet" gradientUnits="userSpaceOnUse" x1="-168" y1="0" x2="0" y2="0">
        <stop stop-color="#f7bc55" stop-opacity="0"/><stop offset="1" stop-color="#ffe5a0"/>
      </linearGradient>
      <radialGradient id="clock-glow">
        <stop stop-color="#fffbd8"/><stop offset=".18" stop-color="#ffda8f"/>
        <stop offset=".48" stop-color="#ffa220" stop-opacity=".48"/>
        <stop offset="1" stop-color="#ff7b10" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="dial-rim" transform="translate(478 474)">
      <circle r="449" stroke="#c19349" stroke-width="4"/>
      <circle r="438" stroke="#edb85e" stroke-width="8" stroke-dasharray="2 9"/>
      <circle r="330" stroke="#edb85e" stroke-width="10" stroke-dasharray="2 8"/>
      ${medallions}
    </g>
    <g transform="translate(475 466)">
      <circle r="297" stroke="#f1c976" stroke-opacity=".66" stroke-width="1.4"/>
      <circle r="280" stroke="#ca903d" stroke-opacity=".65"/>
      <circle r="267" stroke="#eac686" stroke-opacity=".33" stroke-dasharray="2 5"/>
      <g class="dial-minutes">${marks}</g>
      <g class="dial-sparks">${sparks}</g>
      <g class="dial-seconds">
        <path d="M-168 -224A280 280 0 0 1 0 -280" stroke="url(#clock-comet)" stroke-width="4"/>
        <circle r="33" cy="-280" fill="url(#clock-glow)"/>
        <path fill="#fffbe1" d="M0 -304Q2 -282 17 -280Q2 -278 0 -256Q-2 -278 -17 -280Q-2 -282 0 -304"/>
      </g>
      <g class="dial-filigree">
        <path stroke="#c3964c" stroke-width="1.5" d="M-199 0H-54L-44 -4H-29L-22 0H-10M199 0H54L44 -4H29L22 0H10"/>
        <path fill="#fada94" d="M-208 0l7 -4 7 4-7 4ZM208 0l-7 -4-7 4 7 4ZM0 -18Q2 -2 18 0Q2 2 0 18Q-2 2 -18 0Q-2 -2 0 -18"/>
        <path fill="#e5bd76" d="M0 215l5 10-5 10-5-10ZM-13 225q-5 -6 -12 0q7 6 12 0M13 225q5 -6 12 0q-7 6 -12 0"/>
      </g>
      <g class="dial-moon" transform="translate(0 -122)">
        <circle r="80" fill="url(#clock-glow)" opacity=".36"/>
        <path fill="#ffdb8b" d="M8 -59A53 53 0 1 0 53 31A49 49 0 1 1 8 -59Z M27 -42Q29 -19 46 -18Q29 -17 27 6Q25 -17 8 -18Q25 -19 27 -42"/>
      </g>
    </g>
  </svg>`;
}

export function mountClock(element, event) {
  const hasTime = /(?:Z|[+-]\d\d:\d\d)$/.test(event.startsAt) && Number.isFinite(Date.parse(event.startsAt));
  const target = hasTime ? Date.parse(event.startsAt) : midnight(event.date);
  const nextDay = !hasTime && Number.isFinite(target)
    ? midnight(new Date(Date.parse(event.date + 'T00:00:00Z') + 86400000).toISOString().slice(0,10)) : NaN;
  const face = document.createElement('div');
  face.className = 'timepiece';
  face.dir = 'rtl';
  face.innerHTML = `
    <img class="dial-case" src="./c.webp" alt="" width="1254" height="1254">
    ${mechanism()}
    <div class="dial-reading" role="timer" aria-live="off">
      <span class="dial-limit">${hasTime ? 'حتى موعد العرض' : 'حتى بداية يوم العرض'}</span>
      <span class="dial-days"><b></b><span>يوم</span></span>
      <span class="dial-units" dir="ltr">
        <span><b></b>ساعة</span><span><b></b>دقيقة</span><span><b></b>ثانية</span>
      </span>
      <span class="dial-zone">بتوقيت بغداد</span>
    </div>
    <div class="dial-arrival" role="status"></div>`;
  const image = face.querySelector('img');
  image.onerror = () => {
    image.hidden = true;
    face.classList.add('without-art');
  };
  element.replaceChildren(face);

  const reading = face.querySelector('.dial-reading');
  const arrival = face.querySelector('.dial-arrival');
  const values = face.querySelectorAll('.dial-reading b');
  const dayLabel = face.querySelector('.dial-days span');
  let timeout;
  function update() {
    clearTimeout(timeout);
    if (document.hidden) return;
    const now = Date.now();
    const remaining = Math.ceil((target - now)/1000);
    reading.hidden = !(remaining > 0);
    if (reading.hidden) {
      face.classList.add('arrived');
      const today = now < nextDay;
      arrival.textContent = !Number.isFinite(target) ? 'الموعد يُحدّد لاحقًا' :
        hasTime ? 'وصل موعد العرض' : today ? 'ليلة الفيلم اليوم' : 'مرّ يوم العرض';
      if (today) timeout = setTimeout(update, nextDay - now + 10);
      return;
    }
    if (face.classList.contains('arrived')) {
      face.classList.remove('arrived');
      arrival.textContent = '';
    }
    const days = Math.floor(remaining/86400);
    const fields = [days, Math.floor(remaining/3600)%24, Math.floor(remaining/60)%60, remaining%60];
    fields.forEach((field, i) => {
      const text = digits.format(field);
      if (values[i].textContent !== text) values[i].textContent = text;
    });
    const unit = days >= 3 && days <= 10 ? 'أيام' : days === 2 ? 'يومان' : 'يوم';
    if (dayLabel.textContent !== unit) dayLabel.textContent = unit;
    timeout = setTimeout(update, (target - now)%1000 + 10);
  }
  function resync() {
    face.classList.toggle('resting', document.hidden);
    if (!document.hidden) {
      // CSS animates between second boundaries. Re-align the sweep when the tab resumes.
      const phase = ((Date.now() - (target || 0)) % 60000 + 60000) % 60000;
      face.style.setProperty('--second-delay', -phase + 'ms');
    }
    update();
  }
  document.addEventListener('visibilitychange', resync);
  window.addEventListener('pageshow', resync);
  resync();
  return () => {
    clearTimeout(timeout);
    document.removeEventListener('visibilitychange', resync);
    window.removeEventListener('pageshow', resync);
    image.onerror = null;
    face.remove();
  };
}
