/* Parts and supplies: everything Gardyn makes or sells for a Home 3.0, what it costs, how Gardyn says
   to use it, what it is made of, and what can stand in for it. Read from Gardyn's store and Help Center
   on December 7, 2026; the full report is "Gardyn Products - Parts, Supplies and What Replaces Them"
   in the Gardyn project. Facts only: nothing here changes a dose, a seat or a map. */
(function () {
const P = window.PB;
const GH = id => 'https://help.mygardyn.com/en/articles/' + id;
const STORE = ['Gardyn store catalog', 'https://mygardyn.com/products.json?limit=250'];
const FAQ = ['Gardyn FAQ', 'https://mygardyn.com/pages/faq'];
const BBB = ['Owner complaints and Gardyn’s replies (BBB)', 'https://www.bbb.org/us/md/bethesda/profile/food-manufacturing-equipment/gardyn-inc-0241-236061632/complaints'];
const GOE = ['Garden of Eden open firmware', 'https://github.com/iot-root/gardyn-of-eden'];
const FCC = ['Gardyn’s FCC report, model GH-A02', 'https://fcc.report/FCC-ID/2AVEEGHA02/6239956.pdf'];

P.supplies = {
  checked: 'December 7, 2026',
  intro: 'Everything Gardyn sells for your Home 3.0 towers: what each part does, what it costs today, how Gardyn says to use it, and what can stand in for it. Gardyn no longer sells the Home 3 new, but every part it sells for one is in stock, and its repair guides still name it.',
  short: [
    ['Check your firmware.', 'In Kelby, Settings, then Advanced: look for 627 or later. Gardyn says 619 fixes the 2026 security holes; CISA lists everything below 627 as affected.'],
    ['Ask support for two water-level sensors.', 'Gardyn doesn’t sell them, but it has sent them free to owners out of warranty. support@mygardyn.com.'],
    ['Free shipping starts at $49.99.', 'Under it, $9.99 an order. An eleventh $4.99 yCube ships the lot free and costs less than ten plus shipping.'],
    ['Home 4 Columns fit a Home 3,', 'at the same price, with seals that stop crust and light. Buy those if a Column ever cracks.'],
    ['Watch for the open-box Home 3.', '$349 with a 3-year warranty, and it includes the lid, lights and sensors Gardyn won’t sell. Sold out on December 6.']
  ],
  sections: [
    { id: 'tower', name: 'Your Home 3.0', blurb: 'What’s inside each tower, what Gardyn says about it, and what to do when it fails.' },
    { id: 'parts', name: 'Parts Gardyn sells', blurb: 'Everything in Gardyn’s store that fits a Home 3. No price has changed since November 8.' },
    { id: 'supplies', name: 'Supplies', blurb: 'What goes in the Tank and the yPods. Gardyn’s doses are Gardyn’s; your own routine may differ, and that’s fine.' },
    { id: 'acc', name: 'Accessories', blurb: 'The plastic and silicone extras. This is where printing beats Gardyn by 90% or more, with no warranty risk.' },
    { id: 'member', name: 'Membership and Kelby', blurb: 'What the membership buys in December 2026, and what keeps working without it.' },
    { id: 'buy', name: 'Buying smart', blurb: 'When you do buy from Gardyn, how to pay less.' },
    { id: 'after', name: 'Warranty, security and the end', blurb: 'The fine print, the firmware, the power bill, and where it all goes someday.' }
  ],
  /* Every part in Gardyn's store that fits a Home 3 (catalog read December 7, 2026). */
  parts: [
    ['Home 1–3 Water Pump', '$49.99'],
    ['Pump Support Holder', '$14.99'],
    ['Home 1–4 Water Tank', '$124.99'],
    ['Home 1–4 Power Supply', '$99.00'],
    ['Home 3 Column, or the Home 3 & 4 Column', '$124.99, or 3 for $299.99'],
    ['Top Module; Metal Rod', '$14.99 each'],
    ['Column Irrigation Hose; Divider to Column Hose; Pump to Divider Hose', '$14.99 each'],
    ['Hose Connector, 3-pack', '$10.99'],
    ['Top Plug, 3-pack', '$9.99'],
    ['yPods', '2 for $14.99 · 4 for $24.99 · 10 for $49.99 · 30 for $129.99'],
    ['Gardyn Home Lid (board, pump and electronics)', 'Listed at $0.00, unavailable']
  ],
  notSold: 'Not sold at all: the light bars, both sensors, the cameras, the lid controller, a Home 3 wooden cap, the blue divider, the blades and the lid locks. For those, Gardyn says to email support@mygardyn.com.',
  partsSrc: [STORE, ['Gardyn: Replacement Parts', 'https://mygardyn.com/collections/replacement-parts'], ['Gardyn Help: How Do I Get a Replacement Part', GH(1771457)]],
  items: [
    /* ---------- Your Home 3.0 ---------- */
    { id: 'glance', sec: 'tower', name: 'The tower at a glance', gist: '24 × 12 × 64 inches, 30 yPods, a 5-gallon Tank, two light bars on one 180-watt brick.', body: `
<table class="sp-spec"><tbody>
<tr><th>Tell it’s a 3</th><td>Dark wood lid (rubberwood, which Gardyn spells “Hevia”) and no grey seals on the Columns</td></tr>
<tr><th>Size</th><td>24 in wide, 12 in deep, 64 in tall</td></tr>
<tr><th>Plants</th><td>3 Columns, 30 yPods</td></tr>
<tr><th>Tank</th><td>5 gallons; the same Tank fits Home 1 to 4</td></tr>
<tr><th>Lights</th><td>Two full-spectrum bars. Gardyn’s FAQ says 60\u00a0W; its one surviving Home 3 page says 40\u00a0W, but that table is copied from the Home 4.</td></tr>
<tr><th>LED life</th><td>50,000 hours, about 8.5 years at 16 hours a day</td></tr>
<tr><th>Power</th><td>One brick for lights and pump: 24\u00a0V, 7.5\u00a0A, 180\u00a0W</td></tr>
<tr><th>Energy</th><td>About 54 to 68\u00a0kWh a month at 14 to 16 Boost hours (our math; the FAQ gives 26 to 68 across models)</td></tr>
<tr><th>Sensors</th><td>Water level and temperature/humidity. No pH or Plant Food sensor: Kelby times fixed doses and can’t tell what’s in the Tank.</td></tr>
<tr><th>Cameras</th><td>Two, on the light bars, a photo every half hour. Off under Settings, Advanced, Gardyn Cameras.</td></tr>
<tr><th>Brain</th><td>A Raspberry Pi Zero under the lid (per the Garden of Eden project)</td></tr>
<tr><th>Wi-Fi</th><td>2.4\u00a0GHz only</td></tr>
<tr><th>Room</th><td>50 to 95\u00a0°F, indoors</td></tr>
</tbody></table>`,
      src: [['Gardyn Help: Which Gardyn Model Do I Have?', GH(1772353)], FAQ, ['Gardyn Help: How Long Do the LED Lights Last?', GH(1771585)], ['Gardyn Help: How Gardyn’s Cameras Work', GH(1773313)], FCC, GOE, ['Bob Vila’s six-month Home 3.0 test', 'https://www.bobvila.com/articles/gardyn-review/']] },

    { id: 'lights', sec: 'tower', name: 'Light bars', price: 'Not sold', tag: ['Stay with Gardyn’s', 'ok'], gist: 'Boost 14 to 16 hours a day. The FAQ covers the lights for 36 months.', body: `
<ul><li><b>Modes:</b> Off, Dimmed or Boost (full brightness). Kelby recommends 14 to 16 Boost hours; 17 or more stresses plants; and Gardyn says not to swap Boost hours for dimmed ones.</li>
<li><b>A constant buzz</b> means the lights are running below Boost. Gardyn’s fix: Boost only, 14 hours a day.</li>
<li><b>One bar dark:</b> take off the upper and lower blades, reseat the light-bar cables, then swap left and right to see if the fault follows the bar.</li>
<li><b>Replacement:</b> not sold. Gardyn’s FAQ covers the lights “for a period of 36 months from the date of original delivery”, longer than the warranty page’s 24 months for towers bought before August 10, 2026. Quote the FAQ to support if a bar dies.</li></ul>
<p><b>Instead:</b> nothing proven. No owner has documented other bars on a Home 3, and Gardyn publishes no efficiency figure to beat.</p>`,
      src: [['Gardyn Help: Lighting and Watering in the App', GH(1776193)], ['Gardyn Help: Troubleshooting the Lights', GH(1772609)], FAQ, ['Gardyn warranty', 'https://mygardyn.com/pages/warranty']] },

    { id: 'pump', sec: 'tower', name: 'Pump', price: '$49.99', tag: ['Stay with Gardyn’s', 'ok'], gist: 'Keep the Tank at least half full so it never gulps air.', body: `
<ul><li><b>The path:</b> pump, a hose to the blue divider under the lid, a hose to each Column’s bottom connector, then up the back of each Column to the top. Water cascades down from there.</li>
<li><b>Air lock:</b> “air can get inside the pump” when the Tank runs low. Gardyn’s only priming step: move the pump up and down three or four times in its white holder.</li>
<li><b>Watering:</b> a manual cycle stops itself after 15 minutes. Gardyn publishes no flow, voltage or default schedule.</li>
<li><b>Replacement:</b> Home 1–3 Water Pump $49.99, holder $14.99. Leave the clear gel on new connectors; it’s food-safe.</li></ul>
<p><b>Instead:</b> stay with Gardyn’s. The lid drives the pump with a pulsed signal, and no owner has proven a generic pump on it.</p>`,
      src: [['Gardyn Help: Troubleshooting Pump Issues', GH(1788865)], ['Gardyn Help: Replacing Your Gardyn Pump', GH(1788801)], ['Gardyn Help: Troubleshooting Watering Issues', GH(1788673)], GOE] },

    { id: 'level', sec: 'tower', name: 'Water-level sensor', price: 'Not sold', tag: ['Ask support', 'due'], gist: 'Both of yours are gone. Gardyn has sent these free to owners out of warranty.', body: `
<ul><li><b>What it is:</b> an ultrasonic sensor under the lid that measures down to the water.</li>
<li><b>Why they fail:</b> “backsplash can hit the sensor” during a Tank Top-off, and “Debris from plant food can also get stuck to the sensor over time.” Wipe it with a damp cloth and water only. There’s no calibration.</li>
<li><b>The swap:</b> Phillips screwdriver, two screws, a 4-prong connector, wires up and <b>the red wire on the left</b>. Reversed, it “will permanently damage the component” and the whole lid has to go. First readings take about an hour.</li>
<li><b>Getting one:</b> not sold. In October 2025 Gardyn offered a free sensor to an owner whose 2022 tower was out of warranty. One owner says a replacement failed too, so read the part number printed on your old one first: the model the open firmware project names can’t read anything closer than 28\u00a0cm (about 11 inches).</li></ul>
<p><b>Ask:</b> email support@mygardyn.com for two sensors and, in case, a lid price.</p>`,
      src: [['Gardyn Help: Replacing Your Water Level Sensor', GH(1788929)], ['Gardyn Help: Missing or Incorrect Water Level', GH(1788737)], BBB, GOE, ['DYP-A01-V2.0 manual', 'https://manualmachine.com/waterproof/dypa01v20/17921857-user-manual']] },

    { id: 'alarm', sec: 'tower', name: 'A level alarm of your own', price: 'about $17–21', tag: ['Build one', 'rep'], gist: 'A sensor outside the Tank that pings your phone at the refill line. Nothing touches the lid.', body: `
<ul><li><b>The clean one:</b> a non-contact level switch taped to the outside of the Tank wall at the refill line (DFRobot SEN0204, $11.90, senses through walls up to 13 mm) and a small Wi-Fi board (Seeed XIAO ESP32C3, about $5) that pings your phone. Nothing inside the Tank, nothing in sight.</li>
<li><b>With gallons:</b> a waterproof ultrasonic module that can see to 3\u00a0cm (DFRobot A02YYUW, $15.90) at the fill opening on the same board. Calibrate it one measured gallon at a time.</li>
<li><b>Simplest:</b> a printed dipstick in opaque PETG, marked one measured gallon at a time.</li></ul>
<p>Untested on Gardyn’s opaque Tank, so tape the switch on and test before fixing it. A 5-volt switch needs a two-resistor divider into a 3.3-volt board. No warranty risk: the lid never knows. This joins the reed-switch float idea under Greener, Also on the workbench.</p>`,
      src: [['DFRobot SEN0204', 'https://www.dfrobot.com/product-1493.html'], ['DFRobot SEN0311 (A02YYUW)', 'https://www.dfrobot.com/search-sen0311.html'], ['r/Gardyn: Water level hack', 'https://www.reddit.com/r/Gardyn/comments/1wab0ud/water_level_hack/']] },

    { id: 'th', sec: 'tower', name: 'Temperature and humidity sensor', price: 'Not sold', tag: ['Ask support', ''], gist: 'Gardyn’s swap guide: power off, holes facing you, red wire on the right.', body: `
<p>Gardyn publishes how to swap it (tweezers, holes facing you, <b>red wire on the right</b>, up to an hour for readings) but doesn’t sell the part. For humidity at strawberry height, your separate hygrometer is the better reading anyway.</p>`,
      src: [['Gardyn Help: Replacing Your Temperature & Humidity Sensor', GH(1772481)]] },

    { id: 'lid', sec: 'tower', name: 'The lid, Wi-Fi and the button', price: 'Not sold', tag: ['Ask support', ''], gist: 'It runs the last saved schedule when Wi-Fi drops. A whole new lid is Gardyn’s usual fix.', body: `
<ul><li><b>Offline,</b> the tower “keeps running on the last schedules saved”, but you can’t change them until it reconnects. In a long power cut, water by hand.</li>
<li><b>The round silver button:</b> one press turns the lights on or off until their next scheduled time. Holding it starts pairing mode (the lights blink three times); Gardyn says avoid that unless asked.</li>
<li><b>Reboot:</b> off at the main switch for 10 to 30 seconds, then wait 5 minutes.</li>
<li><b>The 4-character code</b> under the small wooden cap matches the tower’s “GardynXXXX” network name, handy with two towers.</li>
<li><b>Never take the wood top off the lid:</b> it breaks the seal and voids the warranty.</li>
<li><b>Replacement:</b> the lid holds the pump, sensors and controller, so Gardyn often replaces the whole lid. It isn’t sold; one owner was quoted $190 in 2025, then sent one free.</li></ul>`,
      src: [['Gardyn Help: Power or WiFi Outage', GH(1772097)], ['Gardyn Help: The Round Silver Button', GH(4330561)], ['Gardyn Help: Troubleshooting Pairing Issues', GH(1772033)], ['Gardyn Help: Your 4-Character Code', GH(1771969)], BBB] },

    { id: 'brick', sec: 'tower', name: 'Power supply', price: '$99.00', tag: ['Stay with Gardyn’s', 'ok'], gist: '24\u00a0V, 7.5\u00a0A, 180\u00a0W. Steady green is healthy; blinking means replace it.', body: `
<ul><li><b>The rating</b> any brick must meet, from Gardyn’s FCC filing: 24 volts DC, at least 7.5 amps, 180 watts.</li>
<li>“Gardyn Studio power supplies should NEVER be used on a Gardyn Home!”</li>
<li><b>Out of warranty, if Gardyn is out of stock:</b> an industrial 24-volt brick of at least 7.5 amps (Mean Well class, about $72) with the Gardyn plug spliced on. Check the polarity with a meter first. It saves only about $27, so it’s a backup plan, not a bargain. Skip the $12 lookalikes.</li>
<li>A grounded outlet and a surge protector are cheap insurance on island power.</li></ul>`,
      src: [FCC, ['Gardyn Help: Troubleshooting Power Issues', GH(1772225)], ['Mean Well GST220A24-R7B', 'https://www.masterelectronics.com/en/mean-well/gst220a24r7b-48236191.html']] },

    { id: 'tank', sec: 'tower', name: 'Tank', price: '$124.99', tag: ['Keep yours', 'ok'], gist: 'The same Tank fits Home 1 to 4. Baking soda and a soft sponge, never soap.', body: `
<p>ABS plastic, 5 gallons. At each Tank Refresh, clean it with water, a soft sponge and a sprinkle of baking soda; never lift a full Tank. No third-party Tank exists, and owners don’t report them cracking. Keep it out of direct sun to slow algae.</p>`,
      src: [['Gardyn Help: Tank Refresh', GH(1788097)], STORE] },

    { id: 'columns', sec: 'tower', name: 'Columns and hoses', price: '$124.99 a Column', tag: ['Home 4 fits', 'due'], gist: 'Home 4 Columns fit a Home 3 at the same price, with seals against crust and light.', body: `
<ul><li><b>“Gardyn Home 4 columns fit on Gardyn Home 3.”</b> The store sells them as Home 3 & 4 Columns, $124.99 or three for $299.99, with a new top module and hose. Their grey seals “block light and help prevent salt deposits”, the crust that opens seams in older Columns. If one ever cracks, buy that one.</li>
<li><b>Hoses</b> are $14.99 each. A kinked pump hose can be trimmed, but “you can’t lengthen it again once cut”.</li>
<li><b>Leaks,</b> by Gardyn’s list: a hose in front of a yPod, a yCube or yPod not seated all the way, leaf drip, root clogs, crust. Move the yPods around: if the leak moves with one, it’s that pod.</li>
<li><b>Don’t print Columns.</b> A five-foot printed water channel is the one place a print defect floods the floor.</li></ul>`,
      src: [['Gardyn Help: Which Columns Work With My Device?', GH(4435201)], ['Gardyn Help: Troubleshooting Leaking Columns', GH(1788993)], ['Gardyn Help: Troubleshooting Watering Issues', GH(1788673)], STORE] },

    /* ---------- Supplies ---------- */
    { id: 'plantfood', sec: 'supplies', name: 'Plant Food', price: '$19.99', gist: 'Gardyn’s doses: Sprout 1/4, Standard 1/2, fruiting 1 teaspoon per gallon.', body: `
<ul><li><b>Price:</b> $19.99 for half a pound of dry powder. Members: $12.99 on the membership pages, though the Help Center still says $11.94 or 6 credits. On December 10, 2026 a bottle cost you 6 credits in Kelby. On its own it pays $9.99 shipping, half its price again; Subscribe &amp; Save ships it free.</li>
<li><b>Keeps</b> 2 years unopened, 1 year opened. Gardyn says a bottle lasts 3 to 6 months.</li>
<li><b>Gardyn’s doses:</b> none while seeds germinate (“plant food can actually hinder germination”). <b>Sprout dose</b> 1/4 teaspoon per gallon. <b>Standard dose</b> 1/2 teaspoon per gallon. Mature, blooming and fruiting plants 1 teaspoon per gallon.</li>
<li><b>How:</b> dissolve it in a gallon of warm water first, dose only the water you add, and no “catch-up” dosing after a plain-water Top-off. A Tank Refresh “does not reset your dosage”.</li>
<li><b>Two labels:</b> the white bottle is 7-3-11; older green bottles are 8-5-13. Read yours.</li></ul>
<p><b>Instead:</b> your Plant Food alternatives research, still your call.</p>`,
      src: [['Gardyn: Plant Food', 'https://mygardyn.com/products/plant-food'], ['Gardyn Help: Buying Plant Food', GH(1778177)], ['Gardyn Help: What is the plant food made of?', GH(1778049)], ['Gardyn Help: Sprout dose', GH(2526145)], ['Gardyn Help: Standard dose', GH(10630401)], ['Gardyn Help: Tank Top-off', GH(1777985)], ['Gardyn Help: Tank Refresh', GH(1788097)]] },

    { id: 'hydroboost', sec: 'supplies', name: 'HydroBoost', price: '$49.99', tag: ['Replaced', 'ok'], gist: 'Citric acid, saponins and limonene. PHLO pH Down has stood in since November.', body: `
<ul><li><b>Price:</b> $49.99 for 250\u00a0mL, about 20¢ a mL. No member price. It sits exactly on the free-shipping line.</li>
<li><b>What’s in it:</b> “citric acid, triterpenic saponins, and limonene”. Gardyn says it lowers pH and keeps the tower clean, but it “will not remove unwanted growth already present”.</li>
<li><b>Gardyn’s dose,</b> per full Tank, weekly, after the Plant Food: 2 teaspoons (10\u00a0mL) for standard water, 4 (20\u00a0mL) hard, 1 (5\u00a0mL) filtered or naturally soft. Up to every 3 days with big plants. Gardyn gives teaspoons and mL side by side.</li>
<li><b>Safety:</b> don’t use it on stainless steel; keep it from children; rinse skin with water.</li>
<li><b>Keeps</b> 2 years; a bottle lasts about 6 to 8 months.</li></ul>
<p><b>Instead:</b> PHLO pH Down, $30 a liter, which lists the same three ingredients through a retailer, at about a sixth of the price per mL. Never hydrogen peroxide as a stand-in.</p>`,
      src: [['Gardyn: HydroBoost', 'https://mygardyn.com/products/hydroboost'], ['Gardyn Help: How, Why, and When to Add HydroBoost', GH(1788289)]] },

    { id: 'calmag', sec: 'supplies', name: 'CAL-MAG', price: 'Not sold', tag: ['Only if soft', 'wait'], gist: '1 teaspoon per gallon weekly, only for soft, filtered or distilled water.', body: `
<p>Gardyn doesn’t sell it and names no brand. Its only guidance: 1 teaspoon per gallon, once a week, after the water and Plant Food, and only for naturally soft, filtered or distilled water. Never softened water in a Gardyn: the softener’s salt builds sodium in the Tank, and beans and strawberries feel it first. Hold it until a water test says soft.</p>`,
      src: [['Gardyn Help: How Water Type Impacts Your Gardyn', GH(1777345)]] },

    { id: 'ycubes', sec: 'supplies', name: 'yCubes', price: '$4.99–14.97', tag: ['Gardyn-only seed', ''], gist: '2 to 6 seeds in rockwool. Buy only what you can’t get elsewhere, like the cucumber.', body: `
<ul><li><b>Price:</b> sold one at a time in three tiers that match member credits: $4.99 (most greens and herbs), $9.98 (cucumbers, tomatoes, peppers, catnip) and $14.97 (sunflowers, snapdragons). 40+ varieties are member-only, in the app.</li>
<li><b>Inside:</b> 2 to 6 seeds in rockwool, in a casing moving from corn-based to tapioca-based plastic that only an industrial composter can break down.</li>
<li><b>Keeps:</b> best within 60 days; “up to a year or more” stored cool, dry and dark.</li>
<li><b>Germination Guarantee:</b> a replacement, never a refund, if nothing grows 21 days after watering. In the app: Order History, the order, Need Help?, Replace unsprouted yCubes. Non-members too.</li></ul>
<p><b>Instead:</b> your printed pods (Greener, Beyond the yCube).</p>`,
      src: [STORE, ['Gardyn Help: What are Gardyn products made of?', GH(1773121)], ['Gardyn Help: Germination Guarantee', GH(1799425)], ['Gardyn FAQ: storing yCubes', 'https://mygardyn.com/faq']] },

    { id: 'seedless', sec: 'supplies', name: 'Seedless yCube', price: '$4.99', tag: ['Skip', ''], gist: 'A casing and rockwool with no seed. A plug in a printed pod is about 21¢.', body: `
<p>Gardyn sells the empty yCube at the same $4.99 as a seeded one: “Add the seed you want to grow into the seedless yCube and have fun!” A Rapid Rooter plug in a printed pod does the same job for about 21¢, and composts. Dec 8, 2026: it is about 33 mm round and your Plug Pod is 27.4 to 31.1 mm inside, so it needs a squeeze or a trim; a Grodan A-OK 25/40 rockwool cube fits as it is.</p>`,
      src: [['Gardyn: Seedless yCube', 'https://mygardyn.com/product/seedless-ycube/']] },

    { id: 'berries', sec: 'supplies', name: 'Bare-root strawberries', price: '3 for $24.99', gist: 'Back since November 13: 5 for $34.99, 10 for $59.99.', body: `
<ul><li>“Sourced from an organic U.S. farm”, one live plant per yCube. Trim the roots to about 2 inches; don’t store them; on the tower within 48 hours.</li>
<li>Never on a new Gardyn or one that’s germinating: they need Plant Food right away.</li>
<li>The guarantee asks for 14 days with no sign of life under at least 14 hours of light a day.</li></ul>`,
      src: [STORE, ['Gardyn Help: Strawberry Arrival Guide', GH(1781889)], ['Gardyn Help: Germination Guarantee', GH(1799425)]] },

    { id: 'pads', sec: 'supplies', name: 'Microgreen seed pads', price: '5 for $14.99', gist: '$3.00 a pad, 11 varieties, ready in as few as 7 days.', body: `
<p>Refills come 5 pads and 5 wicks for $14.99, in 11 varieties. The Large Grow Pack is 20 pads and 10 grow plates for $54.99 ($2.75 a pad); grow plates alone are $24.99 for 5. Pads are a bamboo-fiber mat under recycled paper; the plates are silicone and reusable.</p>`,
      src: [STORE, ['Gardyn Help: What are Gardyn products made of?', GH(1773121)]] },

    /* ---------- Accessories ---------- */
    { id: 'caps', sec: 'acc', name: 'Caps', price: '5 for $29.99', tag: ['Print them', 'rep'], gist: '$6.00 each from Gardyn, about 15¢ printed.', body: `
<p>For any empty seat, no yPod needed; they keep light and algae out of the Columns. ABS with a soft rim, 57 × 57 × 14 mm. Hand wash; not dishwasher-safe. A 10-pack is $49.99 ($5.00 each).</p>
<p><b>Instead:</b> print “Pod Caps for Gardyn Hydroponics” (Printables 534207) in opaque PETG, about 15¢ each. Fit on a Home 3 isn’t confirmed in its comments, so print one first.</p>`,
      src: [['Gardyn Help: Caps Use and Care', GH(1788161)], ['Printables 534207: Pod Caps for Gardyn', 'https://www.printables.com/model/534207-pod-caps-for-gardyn-hydroponics']] },

    { id: 'ycovers', sec: 'acc', name: 'yCovers', price: '5 for $19.99', tag: ['Keep yours', 'ok'], gist: 'Only after sprouting and thinning. Washed, silicone lasts for years.', body: `
<p>Silicone covers that keep light off the rockwool, against algae. Gardyn: “Placing yCovers on yCubes too early could prevent your seeds from growing.” Slip the slit around the stem and press down to the rockwool. Gardyn never says when to take one off. A 10-pack is $24.99.</p>
<p><b>Instead:</b> keep washing yours. A printed one would need flexible TPU to wrap a stem.</p>`,
      src: [['Gardyn Help: How to Use yCovers', GH(4482433)], STORE] },

    { id: 'nursery', sec: 'acc', name: 'Sprout Nursery', price: '$79.99', tag: ['Keep yours', 'ok'], gist: 'Holds 10. Not dishwasher-safe; a 50/50 vinegar soak lifts biofilm.', body: `
<p>For starting yCubes when the Tank has Plant Food, reviving cubes that met Plant Food too early, and microgreens. It sits on the lid, where the lights warm it. Hand wash at least monthly. The Soak Method: 5 minutes in plain water, then drain to the indent where the squares meet. Move a seedling to the tower at true leaves or half-inch roots.</p>
<p><b>Instead:</b> keep yours. A second one is worth printing only as an insert for a tray you already own.</p>`,
      src: [['Gardyn Help: The Sprout Nursery', GH(1778689)], ['Gardyn Help: The Soak Method', GH(1778497)]] },

    { id: 'ypods', sec: 'acc', name: 'yPods', price: '2 for $14.99', tag: ['Print them', 'rep'], gist: '$7.50 each in a pair, $4.33 in a 30-pack, about 50¢ printed.', body: `
<p>ABS. Packs of 4 ($24.99), 10 ($49.99) and 30 ($129.99).</p>
<p><b>Instead:</b> print singles, or the Gardyn Double Split yPod (MakerWorld 82032, 53 makes) that holds two plants in one seat. Run one in a top row through two watering cycles and watch for drips before printing more.</p>`,
      src: [STORE, ['MakerWorld 82032: Gardyn Double Split yPod', 'https://makerworld.com/en/models/82032-gardyn-double-split-ypod']] },

    { id: 'belts', sec: 'acc', name: 'Plant Belts', price: '3 for $24.99', tag: ['Keep yours', 'ok'], gist: 'Silicone and reusable. Soft garden ties if you ever need more.', body: `
<p>For top-heavy or bushy plants: wrap the thick end around the Column and lock it, then loop the thin end around the stem. “There’s no technical right or wrong way to support your plant.” 5 for $29.99, 10 for $49.99.</p>`,
      src: [['Gardyn Help: Plant Belts', GH(1777473)], STORE] },

    { id: 'trellis', sec: 'acc', name: 'Trellis', price: '3 for $49.99', tag: ['Print it', 'rep'], gist: 'Up to 5 a Column. On once the plant is ready for Plant Food.', body: `
<p>ABS. Hook the upper branch around the opening above the vine and the lower branch at the plant itself; up to 5 per Column, 10 per tower. Gardyn says to put it on “as soon as your plant is ready for plant food”. 5 for $69.99, 10 for $99.99.</p>
<p><b>Instead:</b> print one (a $5 file on Etsy, or printed mounts on a 3/8-inch hardware-store rod). It carries cucumbers, so four walls and solid infill near the clip, and test the snap on one Column first.</p>`,
      src: [['Gardyn Help: Trellis', GH(1776897)], STORE, ['Etsy: Gardyn-compatible prints', 'https://www.etsy.com/market/gardyn_3d_printed']] },

    { id: 'extras', sec: 'acc', name: 'Everything else', price: '$14.99–269.94', tag: ['Skip', ''], gist: 'ySleeves, Wood Covers, the Dolly, the Harvest Kit and the bundles.', body: `
<ul><li><b>ySleeves</b> (2 for $14.99): for carrying a yPod off older towers.</li>
<li><b>Wood Covers</b> (new November 13, $69.99): silicone over the lid’s wood board, with a slot to pour through. Only if spills are staining the board.</li>
<li><b>Dolly</b> ($149.99): a rolling base.</li>
<li><b>Harvest Kit</b> ($99.99): seven tools, including the Adjustable Spoon (1/4, 1/2 and 1 teaspoon), which isn’t sold alone. Kitchen measuring spoons do the same.</li>
<li><b>Bundles</b> ($119.96 to $269.94): they save $0 to $5.</li></ul>`,
      src: [STORE, ['Gardyn Help: Measuring Plant Food', GH(1777665)]] },

    /* ---------- Membership and Kelby ---------- */
    { id: 'membership', sec: 'member', name: 'Membership', price: '$39 a month', tag: ['Little left to buy', 'wait'], gist: 'Credits buy yCubes, strawberries, microgreens and Plant Food, in the app only.', body: `
<ul><li><b>Prices, one per tower:</b> $39 a month (in the app), $408 a year, or $686 for two years.</li>
<li><b>Buys:</b> 10 credits a month (banked up to 30), Kelby’s tasks, alerts and chat, Smart Watering, Vacation Mode, one free-shipping order a month under $49.99, extra plants from $1.99, 40+ member-only varieties, and Plant Food at the member price. No free Plant Food or HydroBoost, and nothing added to the warranty.</li>
<li><b>Credits</b> can’t buy HydroBoost or accessories, or be spent on the website. After you cancel they’re kept 90 days, usable only by rejoining, then “All credits expire”. Prepaid plans renew themselves and aren’t refunded.</li></ul>
<p>With printed pods, the credits are worth little, and this app keeps your reminders. Your membership was still active in December 2026. Spend the credits that are left on Gardyn-only seed before deciding whether to let it lapse.</p>`,
      src: [['Gardyn: Membership', 'https://mygardyn.com/gardyn-membership'], ['Gardyn Help: Plant Credits', GH(4330625)], ['Gardyn Help: Membership perks', GH(1770305)], ['Gardyn: Membership Terms', 'https://mygardyn.com/policy/subscription']] },

    { id: 'without', sec: 'member', name: 'What works without it', tag: ['Most of it', 'ok'], gist: 'Schedules, Tank Refresh reminders and the guarantee. Not Kelby’s tasks or Top-off reminders.', body: `
<p>Without a membership: the default and manual light and water schedules, the Tank level tile (no help with your sensors gone), Tank Refresh reminders, Gardyn’s own plant book, the Help Center and the Germination Guarantee. Members only: Kelby’s personal tasks and reminders, including how many gallons to add at a Top-off, Smart Watering and the alerts. Your Care tab covers the rhythm.</p>`,
      src: [['Gardyn Help: Growing Without an Active Membership', GH(11174529)], ['Gardyn Help: Tank Top-off', GH(1777985)]] },

    { id: 'kelby', sec: 'member', name: 'Kelby and the app', gist: 'Version 3.2.0 (November 19): HSA/FSA payment and plant videos. Nothing new behind the paywall.', body: `
<p>Version 3.0 moved Kelby’s tasks and messages to the top of the home screen. Version 3.2.0 lets members pay for a prepaid membership with HSA or FSA cards and shows plant videos in the shop. Nothing has moved behind the paywall since February 2026, when task lists and Top-off reminders did.</p>`,
      src: [['Gardyn on the App Store', 'https://apps.apple.com/us/app/gardyn/id1477063464'], ['Gardyn on Google Play', 'https://play.google.com/store/apps/details?id=com.projectiot']] },

    /* ---------- Buying smart ---------- */
    { id: 'shipping', sec: 'buy', name: 'Free shipping at $49.99', tag: ['Use it', 'due'], gist: 'Under it, $9.99 an order. An eleventh yCube ships ten free.', body: `
<p>“Orders of $49.99 or more ship free for everyone.” Under that, $9.99 an order; members get one free-shipping order a month under the line, and Subscribe &amp; Save always ships free. Ten $4.99 yCubes come to $49.90, nine cents short, and pay shipping; eleven ship free and cost $5 less in all. A lone $19.99 Plant Food pays $9.99 to ship. The FAQ still says a flat $9.99 for yCube orders; the newer Help Center article is the one to trust.</p>`,
      src: [['Gardyn Help: Membership perks and shipping', GH(1770305)], FAQ] },

    { id: 'sns', sec: 'buy', name: 'Subscribe & Save', gist: 'Plant Food and HydroBoost, shipped free, for members and non-members.', body: `
<p>Autoship takes Plant Food and HydroBoost “at discounted prices”, ships free, and works without a membership; skip or cancel in Order History at least 24 hours ahead. The discount is shown only in the app.</p>`,
      src: [['Gardyn Help: Subscribe & Save', GH(7230273)]] },

    { id: 'packs', sec: 'buy', name: 'Bigger packs, not bundles', gist: 'Bundles save $0 to $5. Bigger packs cut the price of each piece.', body: `
<table class="sp-spec"><thead><tr><th>Item</th><td><b>Small pack</b> → <b>big pack</b>, each</td></tr></thead><tbody>
<tr><th>yCovers</th><td>$4.00 → $2.50</td></tr>
<tr><th>Caps</th><td>$6.00 → $5.00</td></tr>
<tr><th>Plant Belts</th><td>$8.33 → $5.00</td></tr>
<tr><th>Trellis</th><td>$16.66 → $10.00</td></tr>
<tr><th>yPods</th><td>$7.50 → $4.33</td></tr>
<tr><th>Strawberries</th><td>$8.33 → $6.00</td></tr>
</tbody></table>`,
      src: [STORE] },

    { id: 'sales', sec: 'buy', name: 'When Gardyn has sales', gist: 'Towers only. No consumable was discounted this year.', body: `
<p>Black Friday took 25% off towers (ended November 30); the holiday code HOLIDAY20 takes 20% off towers now, with free returns until March; spring brings another. None of them touched Plant Food, HydroBoost, yCubes, parts or accessories. Referrals give a friend $100 off a tower and you a $100 code.</p>`,
      src: [['Gardyn: Holiday sale', 'https://mygardyn.com/gardyn-sale'], ['Gardyn Help: Referrals', GH(1771841)], ['Bob Vila: Gardyn Black Friday 2026', 'https://www.bobvila.com/reviews/gardyn-black-friday-deals-2026/']] },

    { id: 'openbox', sec: 'buy', name: 'The open-box Home 3', price: '$349', tag: ['Watch for it', 'due'], gist: 'Regular $649, never watered, 3-year warranty, final sale. Sold out December 6.', body: `
<p>Gardyn sells new, never-watered open-box Home 3s at $349 when it has them, with a 3-year warranty, final sale. The pump, Tank, brick and three Columns alone cost $573.97 from Gardyn, and the open-box tower also brings the lid, light bars, sensors and cameras that Gardyn won’t sell. Worth watching if you ever want a spare set or a third tower. A used Home 3 with no warranty is only worth well under that.</p>`,
      src: [['Gardyn: New Open-Box Gardyn Home 3', 'https://mygardyn.com/product/refurbished-gardyn-home-gen3'], STORE] },

    /* ---------- Warranty, security and the end ---------- */
    { id: 'warranty', sec: 'after', name: 'Warranty', tag: ['Find your dates', 'wait'], gist: '24 months if bought before August 10, 2026. The lights, 36 months per the FAQ.', body: `
<ul><li><b>The policy of September 25, 2026:</b> 24 months from delivery for towers bought before August 10, 2026; 36 months on or after; bought before April 24, 2024, ask customer service. The FAQ covers the lights for 36 months from delivery.</li>
<li><b>Not covered:</b> unauthorized modifications, repairs by anyone but Gardyn (“AT YOUR OWN RISK”), third-party parts, power problems.</li>
<li><b>In warranty:</b> Self Guided Help in the app; Gardyn replaces defective parts “at no cost”, parts rather than whole towers.</li>
<li><b>Returns:</b> unopened parts within 14 days.</li></ul>
<p>Each tower’s delivery date decides all of this, and it isn’t written down anywhere yet. A tower delivered before December 7, 2024 is past its 24 months, though its lights may not be.</p>`,
      src: [['Gardyn warranty', 'https://mygardyn.com/pages/warranty'], FAQ, ['Gardyn return policy', 'https://mygardyn.com/policy/return/'], ['Gardyn Help: How Do I Get a Replacement Part', GH(1771457)]] },

    { id: 'firmware', sec: 'after', name: 'Firmware and security', tag: ['Check it', 'due'], gist: 'Gardyn says 619 fixes it; CISA lists everything below 627. Look for 627.', body: `
<p>CISA, the federal cybersecurity agency, published two advisories on Gardyn in 2026. July’s scored 10 out of 10: an exposed cloud key that “could allow unauthenticated users to access and control” the towers. Gardyn says it has no evidence anyone did, and that “Firmware version 619 or later contains the necessary fixes.” CISA’s advisory lists Home firmware below master.627 as affected and says the version “can be checked in the Gardyn App”.</p>
<p><b>Do:</b> in the app, Settings, then Advanced, read each tower’s firmware: 627 or later. Keep both towers online so updates install themselves, and keep the app updated.</p>`,
      src: [['Gardyn: Security update', 'https://mygardyn.com/security/'], ['CISA advisory ICSA-26-183-03', 'https://github.com/cisagov/CSAF/blob/develop/csaf_files/OT/white/2026/icsa-26-183-03.json'], ['CISA advisory ICSA-26-055-03', 'https://www.cisa.gov/news-events/ics-advisories/icsa-26-055-03']] },

    { id: 'energy', sec: 'after', name: 'Power and water', gist: 'Two fewer Boost hours saves about $2 a month and costs about a tenth of the lettuce.', body: `
<ul><li><b>Power:</b> about 54 to 68\u00a0kWh a tower a month at 14 to 16 Boost hours, about $16 to $21 at this app’s default rate. No owner has published a meter reading: a $15 to $25 plug-in meter for one week on each tower would settle it, and the Footprint card takes the number.</li>
<li><b>Fewer hours:</b> 16 down to 14 Boost hours on the salad tower saves 5 to 8\u00a0kWh, about $1.50 to $2.50 a month, but takes an eighth of the light. Michigan State found lettuce gains 0.7 to 0.9% in weight for each 1% more daily light, so that’s about a tenth of the lettuce. Keep the fruiting tower at 16.</li>
<li><b>The bigger lever:</b> switch off a tower that’s empty between plantings. Gardyn says keep the lights on even on sunny days.</li>
<li><b>Water:</b> about 15 to 25 gallons a tower a month, more on the fruiting tower.</li></ul>`,
      src: [FAQ, ['MSU: daily light and lettuce yield', 'https://www.canr.msu.edu/floriculture/uploads/files/Delivery%20of%20DLI.pdf'], ['Gardyn Help: Lights on sunny days', GH(4330177)], ['Gardyn Help: Understanding the Light Schedule', GH(2290625)]] },

    { id: 'madeof', sec: 'after', name: 'What it’s made of, and where it goes', gist: 'Only the cardboard recycles near the island. Keep the towers running, then pass them on whole.', body: `
<ul><li><b>Tank, Columns, yPods, Caps, Trellis, Nursery:</b> food-grade ABS, not PVC. ABS isn’t one of the six numbered recyclable plastics, so it counts as #7, “other”. Bar Harbor, the nearest town with published rules, takes only #1 and #2. Reuse, pass on, then trash.</li>
<li><b>yCovers, Plant Belts, Wood Covers, grow plates:</b> silicone. Use them for years.</li>
<li><b>yCube casings:</b> compostable only in an industrial composter; none serves the county.</li>
<li><b>Rockwool:</b> not compostable; Gardyn says it can go into garden soil.</li>
<li><b>Packaging:</b> recycled cardboard, and it recycles.</li>
<li><b>Light bars, lid, brick, pump:</b> Maine’s e-waste law covers screens, printers, game consoles and 3D printers, not grow lights, so there’s no free route. An electronics bin at the transfer station if it has one; call first. Gardyn has no take-back program. Your 3D printer is covered by the law.</li></ul>`,
      src: [['Gardyn Help: What are Gardyn products made of?', GH(1773121)], ['Illinois Extension: resin codes', 'https://extension.illinois.edu/blogs/flowers-fruits-and-frass/2025-09-14-understanding-recycling-resin-identification-codes'], ['Bar Harbor: Solid Waste & Recycling', 'https://barharbormaine.gov/147/Solid-Waste-Recycling'], ['Maine law: 38 MRSA §1610', 'https://legislature.maine.gov/statutes/38/title38sec1610.html'], ['Maine DEP: e-waste', 'https://www.maine.gov/dep/waste/ewaste/comply.html']] },

    { id: 'lasting', sec: 'after', name: 'Making it last', gist: 'Seven cheap habits against the usual failures.', body: `
<ul><li><b>Pump:</b> keep the Tank at least half full.</li>
<li><b>Clogs:</b> no organic plant food in a Gardyn; trim roots before they clog a Column.</li>
<li><b>Leaks:</b> seat every yCube and yPod all the way in, hoses behind the pods, crust wiped off the Columns, and no yPod pulled while water runs.</li>
<li><b>Level sensor:</b> pour gently and add Plant Food already dissolved.</li>
<li><b>Lid:</b> never take the wood top off; unplug before cleaning; keep humidifier mist off the light bars.</li>
<li><b>Brick:</b> steady green is good, blinking means replace; a surge protector.</li>
<li><b>A dry Column:</b> at a Tank Refresh, pull each Column’s top yPod, run a cycle and watch water come down all three.</li></ul>`,
      src: [FAQ, ['Gardyn Help: Troubleshooting Pump Issues', GH(1788865)], ['Gardyn Help: Troubleshooting Leaking Columns', GH(1788993)], ['Gardyn Help: Checking Irrigation Hoses', GH(1788545)]] }
  ],
  note: 'Prices from Gardyn’s store and facts from its Help Center, read December 7, 2026; owner stories and our math are labeled as such. The full write-up, with every source, is “Gardyn Products: Parts, Supplies and What Replaces Them” in your Gardyn project. Not affiliated with Gardyn.'
};
})();
