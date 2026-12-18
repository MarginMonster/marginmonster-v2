import type { Avatar } from "./avatars";

/* A CHARACTER'S STYLES (avatars.ts → AvatarStyle): the same somebody, made another way. */
/** What separates a character's id from one of its styles: "howl~film". */
export const STYLE_SEP = "~";
/** The id a style of a character is cast by. */
export const styleId = (id: string, key: string): string => `${id}${STYLE_SEP}${key}`;
/** The character an id belongs to, whatever style it names ("howl~film" → "howl"). */
export const baseAvatarId = (id: string | null | undefined): string => String(id || "").split(STYLE_SEP)[0];
/** What the first look of a character with styles is called (its styles have names of their own). */
export const FIRST_STYLE_LABEL = "Classic";

/* ---- Stock characters ----
 * Not people: cartoon characters for the kids formats and monsters for the horror ones, in EVERY
 * account's cast. They are there to show what a cast can be — the owner, 2026-11-17: "to hint towards
 * the creativity capabilities… these will be stock characters included all accounts with 3D models",
 * and he picked each of these six from candidate sheets himself. Original designs, one look each (no
 * wardrobe). Portraits: public/avatars/<id>_0.jpg; kits like everyone else's (public/kits/<id>/).
 *
 * `voiceId` is each one's own PERFORMED voice — "char:<id>", the take the owner picked by ear (see
 * character-voices.ts, which also holds how it is acted and processed). It is spoken by
 * character-voice.server.ts; it is not a MiniMax voice id and not anybody's cloned voice, and everything
 * that takes a voice id asks isCharacterVoice() before sending one to a speech model. A test pins that
 * every stock character's voice is one of them.
 * `voiceStyle` is the same voice in words, for the film models that perform one from a description.
 * `continuity` is what a picture model must not "fix": a puppy does not wear trousers.
 *
 * In a file of its own, importing nothing but a type, so the tests can read it (avatars.ts imports JSON). */

