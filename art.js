// Original placeholder pictures, drawn as vector scenes. Swap any `art` value for a photo's address.
const W = 760;
const H = 1000;

const stops = (colors) => colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('');
const sky = (...colors) => `<linearGradient id="sky" x2="0" y2="1">${stops(colors)}</linearGradient><rect width="${W}" height="${H}" fill="url(#sky)"/>`;
const glow = (id, ...colors) => `<radialGradient id="${id}">${colors.map(([c, o], i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</radialGradient>`;
const soft = '<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26"/></filter><filter id="mist" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>';
const film = '<filter id="film"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0"/></filter><rect width="760" height="1000" filter="url(#film)" opacity=".13" style="mix-blend-mode:overlay"/>';

function ridge(y, amp, waves, phase, fill, extra = '') {
  let d = `M0 ${H}L0 ${y}`;
  for (let x = 0; x <= W; x += 16) {
    const t = (x / W) * Math.PI * 2 * waves;
    d += `L${x} ${(y + amp * Math.sin(t + phase) + amp * 0.35 * Math.sin(t * 2.7 + phase * 2)).toFixed(1)}`;
  }
  return `<path d="${d}L${W} ${H}Z" fill="${fill}" ${extra}/>`;
}

const picture = (body) => `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${soft}</defs>${body}${film}</svg>`,
)}`;

const sunrise = picture(`${sky('#27406f', '#8c6d97', '#f2a07a', '#ffd9a0')}
  <defs>${glow('sun', ['#fff7dd', 1], ['#ffd27f', 0.75], ['#ffb066', 0])}</defs>
  <circle cx="470" cy="600" r="230" fill="url(#sun)"/>
  <rect y="628" width="760" height="372" fill="#2f4f76"/>
  ${Array.from({ length: 16 }, (_, i) => `<rect x="${470 - (30 + i * 12)}" y="${636 + i * 22}" width="${60 + i * 24}" height="5" rx="2.5" fill="#ffdca6" opacity="${0.75 - i * 0.04}"/>`).join('')}
  ${ridge(650, 9, 2, 1, '#1d3555', 'opacity=".35"')}`);

const boats = picture(`${sky('#0d5c6b', '#17808a', '#49aaa2', '#9fd6c4')}
  ${Array.from({ length: 14 }, (_, i) => `<path d="M0 ${90 + i * 68}q190 ${i % 2 ? 22 : -22} 380 0t380 0" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>`).join('')}
  <g fill="#fbfaf6"><path d="M210 520l120-190 22 190z"/><path d="M360 520l-8-146 92 146z" opacity=".78"/></g><path d="M186 532h282l-46 54H232z" fill="#e9e4d6"/>
  <g transform="translate(330 250) scale(.46)" fill="#fbfaf6"><path d="M210 520l120-190 22 190z"/><path d="M360 520l-8-146 92 146z" opacity=".78"/><path d="M186 532h282l-46 54H232z"/></g>`);

const dunes = picture(`${sky('#3f7fd0', '#86b9e8', '#f4dcc1')}
  ${ridge(520, 42, 0.8, 0.4, '#e9b98b')}${ridge(620, 58, 0.7, 2.2, '#d9935f')}${ridge(760, 54, 0.6, 4.4, '#b96a3f')}${ridge(890, 32, 0.9, 1, '#8f4a2b')}`);

const arch = picture(`${sky('#d9633c', '#c5502f', '#a73f27')}
  <path d="M190 1000V430a190 190 0 0 1 380 0v570z" fill="#f6c58e"/>
  <path d="M250 1000V450a130 130 0 0 1 260 0v550z" fill="#3b2a45"/>
  <path d="M250 1000L510 640v360z" fill="#f09a55" opacity=".92"/>
  <circle cx="404" cy="400" r="46" fill="#ffe7bd"/>`);

const grove = picture(`${sky('#123524', '#1f5a3a', '#2f7a4a')}
  ${Array.from({ length: 34 }, (_, i) => {
    const x = (i * 137) % 760;
    const y = (i * 271) % 1000;
    const r = 30 + (i * 13) % 42;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 3 ? '#2d8650' : '#3fa564'}" opacity=".55"/>`;
  }).join('')}
  ${Array.from({ length: 13 }, (_, i) => {
    const x = 60 + (i * 211) % 640;
    const y = 80 + (i * 331) % 820;
    return `<circle cx="${x}" cy="${y}" r="${30 + (i % 3) * 8}" fill="#f58a1f"/><circle cx="${x - 9}" cy="${y - 10}" r="9" fill="#ffd18b" opacity=".85"/>`;
  }).join('')}`);

const market = picture(`${sky('#0b0a1c', '#1b1236', '#3a1846')}
  <g filter="url(#mist)">${Array.from({ length: 42 }, (_, i) => {
    const colors = ['#ffb347', '#ff5f7e', '#ffe08a', '#6fd3ff', '#c86bff'];
    return `<circle cx="${(i * 149) % 760}" cy="${90 + (i * 227) % 640}" r="${14 + (i * 7) % 34}" fill="${colors[i % 5]}" opacity="${0.3 + ((i * 11) % 6) / 10}"/>`;
  }).join('')}</g>
  <path d="M0 800l130-60 120 44 150-74 140 60 220-50v280H0z" fill="#070611"/>`);

const meadow = picture(`${sky('#5fb1ec', '#a9dcf4', '#eaf6df')}
  <g fill="#fff" filter="url(#mist)"><ellipse cx="190" cy="190" rx="130" ry="30"/><ellipse cx="560" cy="290" rx="150" ry="26"/></g>
  ${ridge(560, 46, 0.8, 1.6, '#94c86d')}${ridge(680, 44, 0.9, 3.4, '#6daf51')}${ridge(820, 36, 1, 5, '#468c3e')}
  ${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 89) % 760}" cy="${770 + (i * 53) % 225}" r="${2 + (i % 3)}" fill="${i % 2 ? '#ffe36e' : '#fff'}"/>`).join('')}`);

