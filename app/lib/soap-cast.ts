/* THE SOAP CAST (the owner, 2026-12-23: "enough animals to cover two male of each and two female of each species"; "24 and 6 kids"; "with the
 * option to create more for customer like any other character"). Eighteen kinds of animal, two women and two men of each at the least, six
 * children, ten foods — and a maker's OWN creature, which comes from their account (soap-story.server.ts → ownSoapActors), never from here.
 * Portraits: public/soaps/<id>.jpg. `look` is what they ARE as a model is told it: never their name (it writes names on pictures). */
export type SoapWorld = "animals" | "food";
export type SoapActor = {
  id: string; world: SoapWorld; /** the shelf they stand on in the picker */ kind: string; sex: "f" | "m"; kid?: true;
  name: string; /** WHO THEY ARE, never a job (the owner, 12-23: "They shouldn't be given jobs, just character descriptions") */ traits: readonly string[]; look: string; voice: string; /** a maker's own creature: its picture, off their account */ own?: string;
  /** INVENTED for this story (soap-story.ts → SoapExtra): nobody on the shelf, drawn when it is filmed */ made?: true };

type Row = [id: string, name: string, trait: string, other: string, look: string, voice: string];
const CAST: Array<[kind: string, women: Row[], men: Row[]]> = [
  ["Cats", [
    ["mittens", "Mittens", "Loves too hard", "Forgives too fast", "a grey-and-white house cat", "warm, tired"],
    ["snow", "Snow", "Wants it all", "Looks sweet, isn't", "a white long-haired Persian cat", "low, velvety"],
    ["claws", "Madame Claws", "Judges everyone", "Never says sorry", "an elderly Siamese cat", "dry, elderly"],
    ["cleo", "Cleo", "Lives for revenge", "Never says sorry", "a sleek black cat with bright green eyes", "smooth, dangerous"],
    ["saffron", "Saffron", "Starts the fights", "Falls in love every week", "a bright orange cat with amber eyes", "fiery, quick"],
    ["bianca", "Bianca", "Looks sweet, isn't", "Always up to something", "a white cat with one blue eye and one gold eye", "sugary, sly"],
  ], [
    ["tom", "Tom", "Always lying", "Always gets caught", "an orange tabby cat", "deep, nervous"],
    ["oscar", "Oscar", "Flirts with everyone", "Never gets caught", "a black-and-white tuxedo cat", "silky"],
    ["ziggy", "Ziggy", "Always lying", "Laughs at everything", "a lean brown tabby cat with a torn ear", "fast, cheeky"],
    ["salem", "Salem", "Trusts nobody", "Keeps everyone's secrets", "a big black cat with yellow eyes", "low, calm"],
    ["russ", "Russ", "Never says sorry", "Wants it all", "a grey Russian Blue cat with green eyes", "cold, polished"],
  ]],
  ["Dogs", [
    ["bella", "Bella", "Can't keep a secret", "Never stops talking", "a cream standard poodle with a curly mane", "bright, gossiping"],
    ["pearl", "Pearl", "Looks sweet, isn't", "Has a plan", "a fluffy white curly-haired dog", "sweet, poisonous"],
  ], [
    ["duke", "Duke", "Looks mean, isn't", "Protects the family", "a heavy English bulldog", "gravelly"],
    ["paws", "Cooper", "Can't tell a lie", "Shows up when it matters", "a golden retriever", "kind, grave"],
    ["max", "Max", "Wants the truth", "Notices everything", "a German shepherd", "steady, tired"],
  ]],
  // (12-23: "We need pigs also")
  ["Pigs", [
    ["penny", "Penny", "Looks sweet, isn't", "Falls in love every week", "a pretty pink pig", "warm, teasing"],
    ["trudy", "Trudy", "Says it to your face", "Loves the drama", "a cream-and-black spotted pig with one folded ear", "dry, confident"],
    ["paige", "Paige", "Has a plan", "Talks behind your back", "a rosy-pink pig with freckles on her snout", "bright, gossiping"],
    ["roxanne", "Roxanne", "Flirts with everyone", "Afraid of nothing", "a glossy black pig with a pink snout", "husky, amused"],
    ["truffle", "Truffle", "Notices everything", "Cries easily", "a chocolate-brown pig with soft floppy ears", "warm, wounded"],
  ], [
    ["porter", "Porter", "Forgives too fast", "Misses the obvious", "a pink pig", "friendly, easy"],
    ["brock", "Brock", "Looks mean, isn't", "Protects the family", "a dark brown boar with small tusks", "deep, rough"],
    ["hamish", "Hamish", "Laughs at everything", "Shows up when it matters", "a ginger pig with bristly brows", "hearty, loud"],
    ["otis", "Otis", "Can't tell a lie", "Misses the obvious", "a pink pig with black spots", "slow, kind"],
    ["boss", "Boss Hogan", "Holds a grudge", "Judges everyone", "a heavy grey pig with a scar over one eye", "gravelly, slow"],
  ]],
  ["Elephants", [
    ["ellie", "Ellie", "Never forgets", "Holds a grudge", "an African elephant with big ears and grey hide", "deep, proud"],
    ["indira", "Indira", "Loves the drama", "Believes everyone", "an Asian elephant with small ears and a pink-freckled trunk", "rich, amused"],
  ], [
    ["hugo", "Hugo", "Says very little", "Judges everyone", "an African elephant with great ears and short tusks", "very deep, slow"],
    ["tusker", "Tusker", "Looks mean, isn't", "Soft underneath", "a big Asian elephant with one broken tusk", "rough, gentle"],
  ]],
  ["Lions", [
    ["nala2", "Amira", "Protects the family", "Never says sorry", "a lioness with sleek golden fur and amber eyes", "regal"],
    ["sekani", "Sekani", "Afraid of nothing", "Trusts nobody", "a dark-golden lioness with a scar over one brow", "hard, low"],
  ], [
    ["leo", "Leo", "Wants it all", "Hates losing", "a lion with a golden mane", "deep, cold"],
    ["caesar", "Caesar", "Protects the family", "Holds a grudge", "an old lion with a dark mane going grey", "old, thunderous"],
  ]],
  ["Tigers", [
    ["tasha", "Tasha", "Hates losing", "Says it to your face", "a Bengal tigress", "strong, calm"],
    ["sasha", "Sasha", "Says very little", "Always up to something", "a white tigress with blue eyes", "soft, dangerous"],
  ], [
    ["rajah", "Rajah", "Flirts with everyone", "Has a plan", "a Bengal tiger", "rich, amused, deep"],
    ["kai", "Kai", "Never has a plan", "Laughs at everything", "a young white tiger with blue eyes", "easy, young"],
  ]],
  ["Panthers", [
    ["onyx", "Onyx", "Never gets caught", "Soft underneath", "a black panther with green eyes", "hushed"],
    ["nyla", "Nyla", "Keeps everyone's secrets", "Trusts nobody", "a black panther with gold eyes", "smoky"],
  ], [
    ["shadow", "Shadow", "Disappears for years", "Lives for revenge", "a black panther with yellow eyes and a torn ear", "quiet, dangerous"],
    ["dante", "Dante", "Has a plan", "Swore off love", "a black panther with golden eyes", "smooth, low"],
  ]],
  ["Foxes", [
    ["roxy", "Roxy", "Always up to something", "Talks behind your back", "a red fox", "sharp, smooth"],
    ["sienna", "Sienna", "Never gets caught", "Laughs at everything", "a silver-black fox", "cool, playful"],
  ], [
    ["felix", "Felix", "Always lying", "Flirts with everyone", "a red fox", "fast, charming"],
    ["dash", "Dash", "Notices everything", "Never stops talking", "a pale desert fox with huge ears", "eager"],
  ]],
  ["Wolves", [
    ["luna", "Luna", "Notices everything", "Says very little", "a white wolf with pale blue eyes", "dreamy, low"],
    ["raven", "Raven", "Holds a grudge", "Lives for revenge", "a dark grey wolf with yellow eyes", "cutting"],
  ], [
    ["wolfe", "Wolfe", "Falls in love every week", "Walks out mid-fight", "a grey wolf", "low, teasing"],
    ["fenton", "Fenton", "Disappears for years", "Never forgets", "an old white-muzzled wolf", "salty, old"],
  ]],
  ["Bears", [
    ["martha", "Martha", "Protects the family", "Says it to your face", "a honey-brown bear", "warm, firm, older"],
    ["aurora", "Aurora", "Swore off love", "Says very little", "a polar bear", "cool, elegant"],
  ], [
    ["boris", "Boris", "Never says sorry", "Soft underneath", "a big brown bear", "heavy, gruff"],
    ["bjorn", "Bjorn", "Says very little", "Shows up when it matters", "a polar bear", "very low, sparing"],
  ]],
  ["Horses", [
    ["ginger", "Ginger", "Loves the drama", "Loves too hard", "a chestnut mare with a flowing red mane", "warm southern"],
    ["duchess", "Duchess", "Judges everyone", "Wants it all", "a white mare with a silver mane", "clipped, elegant"],
  ], [
    ["maverick", "Maverick", "Can't tell a lie", "Says very little", "a dark bay horse with a black mane", "slow, honest"],
    ["blaze", "Blaze", "Hates losing", "Loves the drama", "a palomino stallion with a blond mane", "cocky"],
  ]],
  ["Zebras", [
    ["zara", "Zara", "Walks out mid-fight", "Holds a grudge", "a zebra with a short dark mane", "hard, husky"],
    ["stella", "Stella", "Trusts nobody", "Says it to your face", "a zebra with a tall upright mane", "crisp"],
  ], [
    ["zane", "Zane", "Never has a plan", "Always gets caught", "a zebra stallion", "restless"],
    ["marcus", "Marcus", "Can't tell a lie", "Stops the fights", "a zebra stallion with a clipped mane", "firm"],
  ]],
  ["Giraffes", [
    ["gigi", "Gigi", "Loves the drama", "Misses the obvious", "a giraffe with long lashes and a long spotted neck", "airy, young"],
    ["amara", "Amara", "Judges everyone", "Talks behind your back", "a dark-spotted giraffe with gold earrings", "gentle, judging"],
  ], [
    ["stretch", "Stretch", "Hates the drama", "Laughs at everything", "a very tall giraffe", "relaxed, deep"],
    ["jabari", "Jabari", "Keeps everyone's secrets", "Never forgets", "an old dark giraffe with a grey muzzle", "old, whispery"],
  ]],
  ["Gorillas", [
    ["grace", "Grace", "Stops the fights", "Notices everything", "a gorilla with warm brown eyes", "calm, exact"],
    ["imani", "Imani", "Loves the drama", "Says it to your face", "a gorilla with a silver streak", "grand, musical"],
  ], [
    ["gus", "Gus", "Looks mean, isn't", "Shows up when it matters", "a silverback gorilla", "very deep, soft"],
    ["bruce", "Bruce", "Hates the drama", "Runs from problems", "a young black gorilla", "tired, low"],
  ]],
  ["Rhinos", [
    ["regina", "Regina", "Hates losing", "Starts the fights", "a rhinoceros with a polished horn", "commanding"],
    ["greta", "Greta", "Says it to your face", "Shows up when it matters", "a pale rhinoceros with two horns", "strict, warm"],
  ], [
    ["rex", "Rex", "Starts the fights", "Hates losing", "a rhinoceros with a big horn", "booming, cruel"],
    ["bronson", "Bronson", "Trusts nobody", "Says very little", "a scarred old rhinoceros", "rough, few-worded"],
  ]],
  ["Cows and bulls", [
    ["daisy", "Daisy", "Gives it all away", "Forgives too fast", "a black-and-white dairy cow with small horns", "warm country"],
    ["rosie", "Rosie", "Laughs at everything", "Says it to your face", "a red-brown Highland cow with a shaggy fringe and curved horns", "bold, laughing"],
  ], [
    ["angus", "Angus", "Looks mean, isn't", "Says very little", "a huge black bull with thick horns", "deep, slow"],
    ["hank", "Hank", "Hates the drama", "Can't tell a lie", "a brown-and-white bull with horns", "drawling"],
  ]],
  ["Deer", [
    ["faye", "Faye", "Forgives too fast", "Cries easily", "a doe with big dark eyes", "gentle, young"],
    ["willow", "Willow", "Runs from problems", "Falls in love every week", "a slender white-spotted deer with long lashes", "breathless"],
  ], [
    ["hart", "Hart", "Always lying", "Has a plan", "a stag with great antlers", "polished, deep"],
    ["rowan", "Rowan", "Can't tell a lie", "Loves too hard", "a young stag with short antlers", "quiet, sincere"],
  ]],
  ["Rabbits", [
    ["coco", "Coco", "Keeps everyone's secrets", "Looks sweet, isn't", "a white rabbit with tall ears", "soft, breathy"],
    ["honey", "Honey", "Gives it all away", "Believes everyone", "a golden-brown lop-eared rabbit", "sunny"],
    ["lulu", "Lulu", "Starts the fights", "Never forgets", "a jet-black rabbit with tall ears", "sharp, velvety"],
    ["clover", "Clover", "Falls in love every week", "Gives it all away", "a soft grey rabbit with white cheeks", "light, dreamy"],
    ["cinnamon", "Cinnamon", "Loves the drama", "Walks out mid-fight", "a cinnamon-red rabbit with tall ears", "breathy, dramatic"],
  ], [
    ["jack", "Jack", "Runs from problems", "Never gets caught", "a tall brown hare with long black-tipped ears", "clipped, fast"],
    ["benny", "Benny", "Cries easily", "Loves too hard", "a grey rabbit with one bent ear", "soft, sad"],
    ["thatch", "Thatch", "Looks mean, isn't", "Says very little", "a big shaggy brown rabbit with a scruffy chest", "deep, shy"],
    ["ace", "Ace", "Flirts with everyone", "Always gets caught", "a white rabbit with black-tipped ears", "smooth, quick"],
    ["monty", "Monty", "Envies everyone", "Always up to something", "a black-and-white Dutch rabbit", "nervous, clever"],
  ]],
  ["Raccoons", [
    ["ruby", "Ruby", "Notices everything", "Can't keep a secret", "a raccoon with a dark mask and bright eyes", "hushed, quick"],
    ["trixie", "Trixie", "Never gets caught", "Flirts with everyone", "a silver raccoon", "teasing"],
  ], [
    ["rocky", "Rocky", "Always gets caught", "Soft underneath", "a raccoon", "quick, rough"],
    ["vinnie", "Vinnie", "Always up to something", "Always lying", "a stocky raccoon", "nasal, sly"],
  ]],
];
const KIDS: Array<["f" | "m", ...Row]> = [
  ["m", "bean", "Bean", "Believes everyone", "Cries easily", "a small orange tabby kitten", ""],
  ["f", "peanut", "Peanut", "Notices everything", "Never forgets", "a baby elephant girl with big ears", ""],
  ["m", "biscuit", "Biscuit", "Can't tell a lie", "Can't keep a secret", "a golden retriever puppy boy", ""],
  ["f", "dot", "Dot", "Afraid of everything", "Loves too hard", "a spotted fawn girl", ""],
  ["m", "cub", "Cub", "Afraid of nothing", "Always gets caught", "a lion cub boy", ""],
  ["f", "poppy", "Poppy", "Wants the truth", "Afraid of nothing", "a little fox girl", ""],
];
/** THE FOOD (the owner, 12-23: "We need berry and strawberry face cast members"; "each species of fruit has male and female also"): every
 *  row's woman and man, in order, are the same food */