export const STOCK_CHARACTERS: Avatar[] = [
  {
    id: "pip", name: "Pip", vibe: "Cartoon pup", kind: "cartoon",
    desc: "a marigold-yellow cartoon puppy who stands upright, with one ear standing up and one ear flopped down, a white star-shaped patch around his left eye, big brown eyes and a red paisley bandana",
    gender: "m", ageBand: "young", energy: "hype",
    voiceId: "char:pip",
    voiceStyle: "a bright, squeaky, excitable little-boy cartoon voice, always a breath away from a giggle",
    continuity: "He is a 3D-animated cartoon puppy covered in marigold-yellow fur with a cream belly: bare paws, no clothes at all except the red paisley bandana round his neck. Keep the white star-shaped patch round his left eye, one ear up and one ear flopped down.",
  },
  {
    id: "coco", name: "Coco", vibe: "Cartoon capybara", kind: "cartoon",
    desc: "a round, calm, toffee-brown cartoon capybara with sleepy half-closed eyes and a small content smile, who balances a single bright orange fruit on top of his head",
    gender: "m", ageBand: "mid", energy: "calm",
    voiceId: "char:coco",
    voiceStyle: "a slow, mellow, sleepy drawl — warm and unbothered, like someone half-way through a nap",
    continuity: "He is a 3D-animated cartoon capybara: a round barrel of toffee-brown fur on four short legs with small dark paws, no clothes. The bright orange fruit stays balanced on top of his head.",
  },
  {
    id: "dot", name: "Dot", vibe: "Cartoon dino", kind: "cartoon",
    desc: "a chubby mint-green cartoon baby dinosaur with a cream belly, big brown eyes and a tiny horn on her nose, wearing a sunshine-yellow raincoat with the hood up and little flying goggles on the hood",
    gender: "f", ageBand: "young", energy: "warm",
    voiceId: "char:dot",
    voiceStyle: "a tiny, sweet, giggly toddler voice with a little lisp",
    continuity: "She is a 3D-animated cartoon baby dinosaur: mint-green skin, cream belly, bare three-toed feet, no shoes. She wears only the sunshine-yellow raincoat with its hood up and the goggles on the hood.",
  },
  {
    id: "howl", name: "Howl", vibe: "Werewolf", kind: "monster",
    knownFor: ["doors torn open and left hanging","a deep growl from somewhere close in the dark","claw marks gouged down a wall or door"],
    behaviour: "a hunting animal on two legs: sniffs the air, stalks low, tears doors open and leaves them hanging; wants the scent it is following; never anything polite, never tidies, never closes a door behind him",
    desc: "a huge werewolf standing upright, with shaggy dark-grey fur, glowing yellow eyes and bared fangs, wearing the torn remains of a red plaid shirt",
    gender: "m", ageBand: "mid", energy: "hype",
    voiceId: "char:howl",
    voiceStyle: "a low, gravelly growl of a voice, every word pushed out through bared teeth",
    continuity: "He is a werewolf: dark-grey fur over his whole body, clawed hands and clawed wolf feet — no shoes, no trousers beyond the fur, only the torn red plaid shirt. Glowing yellow eyes.",
    // THE FILM LOOK (2026-11-24): the owner called the first "slightly ai slop looking" and picked this one of
    // four photographed candidates ("a is a banger"). Used as a reference in a kitchen, a subway and a mirror
    // it stayed this creature and left its forest behind.
    styles: [{
      key: "film", label: "Film", img: "/avatars/howl_film.jpg?v=1",
      desc: "a huge, lean werewolf that stands upright like a man, long-armed, covered in matted dark-grey fur, with a long muzzle, yellowed teeth and small deep-set yellow eyes, wearing the torn remains of a red plaid shirt hanging open from his shoulders — a real creature caught on film, never a render",
      continuity: "He is a werewolf built like a real film creature: matted dark-grey fur over a lean body, long arms, clawed hands and clawed wolf feet — no shoes, no trousers beyond the fur, only the torn red plaid shirt hanging open. Small yellow eyes.",
    }],
  },
  {
    id: "mary", name: "Mourning Mary", vibe: "Ghost bride", kind: "monster",
    knownFor: ["the room goes cold — breath fogs in the air","a music box or old song playing by itself","wet footprints that lead nowhere"],
    behaviour: "glides, drifts and is suddenly nearer; lingers where she was wronged, waiting for someone; never hurries, never walks like a living person, never touches the ordinary things of a house",
    desc: "a ghostly bride with long black hair, hollow dark eyes and skin like cracked white porcelain, wearing a tattered ivory lace wedding dress and a torn veil",
    gender: "f", ageBand: "mid", energy: "calm",
    voiceId: "char:mary",
    voiceStyle: "a soft, mournful, breathy whisper that seems to come from another room",
    continuity: "She is a ghost: cracked white-porcelain skin on her face, arms and hands, hollow dark eyes, long black hair. The tattered ivory lace wedding dress falls all the way to the floor and hides her feet.",
  },
  {
    id: "keeper", name: "The Keeper", vibe: "Hooded reaper", kind: "monster",
    knownFor: ["lights die one by one as he comes nearer","never seen moving — only closer each time you look","his jaw slowly unhinges when he is close"],
    behaviour: "never walks — his feet never leave the floor: he GLIDES, sliding smoothly across the floor like a glitch, robe hanging still, then is simply closer; comes for one person; never hurries or fidgets; his long unhinged jaw hangs open, silent",
    desc: "a tall figure in a frayed, dirty black wool hooded robe, with a cracked, dull bone skull for a face, dark hollow eye sockets and a jaw hanging unhinged far too long, wide open",
    gender: "m", ageBand: "mature", energy: "calm",
    voiceId: "char:keeper",
    voiceStyle: "a deep, hollow, echoing voice, slow and deliberate, as if spoken from the bottom of a well",
    continuity: "He is a reaper in a robe: a dull cracked bone skull face with dark hollow eye sockets and no glow, a jaw hanging unhinged far too long and wide open, bone hands — never skin. The frayed black wool hooded robe falls to the floor and hides his feet. He never takes a step: when he moves he glides across the floor, smooth and unnatural, like a glitch.",
  },
];

