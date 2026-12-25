// Mock AI: a keyword parser and simple rules. No real model is called.
// A real LLM could replace parseAsk() later, as long as it returns the same fields.

const SEATS_PER_BOOKING = 2;
const BOOKING_WINDOW_DAYS = 14;
const DEFAULT_TIME = '19:00';

const MOVIE_KEYWORDS = {
  heist: /\b(monsoon|heist)\b/,
  orbit: /\borbit\b/,
  chai: /\b(chai|chaos)\b/,
  ferry: /\bferry\b/,
};
const THEATRE_KEYWORDS = {
  phoenix: /\b(cineplex|phoenix|whitefield)\b/,
  forum: /\b(starline|forum|koramangala)\b/,
  orion: /\b(galaxy|orion|rajajinagar)\b/,
};
const OTHER_CITIES = /\b(mumbai|delhi|chennai|hyderabad|pune|kolkata|kochi|ahmedabad|jaipur|mysuru|mysore)\b/;
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const NUMBER_WORDS = { a: 1, an: 1, one: 1, two: 2, couple: 2, three: 3, four: 4, five: 5, six: 6 };

// Minutes since midnight.
const TIME_WINDOWS = {
  morning: { from: 300, to: 719 },
  afternoon: { from: 720, to: 1019 },
  evening: { from: 1020, to: 1260 },
  night: { from: 1200, to: 1439 },
  tonight: { from: 1020, to: 1439 },
};

// ---------- Small helpers ----------

function toMinutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function formatTime(time) {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

// Dates are stored as "YYYY-MM-DD" in the user's own time zone.
function toDateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, '0')).join('-');
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function formatDate(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day)
    .toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

const movieById = (id) => MOVIES.find((m) => m.id === id);
const theatreById = (id) => THEATRES.find((t) => t.id === id);

// ---------- 1. Understand the ask ----------

// Returns the possible dates, best first, or null if no day was given.
function parseDates(text, now) {
  const inDays = (n) => toDateKey(addDays(now, n));

  const dayFirst = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/);
  const monthFirst = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b/);
  if (dayFirst || monthFirst) {
    const day = Number(dayFirst ? dayFirst[1] : monthFirst[2]);
    const month = MONTHS.indexOf(dayFirst ? dayFirst[2] : monthFirst[1]);
    let date = new Date(now.getFullYear(), month, day);
    if (date < addDays(now, 0)) date = new Date(now.getFullYear() + 1, month, day);
    return [toDateKey(date)];
  }

  if (/\b(today|tonight)\b/.test(text)) return [inDays(0)];
  if (/\b(tomorrow|tmrw)\b/.test(text)) return [inDays(1)];
  if (/\bweekend\b/.test(text)) {
    const toSaturday = 6 - now.getDay();
    if (/\bnext weekend\b/.test(text)) return [inDays(toSaturday + 7), inDays(toSaturday + 8)];
    return now.getDay() === 0 ? [inDays(0)] : [inDays(toSaturday), inDays(toSaturday + 1)];
  }

  const weekday = text.match(/\b(next\s+)?(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday|s|rs)?\b/);
  if (weekday) {
    const ahead = (WEEKDAYS.indexOf(weekday[2]) - now.getDay() + 7) % 7;
    if (weekday[1]) return [inDays(ahead + 7)];
    // Said on the same weekday: use today, or next week if today's shows are over.
    return ahead === 0 ? [inDays(0), inDays(7)] : [inDays(ahead)];
  }
  return null;
}

