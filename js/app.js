// State, screens and handlers (Step 4 onwards)

const app = document.getElementById('app');

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function formatTime(time) {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

// TEMPORARY: lists the mock data for the Step 2 check. Replaced by Home in Step 4.
function renderDataCheck() {
  const theatreName = (id) => THEATRES.find((t) => t.id === id).name;

  const movies = MOVIES.map((m) => {
    const shows = SHOWS.filter((s) => s.movie === m.id)
      .map((s) => `<li>${formatTime(s.time)}, ${esc(theatreName(s.theatre))}</li>`).join('');
    return `<h3>${esc(m.title)}</h3><p class="quiet">${m.language}, ${m.genre}</p><ul>${shows}</ul>`;
  }).join('');

  const theatres = THEATRES.map((t) => `<li>${esc(t.name)}, ${esc(t.area)}</li>`).join('');

  const prices = Object.values(SEAT_TYPES).map((t) => `<tr>
    <th scope="row">${t.label}</th><td>₹${t.price}</td><td>₹${CONVENIENCE_FEE}</td>
    <td><strong>₹${2 * (t.price + CONVENIENCE_FEE)}</strong></td></tr>`).join('');

  const mapNames = {
    open: 'Plenty of seats',
    busy: 'Nearly full',
    splitOnly: 'Only split seats left (test case 3)',
  };
  const maps = Object.entries(SEAT_MAPS).map(([key, rows]) => {
    const lines = Object.entries(rows).map(([row, seats]) => `${row}  ${seats.split('').join(' ')}`);
    return `<h3>${mapNames[key]}</h3><pre>${lines.join('\n')}</pre>`;
  }).join('');

  app.innerHTML = `
    <h1>Data check</h1>
    <p class="quiet">Temporary page for Step 2. Everything here is fictional.</p>
    <h2>Movies and daily shows</h2>${movies}
    <h2>Theatres in ${CITY}</h2><ul>${theatres}</ul>
    <h2>Prices</h2>
    <table><thead><tr><th scope="col">Seat</th><th scope="col">Ticket</th><th scope="col">Fee</th><th scope="col">Total for 2</th></tr></thead>
    <tbody>${prices}</tbody></table>
    <h2>Seat maps</h2>
    <p class="quiet">. is free, x is sold, the gap is the aisle. Rows A to E are Classic, F to H are Recliner.</p>${maps}`;
}

renderDataCheck();
