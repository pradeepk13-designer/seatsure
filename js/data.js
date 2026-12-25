// Mock data. Movies, theatres, people and prices are all fictional.

const CITY = 'Bengaluru';

const MOVIES = [
  { id: 'heist', title: 'Monsoon Heist', language: 'Hindi', genre: 'Thriller' },
  { id: 'orbit', title: 'Orbit 9', language: 'English', genre: 'Sci-fi' },
  { id: 'chai', title: 'Chai & Chaos', language: 'Hindi', genre: 'Comedy' },
  { id: 'ferry', title: 'The Last Ferry', language: 'Tamil', genre: 'Drama' },
];

const THEATRES = [
  { id: 'phoenix', name: 'Cineplex Phoenix', area: 'Whitefield' },
  { id: 'forum', name: 'Starline Forum', area: 'Koramangala' },
  { id: 'orion', name: 'Galaxy Orion', area: 'Rajajinagar' },
];

// Prices are in rupees, per ticket.
const SEAT_TYPES = {
  classic: { label: 'Classic', price: 250, rows: ['A', 'B', 'C', 'D', 'E'] },
  recliner: { label: 'Recliner', price: 450, rows: ['F', 'G', 'H'] },
};
const CONVENIENCE_FEE = 35;

// Seat maps: "." is free, "x" is sold, and the space is the aisle.
// Seats on either side of the aisle do not count as adjacent.
const SEAT_MAPS = {
  open: {
    A: '..... .....', B: '..... .....', C: '..x.. .....', D: '.xx.. ..xx.', E: 'xx... ...xx',
    F: '..xx ....', G: 'xx.. ..xx', H: '.... xx..',
  },
  busy: {
    A: '..x.. x....', B: 'xx..x .xx..', C: 'xxx.. xxxx.', D: 'xxxxx x..xx', E: 'xxxx. xxxxx',
    F: 'xxxx x.xx', G: 'xx.x xxxx', H: 'xxxx xx..',
  },
  // Used by test case 3: seats are left, but no two are together.
  splitOnly: {
    A: '.x.x. x.x.x', B: 'x.x.x .x.x.', C: 'xx.xx x.xxx', D: '.xxxx xxx.x', E: 'xxx.x xxxxx',
    F: '.xx. xxxx', G: 'xxxx .xx.', H: 'x.x. xx.x',
  },
};

// Every show runs daily. Times use the 24-hour clock.
const SHOWS = [
  { id: 's1', movie: 'heist', theatre: 'phoenix', time: '16:00', seats: 'open' },
  { id: 's2', movie: 'heist', theatre: 'phoenix', time: '19:00', seats: 'open' },
  { id: 's3', movie: 'heist', theatre: 'phoenix', time: '22:00', seats: 'busy' },
  { id: 's4', movie: 'heist', theatre: 'forum', time: '18:30', seats: 'busy' },
  { id: 's5', movie: 'heist', theatre: 'orion', time: '19:30', seats: 'open' },
  { id: 's6', movie: 'orbit', theatre: 'phoenix', time: '18:00', seats: 'busy' },
  { id: 's7', movie: 'orbit', theatre: 'forum', time: '19:00', seats: 'open' },
  { id: 's8', movie: 'orbit', theatre: 'orion', time: '18:45', seats: 'open' },
  { id: 's9', movie: 'chai', theatre: 'phoenix', time: '17:00', seats: 'open' },
  { id: 's10', movie: 'chai', theatre: 'forum', time: '20:15', seats: 'open' },
  { id: 's11', movie: 'ferry', theatre: 'forum', time: '17:30', seats: 'open' },
  { id: 's12', movie: 'ferry', theatre: 'orion', time: '20:00', seats: 'busy' },
];

// Saved only with consent at onboarding.
const DEFAULT_PREFERENCES = {
  theatre: 'phoenix',
  seatType: 'recliner',
  rows: ['F', 'G', 'H'],
  time: '19:00',
  languages: ['Hindi', 'English'],
  coViewer: 'rahul',
};

// Two similar names, so Muse has to ask which one before sharing.
const CONTACTS = [
  { id: 'rahul', name: 'Rahul' },
  { id: 'rahulk', name: 'Rahul K' },
];
