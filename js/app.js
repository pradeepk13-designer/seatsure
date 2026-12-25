// State, screens and handlers (Step 4 onwards)

const app = document.getElementById('app');

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// TEMPORARY: try the mock AI for the Step 3 check. Replaced by Home in Step 4.
const SAMPLE_ASKS = [
  'Book 2 seats for Monsoon Heist at my usual theatre this Saturday, 7 pm',
  '2 tickets for Orbit 9 this weekend, evening',
  '2 seats together, Saturday 7 pm',
];

function renderAiCheck() {
  app.innerHTML = `
    <h1>Mock AI check</h1>
    <p class="quiet">Temporary page for Step 3. Nothing is booked or paid here.</p>
    <form id="ask-form">
      <label for="ask">Ask Muse</label>
      <textarea id="ask" rows="3">${esc(SAMPLE_ASKS[0])}</textarea>
      <label class="check"><input type="checkbox" id="use-prefs" checked> Use saved preferences</label>
      <label class="check"><input type="checkbox" id="split-only"> Test case 3: assume Monsoon Heist, and leave only split seats at its 7 PM Cineplex Phoenix show</label>
      <button type="submit">Ask</button>
    </form>
    <h2>Test case asks</h2>
    ${SAMPLE_ASKS.map((ask, i) => `<button type="button" data-sample="${i}">${i + 1}. ${esc(ask)}</button>`).join('')}
    <div id="result" aria-live="polite"></div>`;

  const field = (id) => document.getElementById(id);
  field('ask-form').addEventListener('submit', (event) => { event.preventDefault(); showPlan(); });
  app.querySelectorAll('[data-sample]').forEach((button) => button.addEventListener('click', () => {
    const index = Number(button.dataset.sample);
    field('ask').value = SAMPLE_ASKS[index];
    field('use-prefs').checked = index !== 1;
    field('split-only').checked = index === 2;
    showPlan();
  }));

  function showPlan(answer = null) {
    const splitOnly = field('split-only').checked;
    const plan = planBooking(field('ask').value, {
      prefs: field('use-prefs').checked ? DEFAULT_PREFERENCES : null,
      answer,
      assumeMovie: splitOnly ? 'heist' : null,
      seatOverrides: splitOnly ? { s2: 'splitOnly' } : {},
    });
    const { ask } = plan;
    const clock = (m) => formatTime(`${Math.floor(m / 60)}:${m % 60}`);
    const understood = [
      ['Movie', ask.movie && movieById(ask.movie).title],
      ['Day', ask.dates && ask.dates.map(formatDate).join(' or ')],
      ['Time', ask.time && (ask.time.exact ? clock(ask.time.target) : `${clock(ask.time.from)} to ${clock(ask.time.to)}`)],
      ['Theatre', ask.theatre && theatreById(ask.theatre).name],
      ['Seats', ask.count],
    ].map(([name, value]) => `<li>${name}: ${value ? esc(value) : 'not given'}</li>`).join('');

    let outcome = '';
    if (plan.kind === 'question') {
      outcome = `<h2>One question</h2><p>${esc(plan.question)}</p>
        ${plan.options.map((o, i) => `<button type="button" data-option="${i}">${esc(o.label)}</button>`).join('')}`;
    } else if (plan.kind === 'none') {
      outcome = `<h2>Can't book this</h2><p>${esc(plan.message)}</p>`;
    } else {
      const b = plan.booking;
      const theatre = theatreById(b.theatre);
      outcome = `<h2>Show and seats found</h2><ul>
        <li>${esc(movieById(b.movie).title)}</li>
        <li>${esc(theatre.name)}, ${esc(theatre.area)}</li>
        <li>${formatDate(b.date)}, ${formatTime(b.time)}</li>
        <li>${SEAT_TYPES[b.seatType].label} ${b.seats.join(' and ')}</li>
        <li>Total: <strong>₹${b.price.total}</strong></li></ul>`;
    }
    const notices = (plan.notices || []).map((n) => `<p class="notice">${esc(n)}</p>`).join('');
    field('result').innerHTML = `<h2>What Muse understood</h2><ul>${understood}</ul>${outcome}${notices}`;
    field('result').querySelectorAll('[data-option]').forEach((button) => button.addEventListener('click',
      () => showPlan(plan.options[Number(button.dataset.option)].answer)));
  }
}

renderAiCheck();
