/* Plant trouble: what can be logged when a plant struggles or dies, what to look at next, and the fungus gnat guide.
   The log itself lives on the phone (pb:trouble); src/app.js reads this file and does the counting.
   House rules for this file:
   - Every claim names its source. Gardyn's Help Center first, then extension services and the product's own label.
   - Nothing here says why a plant died. A check says what to look at and what each answer would point to.
   - The ids under signs, stages, around and gnat.how are stored in the log: add new ones, never rename them.
   All pages were read December 22, 2026. */
(function () {
const P = window.PB;
const GH = id => 'https://help.mygardyn.com/en/articles/' + id;

P.trouble = {
  src: {
    gnats: ['Gardyn Help: fungus gnats', GH(1779905)],
    prevent: ['Gardyn Help: preventing pests', GH(1779265)],
    roots: ['Gardyn Help: checking and trimming roots', GH(1771393)],
    remove: ['Gardyn Help: when to remove a plant', GH(4424577)],
    refresh: ['Gardyn Help: Tank Refresh', GH(1788097)],
    algae: ['Gardyn Help: green algae', GH(1777217)],
    hairs: ['Gardyn Help: root hairs', GH(1781953)],
    sprouts: ['Gardyn Help: sprouts turning yellow or dying', GH(4329473)],
    zones: ['Gardyn Help: light zones', GH(11547329)],
    beans: ['Gardyn: how to grow green beans indoors', 'https://mygardyn.com/pages/grow-green-beans'],
    hydro: ['Gardyn: common hydroponic problems', 'https://mygardyn.com/blogs/news/troubleshooting-common-hydroponic-problems'],
    uc: ['UC IPM: fungus gnats', 'https://ipm.ucanr.edu/home-and-landscape/fungus-gnats/'],
    csu: ['Colorado State: fungus gnats', 'https://agsci.colostate.edu/agbio/ipm-pests/fungus-gnats'],
    csuCool: ['Colorado State Extension 5.584', 'https://apps.web.maine.gov/dacf/php/gotpests/bugs/documents/fungus-gnats-col.pdf'],
    uconn: ['UConn: fungus gnats', 'https://ipm.cahnr.uconn.edu/wp-content/uploads/sites/3216/2023/10/2023fungusgnatsfinal.pdf'],
    uconnRot: ['UConn: root rot diseases', 'https://ipm.cahnr.uconn.edu/root-rot-diseases-of-greenhouse-crops/'],
    bits: ['Mosquito Bits label (EPA)', 'https://www3.epa.gov/pesticides/chem_search/ppls/006218-00086-20211213.pdf'],
    npic: ['National Pesticide Information Center: Bt', 'https://npic.orst.edu/factsheets/btgen.html'],
    sns: ['Sierra Natural Science: SNS-203', 'https://sierranaturalscience.com/shopping/natural-pesticides/203-drench-pest-control/'],
    psu: ['Penn State Extension: Pythium', 'https://extension.psu.edu/pythium'],
    umn: ['University of Minnesota Extension: snap bean seedlings', 'https://apps.extension.umn.edu/garden/diagnose/plant/vegetable/snapbean/seedlingcollapsed.html'],
    fao: ['FAO: crop salt tolerance', 'https://www.fao.org/3/Y4263E/y4263e0e.htm'],
    aspca: ['ASPCA: cleaning something off a pet', 'https://www.aspca.org/news/pet-decontamination-home-what-do-after-exposure'],
    merck: ['Merck Veterinary Manual: essential oils', 'https://www.merckvetmanual.com/toxicology/toxicoses-from-household-hazards/toxicoses-from-essential-oils-in-animals']
  },

  intro: 'When a plant struggles or dies, log it here or from its seat. The book keeps what you saw, asks again in a few days, and counts what repeats.',
  note: 'These are counts from your log, not a diagnosis.',

  /* What you can see. doc: the Plant Doctor page that goes with it. */
  signs: [
    { id: 'wilt', label: 'Wilting', doc: 'wilt' },
    { id: 'yellow', label: 'Yellow leaves', doc: 'yellow' },
    { id: 'crisp', label: 'Brown, crispy edges', doc: 'tips' },
    { id: 'stem', label: 'Soft or dark stem' },
    { id: 'stall', label: 'Stopped growing' },
    { id: 'fuzz', label: 'Fuzz or mold' },
    { id: 'bugs', label: 'Bugs or webbing', doc: 'bugs' },
    { id: 'shrivel', label: 'Sprout shriveled', doc: 'sprouts' }
  ],
  stages: [['sprout', 'Sprout'], ['grow', 'Growing'], ['fruit', 'Flowering or fruiting']],
  around: [['tom', 'Below a tomato'], ['pp', 'In a printed pod'], ['mist', 'In the humidifier’s mist'], ['new', 'Moved or planted that week']],

  /* Losses already in the book, from the October 27 notes (fruiting map v8). They count alongside the log;
     an entry you log yourself for the same plant, seat and week takes the record's place. */
  record: [
    { id: 'rec-bean-f4r', rec: true, p: 'green-beans', label: 'Green Bean', at: 'F4R', d: '2026-10-27', st: 'lost', rt: 'bad', gn: '', ar: ['tom'], sy: [] },
    { id: 'rec-bean-f5l', rec: true, p: 'green-beans', label: 'Green Bean', at: 'F5L', d: '2026-10-27', st: 'lost', rt: 'bad', gn: '', ar: ['tom'], sy: [] },
    { id: 'rec-bean-f6r', rec: true, p: 'green-beans', label: 'Green Bean', at: 'F6R', d: '2026-10-27', st: 'lost', rt: 'bad', gn: '', ar: ['tom'], sy: [] }
  ],
  recordNote: 'The October 27 losses come from the book’s own notes. One of the two on the right also hung in the humidifier’s mist.',

  /* What to look at next. The app picks the ones that fit an entry (trChecks in src/app.js) and fills in the
     dates, seats and names; t is the heading, s the words, src the sources above. */
  checks: {
    roots: { t: 'Look at the roots', s: 'Lift the yCube out of its yPod. Healthy roots are creamy white. Rot is brown to black and slimy, falls apart in your fingers and often smells rotten.', src: ['roots'], doc: 'rot' },
    rot: { t: 'Trim the rot, or retire it', s: 'Cut away the slimy roots, and clean the scissors before the next plant. If the whole root mass is rotten, Gardyn says it’s time to retire the plant.', src: ['roots'], doc: 'rot' },
    gnatlook: { t: 'Check for gnats', s: 'Look for small dark flies running over the rockwool. For larvae, lay a ¼-inch slice of raw, peeled potato on the wool and look under it a day or two later.', src: ['csu'] },
    gnatplan: { t: 'Start on the gnats, and still check the roots', s: 'The larvae feed on roots, worst in seedlings and young plants. But rotten roots attract pests too, so gnats beside a sick plant don’t say which came first.', src: ['uc', 'remove'] },
    tomato: { t: 'Look for tomato roots', s: 'See whether the tomato above has grown roots down into this yPod. Gardyn says to trim them back into their own yPod, and to clear any roots blocking the drainage.', src: ['roots'] },
    salt: { t: 'Compare the strawberries', s: 'The FAO’s crop table puts beans and strawberries at the same low limit for salt at the roots (1.0 dS/m). If the strawberries on this Tank look well, salt alone doesn’t explain this one. If their leaf edges are burning too, Gardyn says to Refresh the Tank early.', src: ['fao', 'refresh'] },
    seat: { t: 'This seat has a history', s: 'Rotten roots can get stuck in the Columns, so clear this one right out before anything else goes in.', src: ['remove'] },
    light: { t: 'It’s dimmer here than it likes', s: 'Gardyn’s fallback is one zone lower than the plant’s own.', src: ['zones'] },
    finished: { t: 'It may just be finished', s: '', src: [] },
    damp: { t: 'Look at the base of the stem', s: 'Damping off turns the stem dark at the base, and the seedling can tip over there. For a sprout that shrivels whole, Gardyn’s usual reasons are Plant Food too early, or too much water in its first weeks.', src: ['umn', 'sprouts'], doc: 'sprouts' },
    cold: { t: 'Check the temperature at the plant', s: '', src: [] },
    wilt: { t: 'Notice when it wilts', s: 'A plant that wilts by day and recovers overnight can have root rot. A day or two of wilting after a move is normal, and above 85°F plants wilt even with plenty of water.', src: ['psu', 'hydro'], doc: 'wilt' },
    tank: { t: 'Look at the last Tank Refresh', s: 'Gardyn says to Refresh early when leaves turn yellow, their edges burn, or the tissue between the veins yellows.', src: ['refresh'], doc: 'yellow' },
    bugs: { t: 'Find out which bug', s: 'Hold white paper under a leaf and tap. Specks that walk are spider mites. Clusters under the leaves and on new growth are aphids.', src: [], doc: 'bugs' },
    fuzz: { t: 'Mold, or root hairs?', s: 'White fuzz on the roots is root hairs, and Gardyn calls them a good sign. Fuzz on the wool, the crown or a dead leaf is mold: take the dead bits out and keep the air moving.', src: ['hairs'], fix: 'algae' },
    clear: { t: 'Clear the seat', s: 'Take the whole plant out, roots and all. Gardyn says rotten roots attract pests and get stuck in the Columns.', src: ['remove'] }
  },
  /* A plant that has done its job, in Gardyn's own numbers. The rest use how each plant gives (src/harvest.js). */
  finished: { 'green-beans': ['Gardyn gives its green beans 8–10 weeks of picking, with most of the crop at once. One that fades after a good crop may be done, and that isn’t a loss.', 'beans'] },
  coldWhy: { 'green-beans': ['Cold costs a bean its flowers.', 'beans'] },

  /* ---------- The fungus gnat guide ---------- */
  gnat: {
    intro: 'The adults are a nuisance and don’t hurt a plant. Their larvae live in the wet rockwool and feed on roots, so it takes both halves: cards for the adults, and rounds for the larvae.',
    introSrc: ['gnats', 'uc'],
    know: [
      ['The adults', 'Dark, delicate flies like tiny mosquitoes, about 1/16 to 1/8 inch long. They run over the wool and gather near the light. Stouter ones with short antennae are shore flies.', ['uc']],
      ['The larvae', 'Clear to white, no legs, and a shiny black head.', ['uc']],
      ['The potato test', 'Lay a ¼-inch slice of raw, peeled potato on the wool, and look under it 24 to 48 hours later. Three to five larvae on a slice is enough to hurt young plants.', ['csu']]
    ],
    /* every: days between rounds. rounds: how many cover a full life cycle. */
    how: {
      bti: { name: 'Mosquito Bits', short: 'Mosquito Bits, weekly', every: 7, rounds: 3, act: 'Wet the wool with Mosquito Bits tea',
        say: 'BTi, the bacterium in Mosquito Bits, kills the larvae that eat it. Mix 4 tablespoons into a gallon of water, soak it 30 minutes, skim off the granules, and wet the top of each yCube’s rockwool. The label says to repeat it weekly for three weeks, and again if the gnats come back. It works on larvae for only about two days, so the later rounds catch the ones that hatch in between.',
        care: 'Gardyn’s page doesn’t mention BTi, and the label’s gnat directions are for pots of soil or growing media, not a hydroponic Tank, so keep it to the top of the wool. The National Pesticide Information Center says Bt is low in toxicity to people and other mammals, though some products irritate eyes and skin.',
        src: ['bits', 'uconn', 'npic'] },
      sns: { name: 'SNS-203', short: 'SNS-203, every 3 days', every: 3, rounds: 7, act: 'Treat the wool with SNS-203',
        say: 'Gardyn’s own pick: treat the top of each yCube’s rockwool with an organic drench (it links SNS-203, made with clove and rosemary oil), and repeat every three days until there are no more pests and no new damage. Mix it by its label. Seven rounds cover about 18 days, one full life cycle at 75°F.',
        care: 'The maker says it’s safe up to the day of harvest, and to clear a hydroponic system out after using it, so plan a Tank Refresh after the last round.',
        src: ['gnats', 'sns', 'uc'] }
    },
    setup: ['Put a yellow sticky card at the wool on each tower, out of the cat’s reach. Cards catch adults and keep the score; on their own they won’t end it.', ['csu']],
    cycle: ['Why the dates matter: UC puts a full life cycle at about 17 days at 75°F, and Colorado State says three to four weeks at 65–75°F. One round misses whatever hatches next.', ['uc', 'csuCool']],
    steps: {
      potato: ['Look under the potato slice', 'Count the larvae, then throw the slice out.'],
      card: ['Count the card', 'Write the number down and put up a fresh card. Falling week by week is the sign it’s working.'],
      last: ['One more look', 'In a cooler room a full cycle can run to four weeks, so check the card once more before you call it done.']
    },
    keep: [
      ['Cover wet wool: a yCover on every yCube that has true leaves, a Cap on every open slot. Algae on lit, wet rockwool draws pests.', ['algae', 'prevent']],
      ['Take out dead leaves, and trim unhealthy roots.', ['prevent']],
      ['Look every plant over once a week. Every three or four days gives you the best chance of catching a pest early.', ['prevent']],
      ['Keep potted houseplants away from the towers: pests live in their soil.', ['prevent']],
      ['Don’t leave a rotting plant in place. Rotten roots attract pests.', ['remove']]
    ],
    blame: 'Gnats beside a sick plant don’t say which came first. Their larvae feed on roots and open them to infection, but UC says too much or too little water and root rot are much more common causes of a wilted plant, and Gardyn says rotten roots attract pests. UConn says nobody knows how much the gnats spread root rot. So treat the gnats, and look at the roots too.',
    blameSrc: ['csu', 'uc', 'remove', 'uconnRot'],
    cat: [
      ['If a sticky card gets on the cat, the ASPCA says to work in a little vegetable oil or butter, leave it 5 to 10 minutes while you watch, then wash with dish soap and rinse. Its Poison Control line is (888) 426-4435.', ['aspca']],
      ['SNS-203 is made with clove and rosemary oil. The maker calls it safe around pets when used as directed. Merck’s veterinary manual says cats are more sensitive to essential oils than dogs are, so keep the cat out of the room while you treat.', ['sns', 'merck']]
    ]
  }
};
})();