const FOOD: Array<[kind: string, women: Row[], men: Row[]]> = [
  ["Berries", [
    ["scarlett", "Scarlett", "Always up to something", "Looks sweet, isn't", "a ripe strawberry woman, her leaves a swept hairstyle", "sharp, smooth"],
    ["violet", "Violet", "Says very little", "Notices everything", "a plump deep-blue blueberry woman with a little crown top", "soft, knowing"],
    ["raz", "Raz", "Laughs at everything", "Never has a plan", "a bright pink-red raspberry woman", "laughing, husky"],
    ["noir", "Odette", "Has a plan", "Lives for revenge", "a violet-purple blackberry woman made of round shiny berry beads", "cool, slow"],
    ["cherise", "Cherise", "Loves the drama", "Falls in love every week", "a shiny dark-red cherry woman with a long curved stem", "velvet"],
  ], [
    ["romeo", "Romeo", "Flirts with everyone", "Falls in love every week", "a ripe red strawberry man with swept-back green leaves", "smooth, teasing"],
    ["indigo", "Indigo", "Afraid of everything", "Always gets caught", "a big blueberry man", "worried"],
    ["raspy", "Jasper", "Talks behind your back", "Can't keep a secret", "a dark-pink raspberry man", "dry, amused"],
    ["jet", "Jett", "Disappears for years", "Says very little", "a violet-purple blackberry man made of round shiny berry beads", "low, quiet"],
    ["rudy", "Rudy", "Envies everyone", "Always up to something", "a shiny dark-red cherry man with a green stem", "slick"],
  ]],
  ["Fruit", [
    ["ava", "Ava", "Keeps everyone's secrets", "Cries easily", "an avocado woman: half an avocado, her brown pit her round belly", "soft"],
    ["lola", "Lola", "Flirts with everyone", "Trusts nobody", "a shiny lime woman", "smoky"],
    ["goldie", "Goldie", "Laughs at everything", "Falls in love every week", "a half-peeled ripe banana woman, her yellow peel falling like long blonde hair", "breathy"],
    ["georgia", "Georgia", "Looks sweet, isn't", "Talks behind your back", "a fuzzy golden-pink peach woman with one leaf", "sugary southern"],
    ["melody", "Melody", "Never stops talking", "Notices everything", "a watermelon woman, her face on the red cut side", "crisp"],
    ["ananda", "Ananda", "Wants it all", "Judges everyone", "a pineapple woman with a tall spiky green crown", "grand"],
    ["lemony", "Limona", "Envies everyone", "Says it to your face", "a bright yellow lemon woman", "sour, clipped"],
  ], [
    ["carlos", "Carlos", "Holds a grudge", "Loves too hard", "half an avocado, a man with green skin and a brown pit for a belly", "deep, tired"],
    ["lorenzo", "Lorenzo", "Flirts with everyone", "Always lying", "a shiny lime man with a pencil moustache", "smooth, smug"],
    ["bruno", "Bruno", "Runs from problems", "Always gets caught", "a half-peeled banana man", "tired, rough"],
    ["fuzz", "Clint", "Believes everyone", "Can't tell a lie", "a fuzzy golden peach man with a leaf", "honest, slow"],
    ["walter", "Walter", "Never stops talking", "Laughs at everything", "a big round watermelon man, his face on the red cut side", "booming, laughing"],
    ["pine", "Keoni", "Disappears for years", "Soft underneath", "a tall pineapple man with a spiky green crown", "easy, deep"],
    ["limon", "Cedric", "Envies everyone", "Holds a grudge", "a bright yellow lemon man", "sour, flat"],
  ]],
  ["Vegetables", [
    ["roma", "Roma", "Starts the fights", "Protects the family", "a glossy red tomato woman with green calyx hair", "loud, warm"],
    ["olivia", "Olivia", "Cries easily", "Loves the drama", "a purple onion woman with a swept top knot", "trembling"],
    ["tatiana", "Tatiana", "Has a plan", "Wants it all", "a golden potato woman with freckles", "plain, determined"],
    ["brooke", "Brooke", "Stops the fights", "Shows up when it matters", "a green broccoli woman with a huge curly top", "calm, kind"],
    ["maizie", "Maizie", "Believes everyone", "Afraid of nothing", "a golden corn-cob woman with corn silk like long blonde hair", "bright country"],
    ["carmen", "Carmen", "Starts the fights", "Walks out mid-fight", "a long red chili-pepper woman", "fiery"],
  ], [
    ["marzano", "Marzano", "Protects the family", "Never stops talking", "a big round red tomato man with a thick moustache", "rich, loud"],
    ["vidal", "Vidal", "Cries easily", "Falls in love every week", "a brown onion man with papery skin", "sad, soft"],
    ["spud", "Spud", "Can't tell a lie", "Gives it all away", "a brown potato man with a dented honest face", "plain, low"],
    ["basil", "Basil", "Never has a plan", "Hates losing", "a green broccoli man with a huge curly top", "energetic"],
    ["amos", "Amos", "Never says sorry", "Protects the family", "an old golden corn-cob man with green husk leaves like a tall collar", "gruff, old"],
    ["diablo", "Diablo", "Starts the fights", "Soft underneath", "a long red chili-pepper man", "hot, fast"],
  ]],
  ["Kitchen", [
    ["crystal", "Crystal", "Looks sweet, isn't", "Hates the drama", "a slice-of-golden-toast woman with a soft crust like a bob haircut", "sweet, tense"],
    ["brie", "Brie", "Judges everyone", "Never forgets", "an elegant wedge-of-brie woman", "dry, elderly"],
    ["margherita", "Margherita", "Starts the fights", "Afraid of nothing", "a pizza-slice woman with melted cheese like wavy hair", "brash"],
    ["shelly", "Shelly", "Afraid of everything", "Believes everyone", "a smooth boiled-egg woman with a tiny crack", "tiny, hopeful"],
    ["dolly", "Dolly", "Forgives too fast", "Believes everyone", "a pink-glazed donut woman with sprinkles", "sweet, young"],
  ], [
    ["toby", "Toby", "Forgives too fast", "Misses the obvious", "a slice-of-toast man with heavy crust eyebrows", "deep"],
    ["stilton", "Stilton", "Judges everyone", "Holds a grudge", "a wedge of blue-veined cheese, a man with a monocle", "haughty"],
    ["tony", "Tony", "Says very little", "Lives for revenge", "a pepperoni-pizza-slice man", "gravelly"],
    ["eggbert", "Eggbert", "Afraid of everything", "Shows up when it matters", "a boiled-egg man in round glasses, a tiny crack on his head", "nervous"],
    ["glazer", "Hollis", "Always lying", "Runs from problems", "a chocolate-glazed ring-donut man with rainbow sprinkles", "guilty, low"],
  ]],
];
/** HER HAIR, said in words wherever she is drawn (12-23: Pearl's ginger curls were gone from her first film — the portrait alone did not carry them) */
export const SOAP_HAIR: Readonly<Record<string, string>> = {"cleo": "long glossy black hair with a deep side part", "saffron": "huge copper-red curls", "bianca": "long icy-blonde waves", "paige": "long honey-blonde curls", "roxanne": "long dark-burgundy waves", "truffle": "long caramel-brown hair with a fringe", "lulu": "a sleek black bob", "clover": "long strawberry-blonde waves", "cinnamon": "big auburn curls", "mittens": "dark-brown wavy shoulder-length hair", "snow": "long platinum-blonde waves", "claws": "long silver-grey wavy hair", "bella": "big honey-blonde curls", "pearl": "big bouncy ginger-red curls", "penny": "long blonde beachy waves", "trudy": "long glossy black hair with a fringe", "ellie": "long dark-brown waves tucked behind her big ears", "indira": "long black hair in a braid", "nala2": "long golden-brown waves", "sekani": "long thin black braids", "tasha": "very long dark-auburn waves", "sasha": "long silver-white hair", "onyx": "long jet-black hair", "nyla": "big black natural curls", "roxy": "long copper-red waves", "sienna": "dark-grey layered hair", "luna": "very long pale-silver waves", "raven": "long black hair", "martha": "long grey wavy hair", "aurora": "a long icy-blonde braid", "ginger": "long wavy red hair", "duchess": "long silver-blonde waves", "zara": "long black hair", "stella": "long black hair", "gigi": "long caramel-blonde waves", "amara": "long dark curls", "grace": "long dark-brown hair", "imani": "a huge natural afro with a red headband", "regina": "dark-red wavy hair", "greta": "a blonde ponytail", "daisy": "long light-brown waves", "rosie": "long shaggy ginger hair", "faye": "long chestnut hair", "willow": "long light-brown hair with tiny flowers in it", "coco": "long platinum-white hair", "honey": "golden hair in two plaits", "ruby": "long dark wavy hair", "trixie": "messy ash-grey hair", "scarlett": "long dark-green wavy hair", "violet": "a sleek navy-blue bob", "raz": "huge hot-pink curls", "noir": "long straight black hair with a fringe", "cherise": "long dark-red waves", "ava": "long honey-blonde waves", "lola": "a high green ponytail", "goldie": "long platinum-blonde waves", "georgia": "long strawberry-blonde curls", "melody": "long black wavy hair", "ananda": "long golden-brown waves", "lemony": "a sunny-blonde bob", "roma": "thick dark-brown curls", "olivia": "long straight lilac hair", "tatiana": "long light-brown hair", "brooke": "long green curls", "maizie": "very long golden-blonde waves", "carmen": "long black wavy hair", "crystal": "a caramel-brown bob", "brie": "a swept silver hairstyle", "margherita": "long golden-blonde curls", "shelly": "an ash-blonde wavy bob", "dolly": "long pastel-pink curls"};
const actor = (world: SoapWorld, kind: string, sex: "f" | "m", [id, name, a, b, look, v]: Row, kid?: true): SoapActor =>
  ({ id, world, kind, sex, ...(kid ? { kid } : {}), name, traits: [a, b], look: SOAP_HAIR[id] ? `${look} with ${SOAP_HAIR[id]} (human hair)` : look, voice: kid ? `a small ${sex === "f" ? "girl" : "boy"}'s voice` : `a ${v} ${sex === "f" ? "woman" : "man"}'s voice` });
