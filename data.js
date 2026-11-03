/* RDR2 Trapper data — Story Mode.
 * Sources: rdr2.org Trapper crafting guide, schwobygames garment sets,
 * fandom/gosunoob perfect-pelt weapon tables, shacknews legendary locations,
 * powerpyx animal locations. Verify in-game Compendium if something looks off.
 */
(function () {
  // ---- Weapon guidance per size class (in-game Compendium rules) ----
  const SIZES = {
    small: {
      label: "Small", short: "SM",
      best: "Bow + Small Game Arrows",
      alt: ["Any hit kills, but only Small Game Arrows keep the pelt intact"],
      avoid: ["Varmint Rifle", "Regular arrows", "Any firearm"],
      tip: "Craft Small Game Arrows (arrow + feather, Survivalist). Any body shot is a clean kill."
    },
    moderate: {
      label: "Moderate", short: "MO",
      best: "Varmint Rifle (.22)",
      alt: ["Small Game Arrows work on some birds"],
      avoid: ["Regular arrows", "Repeaters / rifles", "Shotguns"],
      tip: "Buy the Varmint Rifle at any Gunsmith. One clean .22 hit = perfect pelt."
    },
    medium: {
      label: "Medium", short: "ME",
      best: "Bow + Regular Arrow",
      alt: ["Repeater", "Rifle / Sniper (head)", "Throwing Knife", "Poison Arrow"],
      avoid: ["Varmint Rifle", "Shotgun pellets", "Explosive ammo"],
      tip: "Headshot or Dead Eye heart shot. Arrows are quiet and cheap."
    },
    large: {
      label: "Large", short: "LG",
      best: "Rifle (Springfield / Bolt Action)",
      alt: ["Bow + Regular or Poison Arrow", "Sniper Rifle", "Poison Throwing Knife"],
      avoid: ["Repeaters", "Pistols / Revolvers", "Varmint Rifle", "Explosive ammo"],
      tip: "Repeaters stop working at this size. One shot to head/heart with Dead Eye."
    },
    massive: {
      label: "Massive", short: "MA",
      best: "Sniper / Rolling Block or Carcano",
      alt: ["Bow + Improved Arrow", "Poison Arrow", "Shotgun with Slugs", "Bolt Action / Springfield"],
      avoid: ["Regular arrows", "Repeaters", "Explosive ammo"],
      tip: "Thick skulls — use Dead Eye and hit heart/lungs if headshots fail. Improved Arrows need Survivalist crafting."
    },
    legendary: {
      label: "Legendary", short: "LE",
      best: "Rifle or Sniper with Express ammo",
      alt: ["Shotgun Slugs in Dead Eye", "Improved / Poison Arrows"],
      avoid: [],
      tip: "Weapon doesn't matter for quality — a legendary pelt is always legendary. Bring health/Dead Eye tonics. Use Eagle Eye (L3+R3) to follow the yellow clues."
    },
    feather: {
      label: "Feathers", short: "FE",
      best: "Small Game Arrows (small birds) / Varmint Rifle (bigger birds)",
      alt: ["Feathers don't have quality — the bird just must not be blown apart"],
      avoid: ["Shotguns", "Explosive ammo"],
      tip: "Bear Claw (near Manzanita Post) has almost every songbird; owls there at night."
    }
  };

  // ---- Animals (non-legendary) ----
  // id, name, size, material label, best location, notes, newAustin(Epilogue-only legitimately)
  const A = (id, name, size, pelt, loc, notes = "", na = false) => ({ id, name, size, pelt, loc, notes, na, kind: "animal" });
  const ANIMALS = [
    A("rat", "Rat", "small", "Perfect Rat Pelt", "Saint Denis alleys, Van Horn, barns at night", "Black/brown rats both count."),
    A("squirrel", "Squirrel", "small", "Perfect Squirrel Pelt", "Forests of Big Valley, Cumberland Forest, Roanoke Ridge"),
    A("snake", "Snake", "small", "Perfect Snake Skin", "Bayou Nwa (water snakes, copperheads), rocks near Rhodes", "Any snake species yields a snake skin. Big boas in Lemoyne swamps."),
    A("armadillo", "Armadillo", "moderate", "Perfect Armadillo Skin", "Gaptooth Ridge, Cholla Springs, Rio Bravo", "New Austin — needed for the Billy Vest (The Desperado).", true),
    A("badger", "Badger", "moderate", "Perfect Badger Pelt", "Big Valley, Bear Claw, Scarlett Meadows edges"),
    A("gila", "Gila Monster", "moderate", "Perfect Gila Monster Skin", "Deserts of New Austin (Cholla Springs)", "", true),
    A("iguana", "Iguana", "moderate", "Perfect Iguana Skin", "Largest island in Flat Iron Lake (green iguana)", "Reachable before the Epilogue — row/swim to the big island."),
    A("muskrat", "Muskrat", "moderate", "Perfect Muskrat Pelt", "Riverbanks: Kamassa, Dakota & Lannahechee Rivers"),
    A("opossum", "Opossum", "moderate", "Perfect Opossum Pelt", "Lemoyne & Roanoke Ridge woods, often at night", "They play dead — don't be fooled."),
    A("rabbit", "Rabbit", "moderate", "Perfect Rabbit Pelt", "The Heartlands, Scarlett Meadows, Big Valley"),
    A("raccoon", "Raccoon", "moderate", "Perfect Raccoon Pelt", "Roanoke Ridge & Lemoyne forests, at night"),
    A("skunk", "Skunk", "moderate", "Perfect Skunk Pelt", "Big Valley, Scarlett Meadows, Roanoke Ridge, mostly at night"),
    A("beaver", "Beaver", "medium", "Perfect Beaver Pelt", "Kamassa River & Elysian Pool (Roanoke Ridge)", "Heavily used: 7 pelts across outfits."),
    A("coyote", "Coyote", "medium", "Perfect Coyote Pelt", "The Heartlands, Scarlett Meadows, New Austin"),
    A("fox", "Fox", "medium", "Perfect Fox Pelt", "Cumberland Forest, Scarlett Meadows, Big Valley"),
    A("pig", "Pig", "medium", "Perfect Pig Hide", "Farms & homesteads (e.g. Emerald Ranch area)", "Domestic animal — killing owned livestock near people is a crime. Hunt strays away from witnesses."),
    A("boar", "Boar", "large", "Perfect Boar Pelt", "Bluewater Marsh, The Heartlands, Lemoyne woods", "Heavily used: 7+ pelts. Aggressive — kill in one shot."),
    A("buck", "Buck", "large", "Perfect Buck Pelt", "Big Valley, Cumberland Forest, Roanoke Ridge", "Antlered whitetail male."),
    A("deer", "Deer (Doe)", "large", "Perfect Deer Pelt", "Big Valley, Cumberland Forest, Roanoke Ridge", "Female whitetail."),
    A("cougar", "Cougar", "large", "Perfect Cougar Pelt", "Cliffs of Big Valley, Cumberland Forest, Gaptooth Ridge", "Very dangerous; stalk with Eagle Eye."),
    A("panther", "Panther", "large", "Perfect Panther Pelt", "Bluewater Marsh & swamps south of Rhodes, at night", "Ambush predator — keep your horse close."),
    A("wolf", "Wolf", "large", "Perfect Wolf Pelt", "Cotorra Springs, Grizzlies East, Ambarino snow", "Packs — use Dead Eye."),
    A("ram", "Bighorn Ram", "large", "Perfect Ram Hide", "Cattail Pond & Mount Hagen (Ambarino); desert ram at Gaptooth Ridge", "Males with curled horns."),
    A("goat", "Goat", "large", "Perfect Goat Hide", "Farms & homesteads, Emerald Ranch, Hennigan's Stead", "Domestic — mind witnesses."),
    A("sheep", "Sheep", "large", "Perfect Sheep Hide", "Emerald Ranch & farms around The Heartlands", "Domestic — mind witnesses."),
    A("pronghorn", "Pronghorn", "large", "Perfect Pronghorn Hide", "The Heartlands near Emerald Ranch, Hennigan's Stead"),
    A("javelina", "Javelina", "large", "Perfect Collared Peccary Pig Pelt", "New Austin (Rio Bravo, Cholla Springs)", "Collared peccary. New Austin only — Epilogue (or ride in carefully pre-Epilogue).", true),
    A("alligator", "Alligator", "massive", "Perfect Alligator Skin", "Bayou Nwa, Lagras, Lakay swamps", "Adults are Massive; juveniles count as Large."),
    A("grizzly", "Grizzly Bear", "massive", "Perfect Bear Pelt", "Grizzlies East, Ambarino, north Big Valley", "\"Bear Pelt\" = grizzly. Aim for the heart if headshots don't drop it."),
    A("blackbear", "Black Bear", "massive", "Perfect Black Bear Pelt", "Roanoke Ridge, Big Valley, Tall Trees"),
    A("bison", "Bison", "massive", "Perfect Bison Pelt", "The Heartlands (Heartland Overflow), Lake Isabella", "Herds — single clean shot per animal."),
    A("bull", "Bull", "massive", "Perfect Bull Hide", "Ranches: Emerald Ranch, Hennigan's Stead", "Domestic — mind witnesses."),
    A("cow", "Cow", "massive", "Perfect Cow Hide", "Ranches & homesteads across the map", "Domestic — mind witnesses."),
    A("elk", "Elk", "massive", "Perfect Elk Pelt", "Ambarino, northern Big Valley, Cumberland Forest"),
    A("moose", "Moose", "massive", "Perfect Moose Pelt", "Roanoke Ridge, Kamassa River, Cairn Lake"),
    A("ox", "Ox", "massive", "Perfect Ox Hide", "Farms in West Elizabeth, New Hanover & Lemoyne", "Domestic — mind witnesses.")
  ];

  // ---- Legendary animals (pelt unlocks every item that uses it) ----
  const L = (id, name, pelt, loc, region, na = false) => ({ id, name, size: "legendary", pelt, loc, region, na, kind: "legendary", notes: "One legendary pelt sold to the Trapper unlocks every item that uses it." });
  const LEGENDS = [
    L("L_bear", "Bharati Grizzly", "Legendary Bear Pelt", "Grizzlies East, Ambarino (Hosea's Ch.2 mission)", "north"),
    L("L_whitebison", "White Bison", "Legendary White Bison Pelt", "Near Lake Isabella, NW Ambarino", "north"),
    L("L_ram", "Bighorn Ram", "Legendary Ram Hide", "Between Dakota River & Cattail Pond, Ambarino", "north"),
    L("L_elk", "Elk", "Legendary Elk Pelt", "East of Fort Wallace, Ambarino", "north"),
    L("L_wolf", "Wolf", "Legendary Wolf Pelt", "Around Cotorra Springs, Ambarino", "north"),
    L("L_moose", "Moose", "Legendary Moose Pelt", "West shore of Kamassa River (Roanoke Ridge)", "north"),
    L("L_beaver", "Beaver", "Legendary Beaver Pelt", "Pond south of Elysian Pool, New Hanover", "north"),
    L("L_boar", "Boar", "Legendary Boar Pelt", "Bluewater Marsh, New Hanover/Lemoyne", "north"),
    L("L_buck", "Buck", "Legendary Buck Pelt", "Big Valley, West Elizabeth", "south"),
    L("L_bison", "Tatanka Bison", "Legendary Tatanka Bison Pelt", "South of Stillwater Creek, West Elizabeth", "south"),
    L("L_fox", "Fox", "Legendary Fox Pelt", "Mattock Pond, Scarlett Meadows", "south"),
    L("L_coyote", "Coyote", "Legendary Coyote Pelt", "Near Eris Field, Scarlett Meadows", "south"),
    L("L_gator", "Alligator", "Legendary Alligator Skin", "West shore of Lagras Lake (Lakay)", "south"),
    L("L_panther", "Giaguaro Panther", "Legendary Panther Pelt", "Bolger Glade, south of Rhodes (map from Master Hunter challenges)", "south"),
    L("L_cougar", "Cougar", "Legendary Cougar Pelt", "Gaptooth Ridge, New Austin", "south", true),
    L("L_pronghorn", "Pronghorn", "Legendary Pronghorn Hide", "Near Fort Mercer, New Austin", "south", true)
  ];

  // ---- Feathers ----
  const F = (id, name, group, loc, small) => ({ id, name, size: "feather", pelt: name + " Feather", loc, group, small, kind: "feather", notes: small ? "Small bird — Small Game Arrows." : "Moderate bird — Varmint Rifle." });
  const FEATHERS = [
    F("f_eagle", "Eagle", "prey", "Mountains of Ambarino & West Elizabeth", false),
    F("f_hawk", "Hawk", "prey", "Open fields: Heartlands, Hennigan's Stead", false),
    F("f_owl", "Owl", "prey", "Bear Claw near Manzanita Post, at night", false),
    F("f_condor", "Condor", "prey", "New Austin cliffs (Gaptooth, Rio Bravo)", false),
    F("f_vulture", "Vulture", "prey", "Circling carcasses: Heartlands, New Austin", false),
    F("f_robin", "Robin", "song", "Big Valley, Bear Claw", true),
    F("f_oriole", "Oriole", "song", "Roanoke Ridge, Bear Claw", true),
    F("f_sparrow", "Sparrow", "song", "Towns & farms, Bear Claw", true),
    F("f_cardinal", "Cardinal", "song", "Woodlands of New Hanover & West Elizabeth", true),
    F("f_bluejay", "Blue Jay", "song", "Forests of the Heartlands, Big Valley", true),
    F("f_waxwing", "Cedar Waxwing", "song", "Bear Claw, Big Valley", true),
    F("f_songbird", "Songbird", "song", "Bear Claw near Manzanita Post", true),
    F("f_woodpecker", "Woodpecker", "song", "Roanoke Ridge, Big Valley, Bear Claw", true),
    F("f_duck", "Duck", "water", "Wetlands: Flat Iron Lake, Lemoyne", false),
    F("f_goose", "Goose", "water", "Grasslands of New Hanover & Lemoyne", false),
    F("f_loon", "Loon", "water", "Lakes of Ambarino & West Elizabeth", false),
    F("f_seagull", "Seagull", "water", "Saint Denis docks, Annesburg coast", false),
    F("f_turkey", "Turkey", "game", "Bluewater Marsh, Big Valley, Heartlands", false),
    F("f_pheasant", "Pheasant", "game", "Heartlands, Scarlett Meadows", false),
    F("f_quail", "Quail", "game", "Heartlands, Scarlett Meadows", false),
    F("f_pigeon", "Pigeon", "game", "Valentine, Saint Denis rooftops", false),
    F("f_chicken", "Chicken", "farm", "Farms & towns", false),
    F("f_rooster", "Rooster", "farm", "Farms & ranches", false),
    F("f_crow", "Crow", "farm", "Fields across the map", false),
    F("f_raven", "Raven", "farm", "Big Valley, Tall Trees", false)
  ];
  const FEATHER_GROUPS = { prey: "Birds of Prey", song: "Songbirds", water: "Waterfowl", game: "Game Birds", farm: "Farm & Crows" };

  // ---- Craftable items: [name, slot, price, "mat:qty,..."] ----
  const RAW = [
    ["Alligator Ranch Cutter Saddle","Saddle",107,"alligator"],
    ["Badger Mountain Hat","Hat",26,"badger"],
    ["Badger Rifleman Gloves","Gloves",10,"badger"],
    ["Batwing Chaps","Chaps",12,"deer"],
    ["Bear Batwing Chaps","Chaps",27,"grizzly"],
    ["Bear Dakota Saddle","Saddle",98,"grizzly"],
    ["Bear Fringed Shotgun Chaps","Chaps",38,"blackbear"],
    ["Bear Grenadier Hat","Hat",24,"blackbear"],
    ["Beaver Drifter Hat","Hat",20,"beaver:2"],
    ["Beaver Hunting Jacket","Coat",21,"cow,beaver:2"],
    ["Beaver Mountain Hat","Hat",28,"beaver"],
    ["Beaver Roping Saddle","Saddle",96,"beaver"],
    ["Billy Vest","Vest",32,"armadillo:2,goat"],
    ["Bison Gambler's Hat","Hat",18,"bison,f_robin:4,f_oriole:4"],
    ["Boar & Bull Fowler Boots","Boots",31,"ox,boar"],
    ["Boar Fringed Shotgun Chaps","Chaps",25,"boar:2"],
    ["Boar Mother Hubbard Saddle","Saddle",90,"boar"],
    ["Boar Riding Gloves","Gloves",15,"boar,rabbit:2"],
    ["Buck Riding Gloves","Gloves",5,"buck"],
    ["Bull Fowler Boots","Boots",29,"boar,bull"],
    ["Bull Fringed Shotgun Chaps","Chaps",18,"bull"],
    ["Cougar Cutaway Coat","Coat",39,"cougar:2,blackbear"],
    ["Cougar McClelland Saddle","Saddle",110,"cougar"],
    ["Country Vest","Vest",25,"buck,beaver"],
    ["Coyote Gambler's Hat","Hat",16,"coyote:2"],
    ["Coyote Scout Jacket","Coat",20,"ox,coyote"],
    ["Deer Cavalry Hat","Hat",20,"deer,f_raven:10"],
    ["Deer Pelt Half Chaps","Chaps",9,"deer"],
    ["Elk Flop Hat","Hat",12,"elk"],
    ["Elk Fringed Shotgun Chaps","Chaps",21,"elk"],
    ["Elk Riding Gloves","Gloves",12,"elk"],
    ["Fox Mountain Hat","Hat",30,"fox"],
    ["Gila Monster Gambler's Hat","Hat",16,"elk,gila"],
    ["Goat Flop Hat","Hat",12,"pronghorn,goat"],
    ["Grenadier Hat","Hat",24,"muskrat,beaver"],
    ["Hinterland Vest","Vest",21,"ram"],
    ["Huntsman Vest","Vest",25,"sheep,deer"],
    ["Iguana Big Valley Hat","Hat",14,"cow,iguana"],
    ["Iguana Range Gloves","Gloves",27,"javelina,iguana:2"],
    ["Javelina Half Chaps","Chaps",18,"javelina,snake"],
    ["Javelina Moccasins","Moccasins",33,"javelina:2"],
    ["Legendary Alligator Fowlers","Boots",35,"L_gator"],
    ["Legendary Alligator Gambler's Hat","Hat",22,"L_gator,snake:2"],
    ["Legendary Alligator Vest","Vest",35,"L_gator"],
    ["Legendary Bear Coat","Coat",28,"L_bear,bison"],
    ["Legendary Bear Head Hat","Hat",40,"L_bear"],
    ["Legendary Bear Roper","Boots",34,"L_bear,bull"],
    ["Legendary Beaver Cavalry Gloves","Gloves",18,"L_beaver"],
    ["Legendary Beaver Flop Hat","Hat",22,"L_beaver,L_boar,f_cardinal"],
    ["Legendary Bison Batwing Chaps","Chaps",32,"L_bison"],
    ["Legendary Bison Vest","Vest",30,"L_bison"],
    ["Legendary Boar & Bison Fowlers","Boots",37,"L_boar,L_bison"],
    ["Legendary Buck & Fox Range Gloves","Gloves",28,"L_buck,L_fox"],
    ["Legendary Buck Vest","Vest",26,"L_buck,ram"],
    ["Legendary Cougar Flop Hat","Hat",19,"L_cougar,f_turkey:2"],
    ["Legendary Cougar Riding Gloves","Gloves",20,"L_cougar,boar"],
    ["Legendary Cougar & Wolf Vest","Vest",42,"L_cougar,L_wolf"],
    ["Legendary Coyote Half Chaps","Chaps",20,"L_coyote,fox:2"],
    ["Legendary Coyote Mountain Hat","Hat",23,"L_coyote,f_eagle:2"],
    ["Legendary Elk Half Chaps","Chaps",16,"L_elk,sheep"],
    ["Legendary Elk Moccasins","Moccasins",30,"L_elk,goat"],
    ["Legendary Elk Range Gloves","Gloves",13,"L_elk"],
    ["Legendary Fox Moccasins","Moccasins",40,"elk,L_fox"],
    ["Legendary Moose Hunting Jacket","Coat",24,"L_moose,wolf"],
    ["Legendary Moose Moccasins","Moccasins",22,"L_moose,cow"],
    ["Legendary Panther Cloak","Coat",45,"L_panther"],
    ["Legendary Panther Range Gloves","Gloves",30,"L_panther,gila"],
    ["Legendary Pronghorn Coat","Coat",35,"L_pronghorn,moose"],
    ["Legendary Pronghorn Range Gloves","Gloves",17,"L_pronghorn,muskrat"],
    ["Legendary Ram Batwing Chaps","Chaps",33,"L_ram"],
    ["Legendary Ram Hat","Hat",17,"L_ram"],
    ["Legendary Ram Rifleman Gloves","Gloves",12,"L_ram,boar"],
    ["Legendary White Bison Coat","Coat",29,"L_whitebison"],
    ["Legendary White Bison Hat","Hat",45,"L_whitebison"],
    ["Legendary Wolf Batwing Chaps","Chaps",34,"L_wolf,goat"],
    ["Moccasins","Moccasins",17,"buck"],
    ["Moose Batwing Chaps","Chaps",10,"moose"],
    ["Moose Range Gloves","Gloves",22,"moose"],
    ["Moose Half Chaps","Chaps",10,"moose"],
    ["Muskrat Cavalry Hat","Hat",15,"rabbit:4,muskrat"],
    ["Muskrat Half Chaps","Chaps",5,"muskrat:2"],
    ["No-Man's Vest","Vest",27,"panther,goat"],
    ["Outdoorsmen Vest","Vest",22,"pronghorn"],
    ["Ox Fringed Shotgun Chaps","Chaps",15,"ox"],
    ["Panther Trail Saddle","Saddle",102,"panther"],
    ["Pigskin Rifleman Gloves","Gloves",8,"pig"],
    ["Plantation Slouch Hat","Hat",15,"bison"],
    ["Principal Vest","Vest",18,"cow,deer"],
    ["Pronghorn Flop Hat","Hat",12,"pronghorn,opossum:4"],
    ["Pronghorn Half Chaps","Chaps",7,"pronghorn"],
    ["Raccoon Mountain Hat","Hat",21,"raccoon,beaver,f_hawk:2"],
    ["Ram Shotgun Coat","Coat",45,"ram:2"],
    ["Ram Sombrero","Hat",10,"ram"],
    ["Rat Flat Cap","Hat",12,"rat:10"],
    ["Rat Infantry Hardee Hat","Hat",17,"goat,rat:6"],
    ["Rattlesnake Vaquero Saddle","Saddle",120,"snake:10"],
    ["Rugged Wrangler Vest","Vest",23,"pig"],
    ["Rustic Vest","Vest",23,"cougar"],
    ["Sheep Batwing Chaps","Chaps",35,"sheep:2"],
    ["Sheepskin Vest","Vest",20,"sheep:2"],
    ["Skunk Mountain Hat","Hat",23,"skunk"],
    ["Skunk Trapper Boots","Boots",39,"skunk:2"],
    ["Snake Bulldogger Hat","Hat",23,"sheep,snake"],
    ["Snake Skin Cavalry Gloves","Gloves",26,"boar,snake"],
    ["Squirrel Flat Cap","Hat",16,"squirrel:6"],
    ["Trapper's Cloak","Coat",32,"sheep"],
    ["Two Toned Moccasins","Moccasins",15,"buck"],
    ["Wilderness Vest","Vest",28,"wolf,panther"],
    ["Winter Cavalry Gloves","Gloves",25,"rabbit,muskrat:2"],
    ["Wolf Coat","Coat",25,"ram,wolf"],
    ["Workman's Pride Boots","Boots",28,"cow,goat"],
    // Accessories (feather trinkets for hats)
    ["Glorious Accessory","Accessory",10,"f_oriole,f_woodpecker:4"],
    ["Homestead Accessory","Accessory",10,"f_chicken,f_goose:2"],
    ["Huntsman Accessory","Accessory",10,"boar,f_hawk,f_quail:2"],
    ["Judicious Accessory","Accessory",10,"f_pheasant,f_owl"],
    ["Majestic Accessory","Accessory",15,"f_rooster:4,f_woodpecker:2,f_songbird:2"],
    ["Native Accessory","Accessory",10,"f_pheasant,f_sparrow:4,f_robin:3"],
    ["Pilgrim Accessory","Accessory",11,"f_turkey,f_waxwing:2,f_bluejay:3"],
    ["Pioneer Accessory","Accessory",11,"f_turkey:3,f_duck:3,f_chicken:3"],
    ["Pursuer Accessory","Accessory",13,"f_eagle:2,f_pigeon:2"],
    ["Rococo Accessory","Accessory",15,"f_crow:2,f_cardinal:2"],
    ["Scavenger Accessory","Accessory",11,"f_vulture,f_seagull"],
    ["Stalker Accessory","Accessory",13,"f_loon:2,f_condor,f_raven:3"]
  ];

  const slug = s => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const ITEMS = RAW.map(([name, slot, price, m]) => ({
    id: slug(name), name, slot, price,
    mats: m.split(",").map(p => { const [k, q] = p.split(":"); return { m: k, q: +(q || 1) }; })
  }));

  // ---- The 16 Trapper outfits (garment sets) ----
  const OUTFITS = [
    ["The Bear Hunter", true, ["Legendary Bear Head Hat","Legendary Bear Coat","Legendary Bear Roper","Boar Riding Gloves"]],
    ["The Trophy Buck", true, ["Raccoon Mountain Hat","Legendary Buck Vest","Legendary Fox Moccasins","Legendary Buck & Fox Range Gloves"]],
    ["The Dreamcatcher", true, ["Legendary Beaver Flop Hat","Legendary Bison Vest","Legendary Bison Batwing Chaps","Legendary Boar & Bison Fowlers","Legendary Beaver Cavalry Gloves"]],
    ["The Beast of Prey", true, ["Legendary Cougar Flop Hat","Legendary Cougar & Wolf Vest","Legendary Wolf Batwing Chaps","Bull Fowler Boots","Legendary Cougar Riding Gloves"]],
    ["The Huntsman", true, ["Legendary Coyote Mountain Hat","Legendary Pronghorn Coat","Legendary Coyote Half Chaps","Workman's Pride Boots","Legendary Pronghorn Range Gloves"]],
    ["The Death Roll", true, ["Legendary Alligator Gambler's Hat","Legendary Panther Cloak","Legendary Alligator Vest","Legendary Alligator Fowlers","Legendary Panther Range Gloves"]],
    ["The Stalker", true, ["Legendary Ram Hat","Legendary Moose Hunting Jacket","Legendary Ram Batwing Chaps","Legendary Moose Moccasins","Legendary Ram Rifleman Gloves"]],
    ["The Ghost Bison", true, ["Legendary White Bison Hat","Legendary White Bison Coat","Legendary Elk Half Chaps","Legendary Elk Moccasins","Legendary Elk Range Gloves"]],
    ["The Rattler", false, ["Ram Sombrero","Outdoorsmen Vest","Javelina Half Chaps","Iguana Range Gloves"]],
    ["The Drifter", false, ["Goat Flop Hat","Trapper's Cloak","No-Man's Vest","Two Toned Moccasins","Moose Range Gloves"]],
    ["The Bronco Buster", false, ["Elk Flop Hat","Coyote Scout Jacket","Huntsman Vest","Boar Fringed Shotgun Chaps","Pigskin Rifleman Gloves"]],
    ["The Marauder", false, ["Muskrat Cavalry Hat","Principal Vest","Bull Fringed Shotgun Chaps","Snake Skin Cavalry Gloves"]],
    ["The Bounty Hunter", false, ["Plantation Slouch Hat","Beaver Hunting Jacket","Sheepskin Vest","Pronghorn Half Chaps","Buck Riding Gloves"]],
    ["The Desperado", false, ["Beaver Drifter Hat","Wolf Coat","Billy Vest","Boar & Bull Fowler Boots","Winter Cavalry Gloves"]],
    ["The Night Wrangler", false, ["Coyote Gambler's Hat","Cougar Cutaway Coat","Wilderness Vest","Moose Half Chaps","Badger Rifleman Gloves"]],
    ["The Mountain Man", false, ["Grenadier Hat","Ram Shotgun Coat","Country Vest","Elk Riding Gloves"]]
  ].map(([name, legendary, items]) => ({ id: slug(name), name, legendary, items: items.map(slug) }));

  // sanity: every outfit item must exist
  const ids = new Set(ITEMS.map(i => i.id));
  OUTFITS.forEach(o => o.items.forEach(i => { if (!ids.has(i)) console.warn("Missing item", i, "in", o.name); }));

  const MATERIALS = {};
  [...ANIMALS, ...LEGENDS, ...FEATHERS].forEach(a => (MATERIALS[a.id] = a));

  window.RDR = { SIZES, ANIMALS, LEGENDS, FEATHERS, FEATHER_GROUPS, ITEMS, OUTFITS, MATERIALS };
})();
