/* The sowing planner's figures: how long a plant takes to be ready for the tower, how long it gives once it's grown,
   and when each pod went in. src/app.js turns them into dates (see "The sowing planner" there). What Josh starts and
   the days he sets live on his phone (pb:sow).
   House rules for this file:
   - Every figure names its source: Gardyn's own pages first, then extension services. A plant with no figure of its own
     either borrows its nearest relative's (kin, and the app says whose) or gets no date.
   - born holds bounds, not guesses: his maps are dated, his plantings mostly aren't. When a Tell Claude note plants a
     pod, add its day here ('on') as you add the pod to data.js, so a new phone knows it too.
   - Nothing here is a yes to plant anything, and nothing here changes a map.
   All pages were read December 23, 2026. Two traps: Gardyn's older pages for Bull's Blood, Monte Carlo and purslane
   (mygardyn.com/plant-book/…) carry kale's, romaine's and watercress's numbers, so none of those is used; and Gardyn's
   chart of when to replace each plant (article 1782337) is a picture that couldn't be read. */
(function () {
const P = window.PB;
const GH = id => 'https://help.mygardyn.com/en/articles/' + id;
const GP = s => 'https://mygardyn.com/pages/grow-' + s;

P.sow = {
  src: {
    ready: ['Gardyn Help: when a seedling can move', GH(1777793)],
    leaves: ['Gardyn Help: true leaves', GH(1778753)],
    soak: ['Gardyn Help: sprouting yCubes', GH(1778497)],
    food: ['Gardyn Help: Plant Food and new yCubes', GH(1778689)],
    credit: ['Gardyn Help: yCubes that don’t sprout', GH(1777921)],
    early: ['Gardyn Help: replacing plants', GH(1782337)],
    six: ['Gardyn Help: how long plants last', GH(1782017)],
    done: ['Gardyn Help: when to remove a plant', GH(4424577)],
    calendar: ['Gardyn: the planting calendar', 'https://mygardyn.com/blogs/news/indoor-garden-seasonal-planting-calendar'],
    count: ['UMaine Extension: when days to maturity start', 'https://extension.umaine.edu/gardening/2025/09/25/when-does-days-to-maturity-start/'],
    romaine: ['Gardyn: growing romaine', GP('romaine')],
    bokchoy: ['Gardyn: growing bok choy', GP('bok-choy')],
    chard: ['Gardyn: growing Swiss chard', GP('swiss-chard')],
    kale: ['Gardyn: growing kale', GP('kale')],
    arugula: ['Gardyn: growing arugula', 'https://mygardyn.com/grow-arugula/'],
    cress: ['Gardyn: growing watercress', GP('watercress')],
    dill: ['Gardyn: growing dill', GP('dill')],
    cilantro: ['Gardyn: growing cilantro', GP('cilantro')],
    catnip: ['Gardyn: growing catnip', GP('catnip')],
    balm: ['Gardyn: growing lemon balm', GP('lemon-balm')],
    chives: ['Gardyn: growing chives', GP('chives')],
    stevia: ['Gardyn: growing stevia', GP('stevia')],
    thyme: ['Gardyn: growing thyme', GP('thyme')],
    tomato: ['Gardyn: growing cherry tomatoes', GP('cherry-tomatoes')],
    cuke: ['Gardyn: growing cucumbers', GP('cucumbers')],
    beans: ['Gardyn: growing green beans', GP('green-beans')],
    jalapeno: ['Gardyn: growing jalapeños', GP('jalapenos-inside')],
    sweet: ['Gardyn: growing sweet peppers', GP('sweet-peppers')],
    berry: ['Gardyn: growing strawberries', GP('strawberries')],
    yearly: ['UMaine Extension: growing strawberries', 'https://extension.umaine.edu/publications/2067e/'],
    runner: ['Rooting strawberry runner tips', 'https://vegcropshotline.org/article/considerations-of-growing-strawberry-plugs-by-harvesting-runner-tips/'],
    celery: ['Gardyn yCube page: Pink Celery', 'https://mygardyn.com/plant-book/pink-celery/'],
    rhs: ['RHS: growing spinach', 'https://www.rhs.org.uk/vegetables/spinach'],
    borage: ['University of Maryland Extension: borage', 'https://extension.umd.edu/resource/borage'],
    sorrel: ['University of Minnesota Extension: sorrel', 'https://extension.umn.edu/vegetables/growing-sorrel']
  },

  intro: 'Start the next plant before the old one is done, so a seat never sits empty.',
  about: '“About” marks an estimate; a day you log has none.',

  /* From the sprout to the tower, in days. Gardyn: true leaves take one to four weeks after the first leaves open, and a
     plant that has them can wait two weeks more. The planner counts on mid. */
  up: { lo: 7, mid: 14, hi: 28, wait: 14 },
  ready: 'It’s ready when it shows any one of these: true leaves, roots half an inch long, or first leaves turning yellow once a true leaf is out.',
  rooted: 'It’s ready once its roots are half an inch long.',   // a runner or a cutting has its leaves already
  soak: 'Soak the yCube for five minutes, drain the base and put the lid on. Look at it once a week, and soak it again when the wool is light green and dry.',
  apart: 'Keep it off the towers until it sprouts: Plant Food in the Tank stops seeds from sprouting.',
  done: 'Gardyn calls a plant finished when it bolts, goes many weeks without a new flower, or has root rot all through it.',
  cutoff: 21,   // days without a sprout: Gardyn credits a yCube that hasn't grown by then

  /* Days to sprout for a plant whose page has no figure: Gardyn's rough ranges by kind, and the cucamelon's own. */
  sprout: { greens: [3, 7], herbs: [5, 14], flowers: [5, 21], fruit: [5, 14], cucamelon: [7, 10] },
  /* Not started from a seed. The day it's ready then depends on roots, not leaves. */
  how: { strawberry: 'runner', mint: 'cut', 'chocolate-mint': 'cut', 'vietnamese-coriander': 'cut', 'african-blue-basil': 'cut', 'pesto-perpetuo-basil': 'cut' },
  runnerDays: 28,
  /* How many days ahead to start, where Josh's own notes set it. Otherwise: the slowest sprout, then up.mid. */
  ahead: { 'perpetual-spinach': 28, 'pink-celery': 42 },
  /* Days kept between two starts of the same plant, so the pair (or the four) never gets old together. */
  gap: { any: 14, 'perpetual-spinach': 28, cucumber: 30, 'green-beans': 24, strawberry: 28 },

  /* How long it gives once it's grown, in weeks: Gardyn's "taste it for", from each plant's own growing page. */
  runs: {
    romaine: [3, 5, 'romaine'], bokchoy: [3, 4, 'bok choy'], chard: [4, 5, 'Swiss chard'], kale: [4, 8, 'kale'], arugula: [4, 5, 'arugula'], cress: [4, 4, 'watercress'],
    dill: [4, 8, 'dill'], cilantro: [4, 8, 'cilantro'], catnip: [8, 10, 'catnip'], balm: [8, 12, 'lemon balm'], chives: [8, 12, 'chives'], stevia: [24, 24, 'stevia'], thyme: [4, 12, 'thyme'],
    tomato: [8, 16, 'cherry tomatoes'], cuke: [2, 3, 'cucumbers'], beans: [8, 10, 'green beans'], jalapeno: [8, 20, 'jalapeños'], sweet: [8, 20, 'sweet peppers'],
    borage: [4, 4, 'borage']   // Maryland's gap between sowings, for flowers without a break
  },
  run: {
    romaine: 'romaine', 'purple-bok-choy': 'bokchoy', arugula: 'arugula', watercress: 'cress', dill: 'dill', cilantro: 'cilantro', catnip: 'catnip', 'lemon-balm': 'balm', chives: 'chives', stevia: 'stevia', thyme: 'thyme',
    'yellow-cherry-tomato': 'tomato', cucumber: 'cuke', 'green-beans': 'beans', 'tam-jalapeno': 'jalapeno', borage: 'borage'
  },
  kin: {
    'red-tatsoi': 'bokchoy', 'green-tatsoi': 'bokchoy', 'tokyo-bekana': 'bokchoy', 'hon-tsai-tai': 'bokchoy', 'green-mustard': 'bokchoy', 'wasabi-greens': 'bokchoy',
    'bulls-blood': 'chard', spigarello: 'kale', 'garlic-chives': 'chives', 'mascotte-bean': 'beans', 'ground-cherry': 'tomato', 'thai-hot-pepper': 'jalapeno', 'lemon-pepper': 'jalapeno', shishito: 'sweet', 'banana-pepper': 'sweet',
    buttercrunch: 'romaine', butterhead: 'romaine', 'green-salanova': 'romaine', 'lollo-rossa': 'romaine', 'flashy-trout-back': 'romaine', muir: 'romaine', 'monte-carlo': 'romaine', breen: 'romaine', 'rouge-dhiver': 'romaine', 'magenta-lettuce': 'romaine', 'rex-lettuce': 'romaine'
  },
  /* A whole life rather than a run: days, from the sowing, the sprout or the day it went up. six is Gardyn's "most lasting
     around 6 months", for anything that keeps giving and has no figure above. */
  life: {
    'pink-celery': { from: 'sow', d: [210, 210], src: ['celery'], say: 'Gardyn: stalks from about 60 days after sowing to about seven months.' },
    'perpetual-spinach': { from: 'sprout', d: [182, 365], src: ['six', 'rhs'], say: 'Gardyn says most plants last around six months. The RHS says perpetual spinach can crop for up to a year.' },
    strawberry: { from: 'up', d: [242, 365], src: ['berry', 'yearly'], say: 'Gardyn gives strawberries six months of picking. Maine’s extension replants this kind every year.' },
    six: { from: 'sprout', d: [182, 182], src: ['six'], say: 'Gardyn says most plants last around six months. It gives no figure for this one.' }
  },
  /* No end date. */
  ever: {
    'red-sorrel': ['A perennial, with no end date. Minnesota’s extension says many gardeners still replant it every year, and to cut the seed stalks off.', 'sorrel'],
    'salad-burnet': ['A perennial, with no end date.'], mint: ['A perennial, with no end date: cut it back and it comes back.'], 'chocolate-mint': ['A perennial, with no end date: cut it back and it comes back.'],
    lemongrass: ['A perennial, with no end date.'], 'oyster-leaf': ['A perennial, with no end date.'], 'vietnamese-coriander': ['A perennial, with no end date.'], catalogna: ['A perennial, with no end date.'], 'african-blue-basil': ['A perennial, with no end date.'], 'pesto-perpetuo-basil': ['It never flowers, so it has no end date.']
  },
  /* Seed sellers count these from the day the seedling moves up, not from the sprout. */
  fromUp: ['tam-jalapeno', 'ground-cherry', 'cucamelon', 'yellow-canary-tomato', 'thai-hot-pepper'],

  /* What to do differently when starting this one, from its page in the book or Josh's own notes. */
  tip: {
    'pink-celery': 'Press the seed onto the top: celery needs light to sprout.',
    'perpetual-spinach': 'Your own seed goes half an inch deep. It’s a cluster, so keep the strongest sprout.',
    cucumber: 'Start it in the yPod it will live in. Cucumbers dislike having their roots moved.',
    'green-beans': 'The seed sits about an inch down. Keep it apart from anything else that’s sprouting.',
    nasturtium: 'It wants a well-drained start, so empty the base after the soak.',
    catnip: 'Press the seed onto the top.',
    'salad-burnet': 'It resents being moved, so start it in the pod it will live in.',
    strawberry: 'Root a runner into a yPod with its crown above the cube, then cut it from the mother plant.',
    mint: 'Root a cutting rather than waiting on seed.',
    'chocolate-mint': 'Root a cutting: it doesn’t come from seed.'
  },
  /* Something Josh said, or the book's own note, that bears on what goes in next. */
  say: {
    borage: { p: 'catnip', t: 'On November 23 you were thinking of catnip for this seat, once the borage has flowered.' },
    'tom-1': { t: 'Before you start two: the book’s note is that one tomato instead of two would free four outer pods.' },
    'tom-2': { t: 'Before you start two: the book’s note is that one tomato instead of two would free four outer pods.' }
  },
  /* A bed renewed a plant or two at a time, whichever looks weakest, rather than seat by seat. */
  bed: { strawberry: ['Strawberries', 'one of your strawberries, whichever looks weakest'] },

  /* When each pod went into its tower. by: it was on the map of that day already. between: on the second map and not on the
     first. dome: moved up from the dome in the Nov 2 re-seating. on: the day itself. July 31 stands for the July map, which
     has no day on it. */
  born: Object.assign({},
    ...['spin-l1', 'spin-c1', 'spin-c2', 'spin-r2', 'rtat-a', 'rtat-b'].map(id => ({ [id]: ['by', '2026-09-08'] })),
    ...['gtat-a', 'gtat-b', 'celery-a', 'celery-b', 'dill', 'borage', 'mint', 'purslane', 'bb-a', 'bb-b', 'buttercrunch', 'butterhead', 'tam-1'].map(id => ({ [id]: ['between', '2026-09-08', '2026-10-27'] })),
    ...['sorrel', 'salanova', 'lollo', 'romaine', 'flashy', 'burnet', 'nasturtium', 'gcherry', 'cucamelon'].map(id => ({ [id]: ['dome', '2026-11-02', '2026-11-05'] })),
    ...['tom-1', 'tom-2', 'cuke-1', 'cuke-2', 's1', 's2', 's3', 's4', 's5', 's6'].map(id => ({ [id]: ['by', '2026-07-31'] })),
    ...['s7', 's8', 's9', 's10', 's11'].map(id => ({ [id]: ['between', '2026-07-31', '2026-10-27'] })),
    { chocmint: ['on', '2026-10-24'] }),
  /* In the dome on the map of this day, with no day for the sowing, and anything he's said since. */
  dome: { 'bean-1': ['2026-11-02', 'If this is the bean that isn’t doing well, log it under Plant trouble.'] },
  /* Plants he said were failing and hasn't mentioned since. The planner asks once, and any answer ends it. */
  check: [{ d: '2026-12-10', pods: ['borage', 'dill', 'celery-a'], t: 'On December 10 these had fallen over, after a new Column came loose at the bottom and ran dry. The planner counts on them until you say.' }],

  /* What "How the dates are worked out" says on the page. */
  rules: [
    ['When it went in', 'the day you set, or the day you moved it up here. Without one, your dated maps: the planner takes the middle of what they allow.'],
    ['When it’s grown', 'the days its page gives, counted from the sprout. Gardyn’s planting calendar counts a first harvest that way, with “an extra week or two for sprouting,” and Maine’s extension does the same for most seeded crops.'],
    ['How long it gives', 'the weeks on Gardyn’s own page for that plant, or for its nearest relative. A plant with no figure that keeps giving gets Gardyn’s “most last around six months.”'],
    ['When to start the next', 'early enough to move up about when the old one is usually done: the slowest sprout on its page, then two weeks to true leaves.'],
    ['Several at once', 'a few every two weeks, the most pressing first, and one of a pair at a time, so a pair never gets old together. Gardyn suggests renewing about a quarter of a tower each month.'],
    ['What your map has coming', 'a step with a day sets its own dates. A plant the map still has to sow is listed in time for that day, however many others there are, and one that comes out then is done that day.'],
    ['What beats all of it', 'what you log. Mark a plant slowing down or bolting and its next one goes to the top. After two of a kind, the planner uses how long yours lasted.']
  ]
};
})();
