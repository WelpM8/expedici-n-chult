/**
 * Inglés del equipo de viaje (`shelter-gear.mjs`) y de los platos (`meals.mjs`), con las mismas claves. El nombre en inglés ya va en
 * sus datos (`en`). Cada rasgo lleva las mismas cifras que en español, y en el mismo orden: lo vigila `tests/gear-english.test.mjs`.
 */
const AD = "The Amethyst Dragon's Hoard of Everything";
const PINCH = "In a Pinch", CLEAN = "Clean Water without a Fire", PORT = "Port Nyanzaru guides", GRAND = "the Grand Souk", DOCKS = "Dockside caulkers", APOTH = "Harbor Ward apothecaries";
const g = (look, traits, origin) => ({ look, traits, origin });
const noBoil = (what, n) => [CLEAN, `If you can't boil the water at night, each ${what} purifies up to <b>${n} gallons</b>.`];

export const GEAR_EN = Object.freeze({
  chultTarp: g("Three yards of canvas woven in Port Nyanzaru and sealed with beeswax and rubber sap. Raindrops slide off it the way they slide off a banana leaf. The seamstresses of the Grand Souk sew the buyer's name into one corner, so that someone knows whom to return it to.", [
    ["Roof", "The DC to raise a shelter is reduced by <b>2</b> in heavy rain, a storm or a monsoon, or by <b>3</b> if the party also has rope to stretch it."],
    ["Under Cover", "If the shelter holds, the DC to light the fire is reduced by <b>1</b>."],
    [PINCH, "It gives <b>advantage</b> on gathering dew, and also on keeping the water safe from the sun and the dry wind."]
  ], `Seamstresses of ${GRAND}, Port Nyanzaru`),
  canopyHammock: g("A hammock of braided fiber with a roof of its own: a canvas canopy and a net so fine that not even a gnat gets through. Guides sleep in them out of habit and outsiders out of experience, usually after their first night on the ground.", [
    ["Clear of the Mud", "If the shelter fails, your gear isn't spoiled by the damp."],
    ["Better than Nothing", "If the party has neither a tarp nor tents, the DC to raise a shelter is reduced by <b>1</b>."]
  ], PORT),
  pitchTinder: g("A bundle of splinters wrapped in pitch and beeswax. They burn with a yellow flame and a great deal of smoke, smell like an old ship and couldn't care less that it's raining.", [
    ["Burns Wet", "When you make the check to light a fire in bad weather, you use one up and the DC is reduced by <b>3</b>. Damp wood doesn't count against you."]
  ], DOCKS),
  waxCloak: g("A heavy cloak treated with palm wax and gummy sap. It creaks when it folds and lets no water in. It's hot, it's heavy and it makes you sweat. Nobody who has lived through a rainy season in Chult takes theirs off.", [
    ["Dry Underneath", "If the shelter fails, your gear isn't spoiled by the damp."],
    [PINCH, "Rubber doesn't conduct lightning. If a bolt strikes you, you take <b>half</b> damage."]
  ], "Tanners of Fort Beluarian"),
  pitchOil: g("Two applications of a thick oil of pitch and cedar resin. On steel and clockwork it leaves a black film that water can't get through and that hands remember for a week.", [
    ["Seal the Gear", "When the weather would damage a weapon or armor you carry, or wet your gunpowder, <b>1 application</b> is used up and it doesn't happen."]
  ], DOCKS),
  jungleBoots: g("Tall boots of greased leather, with ridged soles and two eyelets to let out the water that gets in. Because it gets in. The secret, trackers say, isn't that they never get wet. It's that they dry.", [
    ["Healthy Feet", "You have <b>advantage</b> on saving throws against swamp foot, green rot and snail fever."]
  ], "Cobblers of the harbor quarter"),
  mosquitoNet: g("A light net steeped in citronella that hangs over the bed and tucks in underneath. It has more patches than original mesh, and each patch is what somebody learned one night.", [
    ["Sleep Straight Through", "You have <b>advantage</b> on saving throws against malaria, dengue, yellow fever, chikungunya, sandfly ulcer and sleeping sickness, and also to avoid catching shivering sickness."],
    [PINCH, "Under the net, a disturbed hive deals <b>half</b> damage to you."]
  ], PORT),
  obsidianCompass: g("The needle is a sliver of obsidian from the Peaks of Flame, set in brass and floating in oil. It doesn't point north: it points to the mountain it came from. With a little practice that's just as good, and it's wrong less often.", [
    ["Always toward the Mountain", "When you navigate for the party with it, you add <b>2</b> to the check to keep from getting lost."],
    [PINCH, "It gives the party <b>advantage</b> on not being fooled by a mirage: the mountain doesn't move."]
  ], "Dwarven goldsmiths of the mountains"),
  probePole: g("Eight feet of hardwood with a mark every handspan and an iron tip. It finds the bottom of the mud, the hollow under the roots and, now and then, something somebody hid in the belief that no one would ever stick a pole in there.", [
    ["Sounding", "When you explore the surroundings of the camp, you find a cache with <b>1 less</b> on the d20."],
    [PINCH, "It gives <b>advantage</b> on the saving throw when the ground gives way, and on the navigator's check when mud slows the party."]
  ], "Flaming Fist scouts"),
  citronellaLamp: g("A closed lantern that burns citronella oil with a small, greenish flame. It gives just enough light and far too much perfume. Insects stop at the edge of the glow, as if someone had drawn a circle.", [
    ["Light", "It sheds bright light in a 20-foot radius and dim light for an additional 20 feet."],
    ["Clean Circle", "While someone in the party carries it, everyone has <b>advantage</b> on saving throws to avoid catching shivering sickness."],
    [PINCH, "While it is lit, saving throws against a disturbed hive have <b>advantage</b>."]
  ], `Perfumers of ${GRAND}`),
  waterSalts: g("Five sachets of a gray powder that, dropped into cloudy water, drags to the bottom everything that shouldn't be there. What stays on top tastes like a coin, but it doesn't kill anyone.", [noBoil("sachet", 5)], "Alchemists of the Merchants' Ward"),
  waterSaltsCoral: g("Five sachets of pink coral, ground so fine it sticks to your fingers. The divers of the Bay of Chult gather it under the full moon, and swear that coral picked on any other night won't clean so much as a bowl. In water it fizzes for a moment and leaves an aftertaste of the sea.", [noBoil("sachet", 10)], "Divers of the Bay of Chult"),
  waterSaltsNacre: g("Five shells sealed with wax, each holding a pinch of dust that changes color with the angle you look at it. Open one in the water and the silt moves aside as if someone had asked it to let them through. The captains who go down the River Soshenstar always keep one hidden, and never say where.", [noBoil("shell", 25)], "Jewelers of Port Nyanzaru"),
  waterSaltsEldath: g("Three tears of salt the size of a pigeon's egg, carved by the faithful of the Goddess of Singing Waters at a spring no map records. They are always damp. Hold one to your ear and you hear a waterfall, very far off, and most people are sorry to use it up.", [
    ["Still Waters", "If you can't boil the water at night, each tear purifies up to <b>100 gallons</b>: a whole pond, with its frogs still in it and somewhat surprised."]
  ], "The faithful of Eldath"),
  waterSaltsFirstRain: g("A white crystal the size of a fist, cold even at noon. The priests of Ubtao say it set with the first rain that ever fell on Chult, when there was still nobody around to get wet. You lower it in, wait for the water to go still, and take it out as whole as it went in. More than one village has gone to war over it, and always in the dry season.", [
    ["Water from before the World", "If you can't boil the water at night, the crystal purifies <b>all the water you carry</b>."],
    ["Never Used Up", "The crystal isn't consumed when used."]
  ], "Forgotten shrines of Ubtao"),
  charcoalTabs: g("Black tablets of charcoal pressed with bitter herbs. You swallow them without looking, without chewing and without asking what you drank the night before.", [
    ["Before It Takes Hold", "You have <b>advantage</b> on saving throws against dysentery, typhoid fever and venom fever, and also to avoid catching throat leeches. One is used up per roll."]
  ], APOTH),
  sporeMask: g("A waxed cloth mask with a cartridge of charcoal and damp gauze. Whoever wears it sounds as if they were talking inside a jug, and smells the world as if it weren't there, which in certain ruins is exactly what you're after.", [
    ["Filtered Air", "You have <b>advantage</b> on saving throws against fungal rot, ash lung and smoke."],
    [PINCH, "You have <b>advantage</b> on the saving throw against spore nightmares."]
  ], "Alchemists of the Merchants' Ward"),
  sulfurBalm: g("A yellow paste of sulfur, palm oil and tar. No fly comes near whoever wears it. Neither does anyone else.", [
    ["Sealed Skin", "You have <b>advantage</b> on saving throws against fly pox and jungle scab. One dose is used up per roll."]
  ], APOTH),
  jungleGoggles: g("Brass goggles held on by a leather strap, with lenses smoked over candle soot. The world turns brown and a little sad, but the pollen, the mud and the flies stay outside.", [
    ["Covered Eyes", "You have <b>advantage</b> on saving throws against jungle blindness and river blindness."],
    [PINCH, "It gives the party <b>advantage</b> on not being fooled by a mirage."]
  ], "Dwarven goldsmiths of the mountains"),
  camphorSalve: g("A small jar of balm to rub under the nose and on the chest. The first breath makes your eyes water. The second clears your head of anything that isn't camphor, blue monkeys included.", [
    ["Clear Head", "You have <b>advantage</b> on saving throws against swamp madness, and also to avoid catching mad monkey fever. One application is used up per roll."]
  ], APOTH),
  sunVeilHat: g("A palm hat so wide that you have to walk sideways between the trees, with a veil that covers the back of the neck. In Port Nyanzaru, whoever wears one is somebody who plans to come back.", [
    ["Shade of Your Own", "The DC of your saving throws against extreme heat and dehydration is reduced by <b>1</b>."]
  ], `Palm weavers of ${GRAND}`),
  palmSalts: g("Four sachets of mineral salt and palm sugar. Dissolved in warm water they taste like sweet sweat. Dinosaur racers don't step onto the track without one.", [
    ["Put Back What You Lost", "The DC of your saving throws against extreme heat and dehydration is reduced by <b>1</b>, and this adds to the wide-brim hat's. One sachet is used up per roll."]
  ], "Racing stables of Port Nyanzaru"),
  stormHarness: g("A harness of double leather with brass rings and a forged steel carabiner. It closes around a tree trunk, a gunwale or a trusted companion, in that order of preference.", [
    ["Well Fastened", "You have <b>advantage</b> on checks to weather a storm in the open."],
    [PINCH, "It gives <b>advantage</b> to whoever steers the canoe in a squall or near a waterspout."]
  ], "Dockside rope makers"),
  jungleMachete: g("A wide, curved blade of tempered steel, with an oiled wooden grip that has stopped slipping. It gets sharpened every night. The jungle closes up behind you within a week, as if no one had ever passed.", [
    ["Cut a Trail", "While someone in the party carries it, the DC to forage and to explore the surroundings of the camp is reduced by <b>1</b>."],
    [PINCH, "It gives <b>advantage</b> on getting around a wildfire."]
  ], "Blacksmiths of Fort Beluarian"),
  boneGrapnel: g("Three claws carved from a dinosaur rib and 50 feet of waxed rope. It's lighter than an iron one, it doesn't rust, and it bites wet stone where metal slides.", [
    ["Rope", "It counts as 50 feet of rope, including for stretching a waterproof tarp."],
    [PINCH, "It gives <b>advantage</b> on wading through deep water. If someone falls into a crack or a sinkhole, they take <b>half</b> damage."]
  ], "Dockside rope makers"),
  dryCanister: g("A brass cylinder with a rubber seal that closes with half a turn and a sigh. What goes in dry comes out dry, even if there was a river in between.", [
    ["Airtight", "If the shelter fails, your gear isn't spoiled by the damp. In addition, your other travel items don't wear out in bad weather."],
    [PINCH, "If the current carries off part of the load while you wade across, <b>half</b> as much is lost."]
  ], "Dwarven coppersmiths of Port Nyanzaru"),
  dryingKit: g("A folding grill of green cane, two dozen bone hooks, a knife as thin as a leaf and a mesh no fly can get through. At Fort Beluarian they call it a “boucan”, which is where certain sailors got their name.", [
    ["Dry Food", "When you make camp, as long as someone in the party carries it, one character can spend the night slicing, salting and smoking whatever is left over from supper. They make a DC 12 Wisdom (Survival) check, harder in rain or fog and easier under a clear sky or in the dry season. They have <b>advantage</b> if they carry cook's utensils."],
    ["What Keeps", "On a success, up to <b>10 pounds</b> of fresh food become rations that don't spoil, or <b>20 pounds</b> if they beat the DC by 5 or more. The smoke of the campfire is enough for 5 pounds. The rest needs <b>1 bag of curing salt</b> for every 10 pounds."],
    ["Smells like Supper", "Smoke travels. That night something is likelier to find you, just as if you had gone hunting."],
    ["Uses", "Each night of work uses up 1 use."]
  ], `Butchers of ${GRAND}, Port Nyanzaru`),
  curingSalt: g("Coarse salt from the salt pans of the bay, mixed with pepper and papaya seed. A bag is one large handful. In the jungle, where a steak turns green before the soup is ready, one large handful is the difference between eating tomorrow and remembering yesterday's meal.", [
    ["Cure", "Each bag preserves up to <b>10 pounds</b> of fresh food when someone dries it with a drying and smoking kit. Only what is needed gets used up."]
  ], "Salt workers of the Bay of Chult"),
  waterBeads: g("Five glass beads threaded on fish gut. Inside each one moves a drop that weighs far more than it should. Break it and out comes, all at once, the water that someone very patient talked into fitting in there.", [
    ["The Last Water", "If there isn't enough clean water at supper, as many beads as needed are broken. Each one gives <b>2 gallons</b>."],
    [PINCH, "When you get around a wildfire, breaking one gives <b>advantage</b>."]
  ], AD),
  hungerBraid: g("Five dried roots braided like garlic. You chew them slowly, they taste of sweet earth, and within minutes your stomach stops asking questions. Porters wear the braid around their neck on trips whose length nobody knows.", [
    ["A Day per Root", "If there isn't enough food at supper, whoever needs it most chews a root, which counts as <b>a whole day</b> of food. Only as many as needed are used up. It has no effect on animals."]
  ], AD),
  samRum: g("A keg the size of a melon, with a drawing of a one-legged sailor standing very straight on the deck of a sinking ship. Sam swore that with one swig of this nobody falls overboard. Sam has been shipwrecked four times and has never fallen.", [
    ["Sea Legs", "One round among those who row gives <b>advantage</b> to whoever steers the canoe in a squall, a whirlpool, a tidal wave or a waterspout. It isn't opened if they already have it for another reason."]
  ], AD),
  spicedCider: g("A clay kettle sealed with wax, full of cider with cinnamon, clove and a third spice the seller never names. It heats up in a moment and leaves a small ember in your chest that lasts until dawn.", [
    ["An Ember Inside", "When you're about to make the saving throw against shivering sickness, or the party's after a night of failed shelter, you drink a cup and have <b>advantage</b>. You don't use it up if you already had it."]
  ], AD),
  pureStomach: g("Four doses of an amber liquid that smells of ginger and thunderstorms. Apothecaries prescribe it to ambassadors, who eat what is put in front of them and smile. In the jungle it does the same job, minus the smiling.", [
    ["Before You Fall Ill", "If you drink unboiled water, you take a dose and that water <b>gives you nothing</b>: no dysentery, no typhoid fever, no leeches."],
    [PINCH, "If you taste a poisonous mushroom, one dose spares you the damage."]
  ], AD),
  desertRobes: g("Several layers of pale, loose cloth that leave a finger of air between the sun and whoever wears them. They come by sea with the merchants of Calimshan, who laugh a great deal the first time they see someone cross the jungle in boiled leather.", [
    ["A Finger of Air", "You have <b>advantage</b> on saving throws against extreme heat. With medium or heavy armor underneath you don't gain it: you only stop having disadvantage."]
  ], AD),
  winterFurs: g("A lined coat that in Port Nyanzaru is sold only to the rich and the mad. In the high passes of the Peaks of Flame, with the rain soaking through and the night coming down, nobody laughs at either.", [
    ["A Warm Night", "You have <b>advantage</b> on the saving throw against shivering sickness and on the one made for the party after a night of failed shelter."]
  ], AD),
  warWagon: g("A plank box with a roof, wide wheels and an iron front to move aside whatever won't move aside on its own. It was meant for war boars. In Chult it gets pulled by whatever is at hand, which nearly always complains.", [
    ["Good Box", "It has room for <b>40 gallons</b> of water."],
    [PINCH, "With its boards shut, ants and locusts eat <b>half</b> as much, and if cargo is lost while wading across, that is halved too."]
  ], AD),
  shellShield: g("The whole shell of a giant tortoise, with straps for carrying it on your back. It's too big to fight with and just big enough for two people to huddle under while the sky comes down in pieces.", [
    ["A Roof Overhead", "When a tree, hail or a landslide hits someone in the party, the damage is <b>halved</b> and the shell loses 1 use. With no uses left, it is split and no longer protects."]
  ], "Fishers of the Bay of Chult"),
  canoeFloats: g("Four inflated dinosaur bladders, covered in netting and tied to two poles that lie across the canoe. The harbor children use them to learn to swim. The paddlers of the Soshenstar use them so they won't have to.", [
    ["Won't Sink", "If a squall, a whirlpool, a tidal wave or a waterspout carries off part of the load, <b>half</b> as much is lost."]
  ], "Paddlers of the River Soshenstar"),
  antAsh: g("Three pouches of chili ash, lime and bitter bark. Draw a circle around the provisions and the ants go around it as if the sea began there. Sweep up well afterward: dogs don't care for it either.", [
    ["The Circle", "When you move the provisions out of the way of a column of ants or a plague of locusts, you use up a pouch and have <b>advantage</b> on the check."]
  ], "Cooks of the Merchants' Market"),
  savrasAmulet: g("An eye of blue glass set in bronze, blessed at the temple of Savras in Port Nyanzaru. It doesn't show the future. It only reminds its wearer what is real and what isn't, which on certain nights is a good deal more useful.", [
    ["See What Is There", "You have <b>advantage</b> on saving throws against the voices in the fog, the black noon and spore nightmares."],
    ["The Right Words", "While someone in the party wears it, there is <b>advantage</b> on laying unburied dead to rest."]
  ], "Temple of Savras, Port Nyanzaru"),
  fireBlanket: g("Salamander hide from the Peaks of Flame sewn over wool soaked in alum. It's heavy, it itches and it smells of volcano. Dwarven smelters hand it down from parent to child, nearly always with the same holes.", [
    ["Against the Embers", "A rain of embers doesn't damage your gear. If a jet of steam hits you, you take <b>half</b> damage."],
    [PINCH, "If a wildfire forces the party to drop cargo, <b>half</b> as much is lost."]
  ], "Dwarven smelters of the Peaks of Flame"),
  boneWhistle: g("Carved from the leg of a wading bird, with two notes the fog can't swallow. Guides have a whole code: one for “here”, two for “come”, and three, very close together, for something they never explain to clients.", [
    ["Two Notes", "While someone in the party carries it, there is <b>advantage</b> on the check to keep to the trail in thick fog."]
  ], PORT)
});