const blueHour = picture(`${sky('#0c1537', '#1f3a78', '#5b78c0', '#e5a6b4')}
  <circle cx="560" cy="210" r="42" fill="#f7efd8"/>
  ${ridge(560, 62, 1.1, 0.6, '#47609f')}${ridge(650, 66, 1.3, 2.5, '#2f4580')}${ridge(760, 54, 1.2, 4.2, '#1c2d5c')}${ridge(880, 36, 1.5, 1.2, '#0e1838')}`);

const sail = picture(`${sky('#f8e8cf', '#f6c9a4', '#e79c86')}
  <rect y="600" width="760" height="400" fill="#1f6f8b"/>
  ${Array.from({ length: 12 }, (_, i) => `<rect y="${620 + i * 32}" x="${(i * 97) % 300}" width="${260 + (i * 41) % 200}" height="3" fill="#fff" opacity=".22"/>`).join('')}
  <path d="M372 200v372H170z" fill="#fbfaf6"/><path d="M392 250v322h150z" fill="#d94f35"/><path d="M160 586h390l-52 44H214z" fill="#2c2228"/>`);

const fronds = Array.from({ length: 11 }, (_, i) => {
  const angle = -150 + i * 30;
  const fill = ['#2e7d4f', '#3f9a5f', '#1f6240'][i % 3];
  return `<path d="M0 0C70 -60 250 -60 340 0C250 60 70 60 0 0Z" fill="${fill}" transform="translate(380 560) rotate(${angle})"/><path d="M0 0H330" stroke="#bfe5b8" stroke-opacity=".5" stroke-width="2" transform="translate(380 560) rotate(${angle})"/>`;
}).join('');
const greenhouse = picture(`${sky('#dfeee0', '#b5d8bd', '#6fa884')}
  ${Array.from({ length: 5 }, (_, i) => `<path d="M${i * 190} 0V1000" stroke="#fff" stroke-opacity=".55" stroke-width="5"/>`).join('')}
  <path d="M0 330H760M0 660H760" stroke="#fff" stroke-opacity=".55" stroke-width="5"/>${fronds}<circle cx="380" cy="560" r="20" fill="#f3c84b"/>`);