/* ---- The NEXT stock characters: horror creatures and LEGENDS (2026-12-12) — ADMIN-ONLY for now ----
 * The owner asked for "mythical" stock cast — famous folklore figures nobody owns — and more stock horror
 * creatures. They are kept OUT of STOCK_CHARACTERS on purpose: every list a member sees is built from that
 * array, so a member's cast is exactly what it was. Only the shop's admin account is shown these
 * (stockCharactersFor(true)); flipping STOCK_PREVIEW_PUBLIC to true shows them to everyone.
 *
 * The horror ones follow the app's realism rule — a creature is a PERSON WHO IS WRONG, never an AI-looking
 * monster — and the owner's note of the same day: "scarier than a smile is either no mouth, or a mouth
 * position that's confusing like a circle mouth, or open too far jaw unhinged mouth" (the Lodger has no
 * mouth, Grey a small round one, Ash a jaw hung too far; Lullaby and The Neighbour keep the smiles he had
 * already approved). No gore anywhere: the picture models refuse it.
 *
 * The LEGENDS are in OUR OWN design — never a film's or an advert's version of the figure. `legend` is a
 * TAG, not a kind: "monster" is read in well over a hundred places by the film engine, and a fourth kind
 * would have to be taught to every one of them. A legend is a person or a monster to the engine, and
 * "Legends" to the cast page's filter.
 *
 * Names are WORKING names and voices are existing ones picked to fit — both the owner's to change.
 * Portraits: public/avatars/<id>_0.jpg (drawn by scripts/draw-stock-portraits.ts; the first three are the
 * owner's own picked pictures); kits by scripts/build-presenter-kits.ts like everyone else's. */

/** One flag: false = only the admin account sees the characters below; true = everyone does. */
export const STOCK_PREVIEW_PUBLIC = true;