export const SOAP_CAST: readonly SoapActor[] = [
  ...CAST.flatMap(([kind, w, m]) => [...w.map((r) => actor("animals", kind, "f", r)), ...m.map((r) => actor("animals", kind, "m", r))]),
  ...KIDS.map(([sex, ...r]) => actor("animals", "Kids", sex, r, true)),
  ...FOOD.flatMap(([kind, w, m]) => [...w.map((r) => actor("food", kind, "f", r)), ...m.map((r) => actor("food", kind, "m", r))]),
];
/** the shelves of the picker, in order */
export const SOAP_KINDS: readonly string[] = [...CAST.map(([k]) => k), "Kids"];
export const SOAP_FOODS: readonly string[] = FOOD.map(([k]) => k);
/** (bump ART when a portrait changes: files under public/ are kept a year) */
export const SOAP_ART = 6;
export const soapImg = (a: string | Pick<SoapActor, "id" | "own">): string => (typeof a !== "string" && a.own ? a.own : `/soaps/${typeof a === "string" ? a : a.id}.jpg?v=${SOAP_ART}`);

/** A MAKER'S OWN CREATURE, as a soap actor: what it is comes from the words it was made with, its picture from their account */
export const SOAP_OWN = "own:";
export function ownSoapActor(o: { rowId: string; name: string; desc: string; gender: string; img: string }): SoapActor {
  const look = o.desc.replace(/["\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || "the character in their picture";
  return { id: `${SOAP_OWN}${o.rowId}`, world: "animals", kind: "Yours", sex: o.gender === "f" ? "f" : "m", name: o.name.replace(/["\n]+/g, " ").trim().slice(0, 30) || "Star", traits: ["Your character"], look, voice: `a ${o.gender === "f" ? "woman" : "man"}'s voice that suits them`, own: o.img };
}

/** …said under their name */
export const soapTraits = (a: Pick<SoapActor, "traits">, t: (s: string) => string): string => a.traits.map((x) => t(x)).join(" · ");