const snow = picture(`${sky('#a8cdea', '#d8ebf6', '#f7fbfd')}
  <path d="M0 720L170 390l90 130L400 220l150 280 70-90 140 310v280H0z" fill="#6f8fae"/>
  <path d="M400 220l74 138-40-22-34 46-34-42-52 34zM170 390l46 66-30-8-30 34-22-14z" fill="#fff"/>
  ${ridge(790, 30, 1, 2, '#e9f2f8')}${ridge(890, 24, 1.3, 4, '#fff')}`);

const home = picture(`${sky('#141a3a', '#2c2a5a', '#6a4372', '#c9716a')}
  ${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 173) % 760}" cy="${(i * 97) % 420}" r="${1 + (i % 3)}" fill="#fff" opacity=".8"/>`).join('')}
  <defs>${glow('lamp', ['#ffd98c', 0.75], ['#ffb056', 0.22], ['#ffb056', 0])}</defs>
  ${ridge(760, 24, 0.8, 1, '#17132c')}
  <circle cx="380" cy="640" r="250" fill="url(#lamp)"/>
  <path d="M210 800V600l170-130 170 130v200z" fill="#201a35"/>
  <rect x="330" y="620" width="100" height="120" fill="#ffd98c"/><path d="M380 620v120M330 680h100" stroke="#201a35" stroke-width="6"/>`);

// x, y, width and height are percent of the page.
const shot = (art, x, y, w, h) => ({ art, x, y, w, h });
const page = (caption, folio, ...shots) => ({
  kind: 'photo',
  caption,
  folio,
  photos: shots.map((item, n) => ({ ...item, id: `${folio}-${n}` })),
});

export const leaves = [
  { board: true, front: { kind: 'cover', title: '' }, back: { kind: 'endpaper', text: 'inside-front' } },
  {
    front: page('First light', 1, shot(sunrise, 9, 26, 82, 46)),
    back: page('Paper boats', 2, shot(boats, 58, 12, 24, 17), shot(sail, 58, 30, 24, 17), shot(grove, 58, 48, 24, 17), shot(meadow, 58, 66, 24, 17)),
  },
  { front: page('Dune road', 3, shot(dunes, 9, 8, 82, 74)), back: page('Long shadow', 4, shot(arch, 12, 12, 46, 56)) },
  {
    front: page('Orange grove', 5, shot(grove, 9, 8, 82, 36), shot(sunrise, 9, 46, 40, 36), shot(dunes, 51, 46, 40, 36)),
    back: page('Night market', 6, shot(market, 9, 30, 82, 42)),
  },
  { front: page('High meadow', 7, shot(meadow, 9, 8, 82, 74)), back: page('Blue hour', 8, shot(blueHour, 28, 28, 44, 36)) },
  { front: page('Salt air', 9, shot(sail, 44, 10, 47, 66)), back: page('Greenhouse', 10, shot(greenhouse, 9, 8, 82, 74)) },
  { front: page('Snow line', 11, shot(snow, 9, 40, 82, 42)), back: page('Home again', 12, shot(home, 20, 16, 60, 60)) },
  { board: true, front: { kind: 'endpaper', text: 'inside-back' }, back: { kind: 'rear', text: 'rear' } },
];

// A published book: the same covers around as many sheets as it has pages, one photo per page.
export function bookLeaves(pageCount) {
  const sheets = [];
  for (let folio = 1; folio <= pageCount; folio += 2) {
    sheets.push({ front: page('photo', folio, shot('', 13, 12, 74, 68)), back: page('photo', folio + 1, shot('', 13, 12, 74, 68)) });
  }
  return [leaves[0], ...sheets, leaves[leaves.length - 1]];
}