export const PREVIEW_STOCK_CHARACTERS: Avatar[] = [
  {
    id: "lullaby", name: "Lullaby", vibe: "The black-eyed woman", kind: "monster",
    knownFor: ["a soft hum of a lullaby with no one singing","black eyes in a window or mirror before she is seen","a polite knock, asking to be let in"],
    behaviour: "still, head tilted, watching; drifts closer when nobody looks, the smile never moving; wants to be let in, to be near; never runs, never anything brisk or busy",
    desc: "a pale woman whose eyes are solid black from lid to lid and whose closed-lipped smile is far too wide for her face, her head tilted hard to one side, with long wet dark hair hanging down, wearing a plain long-sleeved dark-brown dress to her shins, barefoot",
    gender: "f", ageBand: "young", energy: "calm",
    voiceId: "char:mary",
    voiceStyle: "a soft, mournful, breathy whisper that seems to come from another room",
    continuity: "She looks like a real human woman, wrong ONLY in her solid black eyes and her smile, which is far too wide: ordinary human skin, hands and bare feet. Keep the long wet dark hair, the tilted head and the plain long dark-brown dress. Never fangs, claws, blood or anything more monstrous.",
  },
  {
    id: "neighbour", name: "The Neighbour", vibe: "The waxy woman", kind: "monster",
    knownFor: ["a knock at the wrong hour and a too-wide smile","things in the house tidied that nobody tidied","standing in the yard, watching the window, perfectly still"],
    behaviour: "the one who does polite human things — knocks, waits, smiles, tidies, wipes her feet — always slightly WRONG: too long, too exact, at the wrong hour; wants to be invited in",
    desc: "a neat woman of about forty who looks almost real: a faint waxy sheen on her skin, a wide fixed smile that never moves and unblinking eyes, short dark set hair, wearing a grey cardigan over a polka-dot blouse, a long dark skirt and flat shoes",
    gender: "f", ageBand: "mid", energy: "warm",
    voiceId: "English_CalmWoman",
    voiceStyle: "a pleasant, sing-song, neighbourly woman's voice that never changes its tone, whatever she is saying",
    continuity: "She looks like a real human woman, wrong ONLY in the faint waxy sheen of her skin and her fixed, unmoving smile: an ordinary human body, face and hands. Keep the short dark set hair, the grey cardigan, the polka-dot blouse, the long dark skirt and the flat shoes. Nothing more monstrous is added.",
  },
  {
    id: "crook", name: "The Bent Woman", vibe: "The twisted woman", kind: "monster",
    knownFor: ["bones cracking as she moves","crawling on the ceiling or along the wall","head turning further than a head should"],
    behaviour: "jerks and snaps between poses, crawls and folds where a person would walk; hunts whoever is filming; never graceful, never polite, never anything ordinary about the house",
    desc: "a gaunt woman whose arms and legs are far too long and whose neck is bent hard to one side, her face hidden behind long tangled dark hair, standing with her thin legs crossed, wearing a torn grey nightdress, barefoot",
    gender: "f", ageBand: "young", energy: "calm",
    voiceId: "char:mary",
    voiceStyle: "a soft, mournful, breathy whisper that seems to come from another room",
    continuity: "She looks like a real human woman, wrong ONLY in her limbs, which are far too long, and her neck, bent hard to one side: ordinary human skin, hands and bare feet. Keep the long tangled dark hair over her face and the torn grey nightdress. Never claws, fangs, blood or anything more monstrous.",
    moves: "jerks and snaps between poses",
  },
  {
    id: "grey", name: "Grey", vibe: "Zombie", kind: "monster",
    knownFor: ["flies gather and buzz when he is near","keeps coming however slowly — nothing stops him","doesn't react to pain or to being hit"],
    behaviour: "a shambling dead man: stumbles, drags his one-booted foot, pushes through doors and leaves them swinging open; drawn only to the living, to food, to the sound of them; no manners — never shuts a door behind him, never wipes his feet, never tidies or does anything a living person does out of habit",
    desc: "a zombie who was an ordinary man of about forty: ashen grey skin, clouded milky eyes and his lips drawn into a small, perfectly round open mouth — a dark O no bigger than a coin — lank thinning hair, wearing a torn and dirt-stained checked work shirt, worn trousers and one boot, with earth on his hands and face",
    gender: "m", ageBand: "mid", energy: "calm",
    voiceId: "char:howl",
    voiceStyle: "a low, gravelly growl of a voice, every word pushed out through bared teeth",
    continuity: "He is a dead man walking who still looks like a real person: ashen grey human skin, clouded milky eyes, and his lips always drawn into a small, perfectly round open mouth, a dark O no bigger than a coin. Keep the torn dirt-stained checked shirt, the worn trousers and the one boot. No wounds, no blood, no bone showing.",
  },
  {
    id: "ash", name: "Ash", vibe: "Zombie", kind: "monster",
    knownFor: ["a low wet groan before she is seen","drawn to noise — any sound brings her","hands clawing through a gap in a door"],
    behaviour: "a shambling dead woman: lurches, drags her bare feet, pushes through doors and leaves them hanging open; drawn only to the living, to food, to the sound of them; no manners — never shuts a door behind her, never tidies or does anything a living person does out of habit",
    desc: "a zombie who was an ordinary woman of about thirty: ashen grey skin, clouded milky eyes and her jaw hanging open far too wide, much further than a jaw can go, her mouth a long dark hollow, matted dark-blonde hair, wearing a torn and dirt-stained cardigan over a faded floral dress, barefoot, with earth on her hands and feet",
    gender: "f", ageBand: "mid", energy: "calm",
    voiceId: "char:mary",
    voiceStyle: "a soft, mournful, breathy whisper that seems to come from another room",
    continuity: "She is a dead woman walking who still looks like a real person: ashen grey human skin, clouded milky eyes, and her jaw always hanging open far too wide. Keep the matted dark-blonde hair, the torn dirt-stained cardigan, the faded floral dress and the bare feet. No wounds, no blood, no bone showing.",
  },
  {
    id: "santa", name: "Santa Claus", vibe: "Legend", kind: "person", legend: true,
    knownFor: ["sleigh bells somewhere outside","presents that were not there a moment ago","a soot-dusted boot print by the fireplace"],
    behaviour: "warm, unhurried and careful, quietly busy with presents and the tree; wants to leave things and slip away unseen; never frightening, never rough",
    desc: "a stout, kind old man with a full white beard, rosy cheeks and small round wire glasses, wearing a long hooded deep-red wool coat trimmed with grey-white fur that reaches his shins, a wide brown leather belt with a brass buckle and worn brown leather boots",
    gender: "m", ageBand: "mature", energy: "warm",
    voiceId: "English_ManWithDeepVoice",
    voiceStyle: "a deep, warm, jolly old man's voice with a chuckle always just under it",
    continuity: "He always wears the long hooded deep-red wool coat trimmed with grey-white fur, the wide brown leather belt with its brass buckle and the worn brown leather boots, with his full white beard and small round wire glasses.",
  },
  {
    id: "bunny", name: "The Easter Bunny", vibe: "Legend", kind: "monster", legend: true,
    knownFor: ["painted eggs left in odd places","a quick glimpse of long ears at the window","soft thumping across the floor overhead"],
    behaviour: "hops, sniffs, twitches and darts; busy hiding eggs and treats; never walks like a man, never does chores or anything a person does about the house",
    desc: "a rabbit as tall as a man who stands upright on his hind legs, with real cream-and-fawn fur, two long ears standing straight up, gentle dark eyes and a pink nose, wearing a moss-green waistcoat with brass buttons and a pale-yellow bow tie",
    gender: "m", ageBand: "young", energy: "hype",
    voiceId: "char:pip",
    voiceStyle: "a bright, squeaky, excitable little-boy cartoon voice, always a breath away from a giggle",
    continuity: "He is a real-looking rabbit the height of a man, standing upright: cream-and-fawn fur over his whole body, furred paws and long bare rabbit feet — no shoes, no trousers — and only the moss-green waistcoat and the pale-yellow bow tie. Never a person in a costume, never a cartoon.",
  },
  {
    id: "bigfoot", name: "Bigfoot", vibe: "Legend", kind: "monster", legend: true,
    knownFor: ["huge footprints in mud or snow","trees shaking and branches snapping in the woods","a powerful smell that makes people gag"],
    behaviour: "a huge wary animal: lumbers, pauses, sniffs, knocks things over with his bulk; wants food and to stay hidden; never handles things like a person, never opens or shuts a door politely — he pushes through",
    desc: "a huge, heavy forest giant standing upright, eight feet tall, covered in long shaggy red-brown hair, with a bare dark leathery face, a heavy brow, deep-set amber eyes, arms that hang to his knees and enormous bare feet",
    gender: "m", ageBand: "mid", energy: "calm",
    voiceId: "char:howl",
    voiceStyle: "a low, gravelly growl of a voice, every word pushed out through bared teeth",
    continuity: "He is a huge ape-like forest giant, not a person in a suit: long shaggy red-brown hair over his whole heavy body, a bare dark leathery face, hands and soles, long arms and enormous bare feet. No clothes at all.",
  },
  {
    id: "mothman", name: "Mothman", vibe: "Legend", kind: "monster", legend: true,
    knownFor: ["red eyes glowing in the dark","lights and electronics flicker and buzz","a rush of huge wings overhead"],
    behaviour: "perches and stays still, then unfolds and is gone in a rush of wings; drawn to light; never walks about a house like a person, never handles things",
    desc: "a tall, thin winged figure covered in soot-grey velvety moth fur, with two great dusty moth wings folded behind him like a cloak, a head set low between his shoulders, two large round glowing red eyes, feathery antennae and long thin clawed hands",
    gender: "m", ageBand: "mid", energy: "calm",
    voiceId: "char:keeper",
    voiceStyle: "a deep, hollow, echoing voice, slow and deliberate, as if spoken from the bottom of a well",
    continuity: "He is a moth-like creature, not a person: soot-grey velvety fur over his whole thin body, two great dusty moth wings folded behind him, two large round glowing red eyes and no other face, feathery antennae, long thin clawed hands and clawed feet. No clothes.",
  },
  {
    id: "krampus", name: "Krampus", vibe: "Legend", kind: "monster", legend: true,
    knownFor: ["chains and bells rattling somewhere in the house","a heavy hoof-step on the stairs","a sack dragged across the floor"],
    behaviour: "stalks with a heavy limping hoof-step, chains and bells rattling, birch twigs in hand; comes for the naughty; never polite, never quiet for long, never anything a person does about the house",
    desc: "a tall horned winter demon covered in shaggy black goat hair, with long curling ram's horns, a long gaunt grey face with a pointed beard and pale yellow eyes, rusted chains and small bells slung across his chest, a bundle of birch twigs at his belt, one cloven hoof and one clawed foot",
    gender: "m", ageBand: "mature", energy: "hype",
    voiceId: "char:howl",
    voiceStyle: "a low, gravelly growl of a voice, every word pushed out through bared teeth",
    continuity: "He is a horned goat-demon, not a person in a costume: shaggy black goat hair over his whole body, long curling ram's horns, a long gaunt grey face with a pointed beard, clawed hands, one cloven hoof and one clawed foot. Keep the rusted chains and small bells across his chest and the birch twigs at his belt. No other clothes.",
  },
  {
    id: "count", name: "The Count", vibe: "Legend", kind: "monster", legend: true,
    knownFor: ["no reflection in any mirror","mist curling under the door","must be invited in before he can enter"],
    behaviour: "old-world, poised and very still, moves with slow deliberate grace and is suddenly closer; wants to be invited in, then wants blood; courteous on the surface, never hurried, never clumsy",
    desc: "a tall, gaunt vampire nobleman of about fifty with chalk-white skin, slicked-back black hair streaked with silver, pale grey eyes and the tips of two fangs just showing between his closed lips, wearing an old-world charcoal velvet frock coat with a high collar, a burgundy brocade waistcoat, a white cravat, black trousers, polished black leather shoes and a heavy signet ring",
    gender: "m", ageBand: "mature", energy: "calm",
    voiceId: "char:keeper",
    voiceStyle: "a deep, hollow, echoing voice, slow and deliberate, as if spoken from the bottom of a well",
    continuity: "He is a vampire who looks like a real, gaunt man: chalk-white human skin, pale grey eyes and the tips of two fangs just showing between his closed lips — ordinary human hands. Keep the slicked-back silver-streaked black hair, the charcoal velvet frock coat with its high collar, the burgundy brocade waistcoat, the white cravat, the black trousers and polished black shoes, and the signet ring. No blood.",
  },
];

/** The stock characters THIS viewer is shown: the six everyone has, and — for the admin account, or for
 *  everyone once STOCK_PREVIEW_PUBLIC is true — the horror creatures and legends above, after them. */
export const stockCharactersFor = (admin: boolean): Avatar[] =>
  admin || STOCK_PREVIEW_PUBLIC ? [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS] : STOCK_CHARACTERS;

/** Is this id one only the admin account may see or cast (until the flag is flipped)? */
export const isPreviewStock = (id: string | null | undefined): boolean =>
  !STOCK_PREVIEW_PUBLIC && PREVIEW_STOCK_CHARACTERS.some((a) => a.id === baseAvatarId(id));