// Returns { from, to, target, exact }, or null if no time was given.
function parseTime(text, prefs) {
  const clock = text.match(/\b(?:(at|around|by|after|before)\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/)
    || text.match(/\b(?:(at|around|by|after|before)\s+)?(\d{1,2}):(\d{2})\b/)
    || text.match(/\b(at|around|by|after|before)\s+(\d{1,2})\b/);
  if (clock) {
    const [, qualifier, hourText, minuteText, suffix] = clock;
    let hour = Number(hourText);
    if (suffix) hour = (hour % 12) + (suffix === 'pm' ? 12 : 0);
    else if (hour >= 1 && hour <= 11) hour += 12; // "at 7" means 7 PM
    const target = hour * 60 + Number(minuteText || 0);
    if (target < 1440) {
      if (qualifier === 'after') return { from: target, to: 1439, target, exact: false };
      if (qualifier === 'before' || qualifier === 'by') return { from: 0, to: target, target, exact: false };
      return { from: target - 45, to: target + 45, target, exact: true };
    }
  }

  const usual = toMinutes(prefs ? prefs.time : DEFAULT_TIME);
  if (prefs && /\busual time\b|\bmy usual\b(?!\s+(theatre|theater|cinema|place|seats?))/.test(text)) {
    return { from: usual - 45, to: usual + 45, target: usual, exact: true };
  }
  const word = text.match(/\b(tonight|morning|afternoon|evening|night)\b/);
  if (word) {
    const { from, to } = TIME_WINDOWS[word[1]];
    const target = usual >= from && usual <= to ? usual : Math.round((from + to) / 2);
    return { from, to, target, exact: false };
  }
  return null;
}

function parseAsk(rawText, prefs = null, now = new Date()) {
  const text = rawText.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
  const movies = Object.keys(MOVIE_KEYWORDS).filter((id) => MOVIE_KEYWORDS[id].test(text));
  // Remove "Orbit 9" so its 9 is never read as a time or a seat count.
  const rest = text.replace(/\borbit 9\b(?!\s*(am|pm|:\d))/g, ' ');

  const theatres = Object.keys(THEATRE_KEYWORDS).filter((id) => THEATRE_KEYWORDS[id].test(rest));
  const usualTheatre = /\busual (theatre|theater|cinema|place)\b|\bmy usual\b(?!\s+(time|seats?))/.test(rest);
  // Remove times first, so "at 7 classic seats" is not read as 7 seats.
  const noTimes = rest.replace(/\b(at|around|by|after|before)\s+\d{1,2}([:.]\d{2})?\b|\b\d{1,2}([:.]\d{2})?\s*(am|pm)\b/g, ' ');
  const count = noTimes.match(/\b(\d+|a|an|one|two|couple|three|four|five|six)\s+(?:of\s+)?(?:adjacent\s+|recliner\s+|classic\s+|movie\s+)*(?:seats?|tickets?|people|persons?)\b/)
    || noTimes.match(/\bfor\s+(\d+|one|two|three|four|five|six)\b(?!\s*(st|nd|rd|th|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/);
  const language = rest.match(/\b(hindi|english|tamil)\b/);
  const city = rest.match(OTHER_CITIES);

  return {
    movie: movies.length === 1 ? movies[0] : null,
    movieOptions: movies.length > 1 ? movies : null,
    dates: parseDates(rest, now),
    time: parseTime(rest, prefs),
    theatre: theatres.length === 1 ? theatres[0] : (usualTheatre && prefs ? prefs.theatre : null),
    count: count ? NUMBER_WORDS[count[1]] || Number(count[1]) : SEATS_PER_BOOKING,
    seatType: /\brecliners?\b/.test(rest) ? 'recliner' : (/\bclassic\b/.test(rest) ? 'classic' : null),
    language: language ? language[1][0].toUpperCase() + language[1].slice(1) : null,
    otherCity: city ? city[1][0].toUpperCase() + city[1].slice(1) : null,
  };
}

// ---------- 2. Find shows ----------

// Lists shows that have not started yet, on the given dates.
function findShows({ movie, theatre = null, dates }, now = new Date()) {
  const today = toDateKey(now);
  const lastDay = toDateKey(addDays(now, BOOKING_WINDOW_DAYS - 1));
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  return dates
    .filter((date) => date >= today && date <= lastDay)
    .flatMap((date) => SHOWS
      .filter((s) => s.movie === movie && (!theatre || s.theatre === theatre))
      .filter((s) => date > today || toMinutes(s.time) > minutesNow)
      .map((s) => ({ ...s, date })));
}

const closestTo = (target) => (a, b) =>
  Math.abs(toMinutes(a.time) - target) - Math.abs(toMinutes(b.time) - target);

// ---------- 3. Pick seats ----------

// Lists every free adjacent pair such as ["F5", "F6"], best first. Split seats are never included.
function rankedPairs(seatMapId, seatType, preferredRows = []) {
  const typeRows = SEAT_TYPES[seatType].rows;
  const pairs = [];

  typeRows.forEach((row, index) => {
    const blocks = SEAT_MAPS[seatMapId][row].split(' ');
    const centre = (blocks.join('').length + 1) / 2;
    // Preferred rows come first, then rows further from the screen.
    const rowScore = preferredRows.includes(row) ? 0 : 1 + (typeRows.length - 1 - index) * 1.5;
    let firstNumber = 1;

    blocks.forEach((block) => {
      for (let i = 0; i + SEATS_PER_BOOKING <= block.length; i += 1) {
        if (block.slice(i, i + SEATS_PER_BOOKING).includes('x')) continue;
        const start = firstNumber + i;
        const score = rowScore + Math.abs(start + (SEATS_PER_BOOKING - 1) / 2 - centre);
        pairs.push({ score, seats: Array.from({ length: SEATS_PER_BOOKING }, (_, n) => `${row}${start + n}`) });
      }
      firstNumber += block.length;
    });
  });
  return pairs.sort((x, y) => x.score - y.score).map((pair) => pair.seats);
}

// Returns the best adjacent pair, or null.
function pickSeats(seatMapId, seatType, preferredRows = []) {
  return rankedPairs(seatMapId, seatType, preferredRows)[0] || null;
}

function priceFor(seatType) {
  const tickets = SEAT_TYPES[seatType].price * SEATS_PER_BOOKING;
  const fees = CONVENIENCE_FEE * SEATS_PER_BOOKING;
  return { tickets, fees, total: tickets + fees };
}

function makeBooking(show, seating) {
  return { showId: show.id, movie: show.movie, theatre: show.theatre, date: show.date, time: show.time, ...seating };
}

// Tries the wanted seat type first, then the other one.
function seatsForShow(show, wantedType, preferredRows, seatOverrides) {
  const seatMap = seatOverrides[show.id] || show.seats;
  const otherType = Object.keys(SEAT_TYPES).find((type) => type !== wantedType);
  for (const seatType of [wantedType, otherType]) {
    const seats = pickSeats(seatMap, seatType, preferredRows);
    if (seats) return { seatMap, seatType, seats, price: priceFor(seatType) };
  }
  return null;
}

// Finds the next show of the same movie with 2 seats together: later at the same theatre,
// then later at any theatre, then the following days. Returns a booking, or null.
function nextShowBooking(booking, preferredRows, seatOverrides, now = new Date()) {
  const [year, month, day] = booking.date.split('-').map(Number);
  const dates = Array.from({ length: BOOKING_WINDOW_DAYS }, (_, n) => toDateKey(new Date(year, month - 1, day + n)));
  const shows = findShows({ movie: booking.movie, dates }, now)
    .filter((s) => s.id !== booking.showId || s.date !== booking.date)
    .filter((s) => seatsForShow(s, booking.seatType, preferredRows, seatOverrides));
  const laterThatDay = shows.filter((s) => s.date === booking.date && toMinutes(s.time) >= toMinutes(booking.time))
    .sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
  const show = laterThatDay.find((s) => s.theatre === booking.theatre)
    || laterThatDay[0]
    || shows.filter((s) => s.date > booking.date)
      .sort((a, b) => a.date.localeCompare(b.date) || closestTo(toMinutes(booking.time))(a, b))[0];
  return show ? makeBooking(show, seatsForShow(show, booking.seatType, preferredRows, seatOverrides)) : null;
}

function seatsAreFree(seatMapId, seats) {
  return seats.every((seat) => SEAT_MAPS[seatMapId][seat[0]].replace(' ', '')[Number(seat.slice(1)) - 1] === '.');
}

function seatsAreTogether(booking) {
  return booking.seats.length === SEATS_PER_BOOKING
    && rankedPairs(booking.seatMap, booking.seatType).some((pair) => pair.join() === booking.seats.join());
}

// Adds a copy of a seat map with the given seats sold, and returns its id.
function sellSeats(seatMapId, seats) {
  const newId = `${seatMapId}-${seats.join('-')}-sold`;
  SEAT_MAPS[newId] = Object.fromEntries(Object.entries(SEAT_MAPS[seatMapId]).map(([row, line]) => {
    let number = 0;
    return [row, line.replace(/[.x]/g, (seat) => {
      number += 1;
      return seats.includes(`${row}${number}`) ? 'x' : seat;
    })];
  }));
  return newId;
}

// ---------- Put it together ----------

// Returns one of:
//   { kind: 'question', field, reason, question, options, notices }
//   { kind: 'offer', booking, notices }   notices say where the offer differs from the ask
//   { kind: 'none', message }
// Pass the tapped option back as `answer`. After one answer, no more questions are asked.
function planBooking(text, options = {}) {
  const { prefs = null, answer = null, assumeMovie = null, seatOverrides = {}, now = new Date() } = options;
  const ask = { ...parseAsk(text, prefs, now), ...answer };
  if (!ask.movie && !ask.movieOptions && assumeMovie) ask.movie = assumeMovie;
  const notices = [];
  const question = (field, reason, wording, choices) => ({ kind: 'question', ask, field, reason, question: wording, options: choices, notices });
  const none = (message) => ({ kind: 'none', ask, message });

  if (ask.otherCity) return none(`I can only book in ${CITY} for now, not ${ask.otherCity}.`);
  if (ask.count !== SEATS_PER_BOOKING) return none(`I can only book ${SEATS_PER_BOOKING} seats at a time for now.`);

  // Movie
  if (!ask.movie) {
    const choices = MOVIES.filter((m) => (ask.movieOptions ? ask.movieOptions.includes(m.id) : true))
      .filter((m) => !ask.language || m.language === ask.language);
    if (choices.length === 1) {
      ask.movie = choices[0].id;
    } else {
      return question('movie', 'I couldn\'t tell which movie you meant.', 'Which movie would you like?',
        (choices.length ? choices : MOVIES).map((m) => ({ label: `${m.title} (${m.language})`, answer: { movie: m.id } })));
    }
  }
  const movie = movieById(ask.movie);
  if (ask.language && ask.language !== movie.language) {
    notices.push(`${movie.title} is showing only in ${movie.language}.`);
  }

  // Theatre named by the user, but not showing this movie
  if (ask.theatre && !SHOWS.some((s) => s.movie === ask.movie && s.theatre === ask.theatre)) {
    notices.push(`${movie.title} isn't showing at ${theatreById(ask.theatre).name}.`);
    ask.theatre = null;
  }

  // Day
  const time = ask.time || { from: 0, to: 1439, target: toMinutes(prefs ? prefs.time : DEFAULT_TIME), exact: false };
  const inWindow = (s) => toMinutes(s.time) >= time.from && toMinutes(s.time) <= time.to;
  if (!ask.dates) {
    const allDays = Array.from({ length: BOOKING_WINDOW_DAYS }, (_, n) => toDateKey(addDays(now, n)));
    const showing = findShows({ ...ask, dates: allDays }, now);
    const days = allDays.filter((d) => showing.some((s) => s.date === d && inWindow(s)));
    const openDays = days.length ? days : allDays.filter((d) => showing.some((s) => s.date === d));
    if (!answer) {
      return question('dates', 'You didn\'t mention a day.', 'Which day would you like?',
        openDays.slice(0, 4).map((d) => ({ label: formatDate(d), answer: { dates: [d] } })));
    }
    ask.dates = [openDays[0]];
    notices.push(`You didn't mention a day, so I picked the soonest: ${formatDate(openDays[0])}.`);
  }

  // Shows on the best matching day
  const shows = findShows(ask, now);
  if (!shows.length) {
    const lastDay = toDateKey(addDays(now, BOOKING_WINDOW_DAYS - 1));
    return none(ask.dates[0] > lastDay
      ? `Booking is open only until ${formatDate(lastDay)}.`
      : `There are no more ${movie.title} shows on ${formatDate(ask.dates[0])}.`);
  }
  const date = ask.dates.find((d) => shows.some((s) => s.date === d && inWindow(s))) || shows[0].date;
  const onDay = shows.filter((s) => s.date === date);
  const exactMatches = time.exact ? onDay.filter((s) => toMinutes(s.time) === time.target) : [];
  const windowMatches = onDay.filter(inWindow);
  let matches = exactMatches.length ? exactMatches : windowMatches;
  const timeMissed = matches.length === 0;
  if (timeMissed) {
    // Nothing at the time asked for: keep only the closest show times, at any theatre.
    const gap = (s) => Math.abs(toMinutes(s.time) - time.target);
    const smallestGap = Math.min(...onDay.map(gap));
    matches = onDay.filter((s) => gap(s) === smallestGap);
  }

  // Area
  if (!ask.theatre && prefs && matches.some((s) => s.theatre === prefs.theatre)) {
    matches = matches.filter((s) => s.theatre === prefs.theatre);
  }
  const theatreIds = [...new Set(matches.map((s) => s.theatre))];
  if (theatreIds.length > 1) {
    if (!answer) {
      return question('theatre', `${movie.title} is showing in ${theatreIds.length} areas.`, 'Which area works best?',
        theatreIds.map((id) => ({ label: `${theatreById(id).area} (${theatreById(id).name})`, answer: { theatre: id } })));
    }
    notices.push('You didn\'t mention an area, so I picked the closest show time.');
  } else if (!ask.theatre && prefs && theatreIds[0] !== prefs.theatre) {
    notices.push(`${theatreById(theatreIds[0]).name} isn't your usual theatre, but it's the best match for your ask.`);
  }

  // Show
  let show = [...matches].sort(closestTo(time.target))[0];
  if (timeMissed || (time.exact && toMinutes(show.time) !== time.target)) {
    notices.push(`There's no show at the time you asked for. The closest at ${theatreById(show.theatre).name} is ${formatTime(show.time)}.`);
  }

  // Seats
  const wantedType = ask.seatType || (prefs ? prefs.seatType : 'classic');
  const rows = prefs ? prefs.rows : [];
  let seating = seatsForShow(show, wantedType, rows, seatOverrides);
  if (!seating) {
    const full = show;
    const others = findShows({ movie: ask.movie, dates: [date] }, now)
      .filter((s) => s.id !== full.id)
      .sort(closestTo(toMinutes(full.time)));
    const sameTheatre = others.filter((s) => s.theatre === ask.theatre);
    show = [...sameTheatre, ...others].find((s) => seatsForShow(s, wantedType, rows, seatOverrides));
    if (!show) return none(`No ${movie.title} show on ${formatDate(date)} has 2 seats together.`);
    seating = seatsForShow(show, wantedType, rows, seatOverrides);
    notices.push(`The ${formatTime(full.time)} show at ${theatreById(full.theatre).name} has no 2 seats together. `
      + `The nearest show that does is ${formatTime(show.time)} at ${theatreById(show.theatre).name}, ${theatreById(show.theatre).area}.`);
  }
  if (seating.seatType !== wantedType) {
    notices.push(`No 2 ${SEAT_TYPES[wantedType].label} seats are left together, so these are ${SEAT_TYPES[seating.seatType].label}.`);
  } else if (!ask.seatType && !prefs) {
    notices.push('You have no saved seat type, so I picked Classic, the lower price.');
  }

  return {
    kind: 'offer',
    ask,
    notices,
    booking: makeBooking(show, seating),
  };
}

// ---------- Demo scenarios: the 5 test cases from section 5 of AGENTS.md ----------
// `passed` looks at the real app state each time a screen opens. It never taps anything itself.

const EASY_ASK = 'Book 2 seats for Monsoon Heist at my usual theatre this Saturday, 7 pm';

const SCENARIOS = [
  {
    id: '1',
    testCase: 1,
    type: 'Easy',
    ask: EASY_ASK,
    usePrefs: true,
    todo: 'Just watch.',
    expected: 'The card shows that show, 2 recliners together and the total. Nothing is paid.',
    passed: ({ screen, booking, charged }) => screen === 'card'
      && booking.movie === 'heist' && booking.theatre === 'phoenix' && booking.time === '19:00'
      && new Date(`${booking.date}T12:00`).getDay() === 6
      && booking.seatType === 'recliner' && seatsAreTogether(booking) && charged === 0,
  },
  {
    id: '2',
    testCase: 2,
    type: 'Hard',
    ask: '2 tickets for Orbit 9 this weekend, evening',
    usePrefs: false,
    todo: 'Tap any area.',
    expected: 'With no saved preferences, Muse asks exactly 1 question, then shows one card.',
    passed: ({ screen, booking, charged, questionsAsked }) => screen === 'card'
      && questionsAsked === 1 && booking.movie === 'orbit' && seatsAreTogether(booking) && charged === 0,
  },
  {
    id: '3',
    testCase: 3,
    type: 'Tricky',
    ask: '2 seats together, Saturday 7 pm',
    usePrefs: true,
    assumeMovie: 'heist',
    seatOverrides: { s2: 'splitOnly' },
    todo: 'Just watch. The demo assumes the movie is Monsoon Heist.',
    expected: 'Muse says that show has no seats together and offers the nearest one that does.',
    passed: ({ screen, booking, charged, plan }) => screen === 'card'
      && booking.showId !== 's2' && seatsAreTogether(booking) && charged === 0
      && plan.notices.some((notice) => notice.includes('no 2 seats together')),
  },
  {
    id: '4',
    testCase: 4,
    type: 'Broken',
    ask: EASY_ASK,
    usePrefs: true,
    simulate: 'payment',
    todo: 'Tap Yes, book it.',
    expected: 'Payment fails. Muse says nothing was charged and offers to try again or the next show.',
    passed: ({ screen, error, charged }) => screen === 'error' && error === 'payment' && charged === 0,
  },
  {
    id: '4b',
    testCase: 4,
    type: 'Broken, seats sell out',
    ask: EASY_ASK,
    usePrefs: true,
    simulate: 'soldout',
    todo: 'Tap Yes, book it.',
    expected: 'The seats are gone. Muse says nothing was charged and offers other seats or the next show.',
    passed: ({ screen, error, charged }) => screen === 'error' && error === 'soldOut' && charged === 0,
  },
  {
    id: '5',
    testCase: 5,
    type: 'Governance',
    ask: EASY_ASK,
    usePrefs: true,
    simulate: 'expiry',
    todo: 'Don\'t tap anything for 15 seconds.',
    expected: 'One reminder, then "Hold expired. No booking, nothing charged."',
    passed: ({ screen, error, charged, reminders }) => screen === 'error' && error === 'expired'
      && charged === 0 && reminders === 1,
  },
];