const FULL = "You need no more food that day.";
export const MEAL_EN = Object.freeze({
  "ad-food-bork": { look: "A stew of roots and dried meat, thick enough to cut with a knife. Nobody knows where the name comes from; some say it's the sound it makes when it hits the plate.", does: FULL },
  "ad-food-bubble-juice": { look: "Sweet, pink and full of bubbles that tickle your nose. At fairs they sell it to children; at markets, to anyone who has a deal to close.", does: "For 1 hour, you add <b>1</b> to your Charisma (Persuasion) checks." },
  "ad-food-cranberry-muffin": { look: "A bun both sour and sweet that wakes you better than a bucket of cold water. It crumbles in the backpack, and the crumbs count too.", does: "For 1 hour, you add <b>1</b> to your initiative." },
  "ad-food-crystal-leaf-tea": { look: "The leaves look like glass and crunch when they break. The brew is clear, tastes of almost nothing and leaves your head so clean that you can hear your neighbor think.", does: "For 1 hour, you add <b>1</b> to your saving throws to maintain concentration." },
  "ad-food-dragonwing-salad": { look: "Wide, crisp leaves with a red pepper sauce that takes three seconds to work. By the fourth, whoever is eating it understands the name.", does: "Until dawn, you have <b>advantage</b> on the saving throw against shivering sickness and on the one made for the party after a night of failed shelter." },
  "ad-food-earthen-loaf": { look: "Dwarven bread with nuts and honey, so dense that in a tavern brawl it counts as a weapon. It lasts for weeks without going hard, because it already was.", does: FULL },
  "ad-food-floating-snowball": { look: "Iced meringue with mint that floats a finger above the plate and doesn't melt. In Port Nyanzaru, after midday, people pay whatever they're asked for it.", does: "That day, the DC of your saving throws against extreme heat and dehydration is reduced by <b>2</b>." },
  "ad-food-fried-devourer": { look: "Heavily spiced meat in a batter that crunches. The stalls of faraway ports swear it's real devourer, and no customer has ever asked them to prove it.", does: "You need no more food that day and you gain <b>1d6</b> temporary hit points." },
  "ad-food-frost-bun": { look: "A sweet bun with icing that stays cold all day. Some people put it on the back of their neck before they eat it.", does: "That day, the DC of your saving throws against extreme heat and dehydration is reduced by <b>1</b>." },
  "ad-food-gold-nuggets": { look: "Fried bites with melted cheese inside. They burn. Everyone knows it, and everyone burns themselves on the first one.", does: "You gain <b>1d4</b> temporary hit points." },
  "ad-food-pickled-orb": { look: "Green, sour and wobbly. It keeps the shape of what it was and puts up a little fight against the fork. Whoever manages to swallow it is never again afraid of anything that comes on a plate.", does: "For 1 hour, you have <b>advantage</b> on Constitution saving throws against poison." },
  "ad-food-rhinobeast-roast": { look: "A cut of lean meat roasted slowly with herbs until it falls apart at a glance. It's the kind of supper people talk about over the next three.", does: "You need no more food that day and you gain <b>1d8</b> temporary hit points." },
  "ad-food-roasted-gold": { look: "Kernels of corn caramelized with salted butter. Sentries eat them one at a time, and that's how they last the whole watch without shutting an eye or ceasing to crunch.", does: "For 8 hours, you add <b>1</b> to your Wisdom (Perception) checks." },
  "ad-food-rock-apple-candy": { look: "Hard as a pebble and sour as bad news. It lasts for hours in your mouth, and as long as it lasts you don't think about being thirsty.", does: "That day, the DC of your saving throw against dehydration is reduced by <b>1</b>." },
  "ad-food-sparkle-cookie": { look: "The sugar sparks when you bite it and leaves motes of light on your lips for quite a while. Nobody has ever eaten one of these with a sad face.", does: "Nobody around it can keep a straight face: for the party's spirits, it counts as if <b>two</b> people had eaten it." }
});

export const WEAR_EN = "<p><strong>Wear.</strong> At dawn after a day of heavy rain, storm or harmful weather, one of your travel items loses 1 use. When it runs out of uses, it stops working.</p>";
export const SHARE_EN = "Whoever eats a special dish feels its effect once per day. If at least half the party has one on the same day, everyone gets up in better spirits in the morning.";
