/* THE SOAP CAST (the owner, 2026-12-23: "enough animals to cover two male of each and two female of each species"; "24 and 6 kids"; "with the
 * option to create more for customer like any other character"). Eighteen kinds of animal, two women and two men of each at the least, six
 * children, ten foods — and a maker's OWN creature, which comes from their account (soap-story.server.ts → ownSoapActors), never from here.
 * Portraits: public/soaps/<id>.jpg. `look` is what they ARE as a model is told it: never their name (it writes names on pictures). */
export type SoapWorld = "animals" | "food";
export type SoapActor = {
  id: string; world: SoapWorld; /** the shelf they stand on in the picker */ kind: string; sex: "f" | "m"; kid?: true;
  name: string; role: string; look: string; voice: string; /** a maker's own creature: its picture, off their account */ own?: string };

type Row = [id: string, name: string, role: string, look: string, voice: string];
const CAST: Array<[kind: string, women: Row[], men: Row[]]> = [
  ["Cats", [
    ["mittens", "Mittens", "The wife who waits", "a grey-and-white house cat", "warm, tired"],
    ["snow", "Snow", "The rich other woman", "a white long-haired Persian cat", "low, velvety"],
    ["claws", "Madame Claws", "The mother-in-law", "an elderly Siamese cat", "dry, elderly"],
  ], [
    ["tom", "Tom", "The guilty husband", "an orange tabby cat", "deep, nervous"],
    ["oscar", "Oscar", "The smooth liar", "a black-and-white tuxedo cat", "silky"],
  ]],
  ["Dogs", [
    ["bella", "Bella", "Knows everybody's secrets", "a cream standard poodle with a curly mane", "bright, gossiping"],
    ["pearl", "Pearl", "The widow with a plan", "a fluffy white curly-haired dog", "sweet, poisonous"],
  ], [
    ["duke", "Duke", "The boss", "a heavy English bulldog", "gravelly"],
    ["paws", "Dr. Paws", "Brings the bad news", "a golden retriever", "kind, grave"],
    ["max", "Max", "The honest detective", "a German shepherd", "steady, tired"],
  ]],
  ["Elephants", [
    ["ellie", "Ellie", "The heiress who never forgets", "an African elephant with big ears and grey hide", "deep, proud"],
    ["indira", "Indira", "The matchmaker", "an Asian elephant with small ears and a pink-freckled trunk", "rich, amused"],
  ], [
    ["hugo", "Hugo", "The judge", "an African elephant with great ears and short tusks", "very deep, slow"],
    ["tusker", "Tusker", "The old boxer", "a big Asian elephant with one broken tusk", "rough, gentle"],
  ]],
  ["Lions", [
    ["nala2", "Amira", "The queen of the family", "a lioness with sleek golden fur and amber eyes", "regal"],
    ["sekani", "Sekani", "The bodyguard turned boss", "a dark-golden lioness with a scar over one brow", "hard, low"],
  ], [
    ["leo", "Leo", "The billionaire", "a lion with a golden mane", "deep, cold"],
    ["caesar", "Caesar", "The patriarch", "an old lion with a dark mane going grey", "old, thunderous"],
  ]],
  ["Tigers", [
    ["tasha", "Tasha", "The lawyer nobody beats", "a Bengal tigress", "strong, calm"],
    ["sasha", "Sasha", "The dancer", "a white tigress with blue eyes", "soft, dangerous"],
  ], [
    ["rajah", "Rajah", "The casino owner", "a Bengal tiger", "rich, amused, deep"],
    ["kai", "Kai", "The younger brother", "a young white tiger with blue eyes", "easy, young"],
  ]],
  ["Panthers", [
    ["onyx", "Onyx", "The assassin in love", "a black panther with green eyes", "hushed"],
    ["nyla", "Nyla", "Owns the nightclub", "a black panther with gold eyes", "smoky"],
  ], [
    ["shadow", "Shadow", "Back from the past", "a black panther with yellow eyes and a torn ear", "quiet, dangerous"],
    ["dante", "Dante", "The lawyer with a past", "a black panther with golden eyes", "smooth, low"],
  ]],
  ["Foxes", [
    ["roxy", "Roxy", "The schemer", "a red fox", "sharp, smooth"],
    ["sienna", "Sienna", "The art thief", "a silver-black fox", "cool, playful"],
  ], [
    ["felix", "Felix", "The con man", "a red fox", "fast, charming"],
    ["dash", "Dash", "The reporter", "a pale desert fox with huge ears", "eager"],
  ]],
  ["Wolves", [
    ["luna", "Luna", "The psychic", "a white wolf with pale blue eyes", "dreamy, low"],
    ["raven", "Raven", "The ex with a file on everyone", "a dark grey wolf with yellow eyes", "cutting"],
  ], [
    ["wolfe", "Wolfe", "The heartbreaker", "a grey wolf", "low, teasing"],
    ["fenton", "Fenton", "The sea captain", "an old white-muzzled wolf", "salty, old"],
  ]],
  ["Bears", [
    ["martha", "Martha", "The grandmother in charge", "a honey-brown bear", "warm, firm, older"],
    ["aurora", "Aurora", "The ice heiress", "a polar bear", "cool, elegant"],
  ], [
    ["boris", "Boris", "Never says sorry", "a big brown bear", "heavy, gruff"],
    ["bjorn", "Bjorn", "The silent stranger", "a polar bear", "very low, sparing"],
  ]],
  ["Horses", [
    ["ginger", "Ginger", "The country singer", "a chestnut mare with a flowing red mane", "warm southern"],
    ["duchess", "Duchess", "The old money", "a white mare with a silver mane", "clipped, elegant"],
  ], [
    ["maverick", "Maverick", "The stable hand", "a dark bay horse with a black mane", "slow, honest"],
    ["blaze", "Blaze", "The racing champion", "a palomino stallion with a blond mane", "cocky"],
  ]],
  ["Zebras", [
    ["zara", "Zara", "The ex", "a zebra with a short dark mane", "hard, husky"],
    ["stella", "Stella", "The ice-cold boss", "a zebra with a tall upright mane", "crisp"],
  ], [
    ["zane", "Zane", "The gambler", "a zebra stallion", "restless"],
    ["marcus", "Marcus", "The honest cop", "a zebra stallion with a clipped mane", "firm"],
  ]],
  ["Giraffes", [
    ["gigi", "Gigi", "The supermodel", "a giraffe with long lashes and a long spotted neck", "airy, young"],
    ["amara", "Amara", "The pastor's wife", "a dark-spotted giraffe with gold earrings", "gentle, judging"],
  ], [
    ["stretch", "Stretch", "The basketball star", "a very tall giraffe", "relaxed, deep"],
    ["jabari", "Jabari", "The keeper of secrets", "an old dark giraffe with a grey muzzle", "old, whispery"],
  ]],
  ["Gorillas", [
    ["grace", "Grace", "The school principal", "a gorilla with warm brown eyes", "calm, exact"],
    ["imani", "Imani", "The opera star", "a gorilla with a silver streak", "grand, musical"],
  ], [
    ["gus", "Gus", "The bodyguard", "a silverback gorilla", "very deep, soft"],
    ["bruce", "Bruce", "The fighter who quit", "a young black gorilla", "tired, low"],
  ]],
  ["Rhinos", [
    ["regina", "Regina", "The auctioneer", "a rhinoceros with a polished horn", "commanding"],
    ["greta", "Greta", "The head nurse", "a pale rhinoceros with two horns", "strict, warm"],
  ], [
    ["rex", "Rex", "The rival", "a rhinoceros with a big horn", "booming, cruel"],
    ["bronson", "Bronson", "The ex-soldier", "a scarred old rhinoceros", "rough, few-worded"],
  ]],
  ["Cows and bulls", [
    ["daisy", "Daisy", "The heart of the diner", "a black-and-white dairy cow with small horns", "warm country"],
    ["rosie", "Rosie", "The farm heiress", "a red-brown Highland cow with a shaggy fringe and curved horns", "bold, laughing"],
  ], [
    ["angus", "Angus", "The bouncer", "a huge black bull with thick horns", "deep, slow"],
    ["hank", "Hank", "The rancher", "a brown-and-white bull with horns", "drawling"],
  ]],
  ["Deer", [
    ["faye", "Faye", "The nurse everybody trusts", "a doe with big dark eyes", "gentle, young"],
    ["willow", "Willow", "The runaway bride", "a slender white-spotted deer with long lashes", "breathless"],
  ], [
    ["hart", "Hart", "The senator", "a stag with great antlers", "polished, deep"],
    ["rowan", "Rowan", "The carpenter", "a young stag with short antlers", "quiet, sincere"],
  ]],
  ["Rabbits", [
    ["coco", "Coco", "The singer with a secret", "a white rabbit with tall ears", "soft, breathy"],
    ["honey", "Honey", "The baker everybody loves", "a golden-brown lop-eared rabbit", "sunny"],
  ], [
    ["jack", "Jack", "The getaway driver", "a tall brown hare with long black-tipped ears", "clipped, fast"],
    ["benny", "Benny", "The pianist", "a grey rabbit with one bent ear", "soft, sad"],
  ]],
  ["Raccoons", [
    ["ruby", "Ruby", "The maid who sees everything", "a raccoon with a dark mask and bright eyes", "hushed, quick"],
    ["trixie", "Trixie", "The pickpocket with class", "a silver raccoon", "teasing"],
  ], [
    ["rocky", "Rocky", "The thief with a heart", "a raccoon", "quick, rough"],
    ["vinnie", "Vinnie", "The pawn-shop king", "a stocky raccoon", "nasal, sly"],
  ]],
];
const KIDS: Array<["f" | "m", ...Row]> = [
  ["m", "bean", "Bean", "The little boy nobody claims", "a small orange tabby kitten", ""],
  ["f", "peanut", "Peanut", "Hears everything", "a baby elephant girl with big ears", ""],
  ["m", "biscuit", "Biscuit", "Tells the truth by accident", "a golden retriever puppy boy", ""],
  ["f", "dot", "Dot", "The one left behind", "a spotted fawn girl", ""],
  ["m", "cub", "Cub", "The heir", "a lion cub boy", ""],
  ["f", "poppy", "Poppy", "Found the letter", "a little fox girl", ""],
];
/** THE FOOD (the owner, 12-23: "We need berry and strawberry face cast members"; "each species of fruit has male and female also"): every
 *  row's woman and man, in order, are the same food */
const FOOD: Array<[kind: string, women: Row[], men: Row[]]> = [
  ["Berries", [
    ["scarlett", "Scarlett", "The schemer", "a ripe strawberry woman, her leaves a swept hairstyle", "sharp, smooth"],
    ["violet", "Violet", "The quiet one who knows", "a plump deep-blue blueberry woman with a little crown top", "soft, knowing"],
    ["raz", "Raz", "The party girl", "a bright pink-red raspberry woman", "laughing, husky"],
    ["noir", "Odette", "The elegant widow", "a violet-purple blackberry woman made of round shiny berry beads", "cool, slow"],
    ["cherise", "Cherise", "The torch singer", "a shiny dark-red cherry woman with a long curved stem", "velvet"],
  ], [
    ["romeo", "Romeo", "The playboy", "a ripe red strawberry man with swept-back green leaves", "smooth, teasing"],
    ["indigo", "Indigo", "The bank manager", "a big blueberry man", "worried"],
    ["raspy", "Jasper", "The gossip columnist", "a dark-pink raspberry man", "dry, amused"],
    ["jet", "Jett", "The mysterious cousin", "a violet-purple blackberry man made of round shiny berry beads", "low, quiet"],
    ["rudy", "Rudy", "The twin nobody mentions", "a shiny dark-red cherry man with a green stem", "slick"],
  ]],
  ["Fruit", [
    ["ava", "Ava", "The one with the secret", "an avocado woman: half an avocado, her brown pit her round belly", "soft"],
    ["lola", "Lola", "The nightclub singer", "a shiny lime woman", "smoky"],
    ["goldie", "Goldie", "The bombshell", "a half-peeled ripe banana woman, her yellow peel falling like long blonde hair", "breathy"],
    ["georgia", "Georgia", "The sweetheart who isn't", "a fuzzy golden-pink peach woman with one leaf", "sugary southern"],
    ["melody", "Melody", "The news anchor", "a watermelon woman, her face on the red cut side", "crisp"],
    ["ananda", "Ananda", "The hotel owner", "a pineapple woman with a tall spiky green crown", "grand"],
    ["lemony", "Limona", "The sour sister", "a bright yellow lemon woman", "sour, clipped"],
  ], [
    ["carlos", "Carlos", "The ex-husband", "half an avocado, a man with green skin and a brown pit for a belly", "deep, tired"],
    ["lorenzo", "Lorenzo", "The charmer", "a shiny lime man with a pencil moustache", "smooth, smug"],
    ["bruno", "Bruno", "The gambler", "a half-peeled banana man", "tired, rough"],
    ["fuzz", "Clint", "The farm boy", "a fuzzy golden peach man with a leaf", "honest, slow"],
    ["walter", "Walter", "The loud uncle", "a big round watermelon man, his face on the red cut side", "booming, laughing"],
    ["pine", "Keoni", "Came back rich", "a tall pineapple man with a spiky green crown", "easy, deep"],
    ["limon", "Cedric", "The bitter brother", "a bright yellow lemon man", "sour, flat"],
  ]],
  ["Vegetables", [
    ["roma", "Roma", "The mother of the family", "a glossy red tomato woman with green calyx hair", "loud, warm"],
    ["olivia", "Olivia", "Makes everybody cry", "a purple onion woman with a swept top knot", "trembling"],
    ["tatiana", "Tatiana", "The maid who marries up", "a golden potato woman with freckles", "plain, determined"],
    ["brooke", "Brooke", "The doctor", "a green broccoli woman with a huge curly top", "calm, kind"],
    ["maizie", "Maizie", "Country girl in the big city", "a golden corn-cob woman with corn silk like long blonde hair", "bright country"],
    ["carmen", "Carmen", "The ex", "a long red chili-pepper woman", "fiery"],
  ], [
    ["marzano", "Marzano", "The restaurant king", "a big round red tomato man with a thick moustache", "rich, loud"],
    ["vidal", "Vidal", "The poet", "a brown onion man with papery skin", "sad, soft"],
    ["spud", "Spud", "The working man", "a brown potato man with a dented honest face", "plain, low"],
    ["basil", "Basil", "The fitness coach", "a green broccoli man with a huge curly top", "energetic"],
    ["amos", "Amos", "The farm patriarch", "an old golden corn-cob man with green husk leaves like a tall collar", "gruff, old"],
    ["diablo", "Diablo", "The hot-headed fighter", "a long red chili-pepper man", "hot, fast"],
  ]],
  ["Kitchen", [
    ["crystal", "Crystal", "The perfect wife", "a slice-of-golden-toast woman with a soft crust like a bob haircut", "sweet, tense"],
    ["brie", "Brie", "The mother-in-law", "an elegant wedge-of-brie woman", "dry, elderly"],
    ["margherita", "Margherita", "The boss's daughter", "a pizza-slice woman with melted cheese like wavy hair", "brash"],
    ["shelly", "Shelly", "The fragile bride", "a smooth boiled-egg woman with a tiny crack", "tiny, hopeful"],
    ["dolly", "Dolly", "Too sweet for this town", "a pink-glazed donut woman with sprinkles", "sweet, young"],
  ], [
    ["toby", "Toby", "The faithful husband", "a slice-of-toast man with heavy crust eyebrows", "deep"],
    ["stilton", "Stilton", "The smelly old lord", "a wedge of blue-veined cheese, a man with a monocle", "haughty"],
    ["tony", "Tony", "The boss", "a pepperoni-pizza-slice man", "gravelly"],
    ["eggbert", "Eggbert", "The best friend", "a boiled-egg man in round glasses, a tiny crack on his head", "nervous"],
    ["glazer", "Hollis", "The crooked policeman", "a chocolate-glazed ring-donut man with rainbow sprinkles", "guilty, low"],
  ]],
];
const actor = (world: SoapWorld, kind: string, sex: "f" | "m", [id, name, role, look, v]: Row, kid?: true): SoapActor =>
  ({ id, world, kind, sex, ...(kid ? { kid } : {}), name, role, look, voice: kid ? `a small ${sex === "f" ? "girl" : "boy"}'s voice` : `a ${v} ${sex === "f" ? "woman" : "man"}'s voice` });
export const SOAP_CAST: readonly SoapActor[] = [
  ...CAST.flatMap(([kind, w, m]) => [...w.map((r) => actor("animals", kind, "f", r)), ...m.map((r) => actor("animals", kind, "m", r))]),
  ...KIDS.map(([sex, ...r]) => actor("animals", "Kids", sex, r, true)),
  ...FOOD.flatMap(([kind, w, m]) => [...w.map((r) => actor("food", kind, "f", r)), ...m.map((r) => actor("food", kind, "m", r))]),
];
/** the shelves of the picker, in order */
export const SOAP_KINDS: readonly string[] = [...CAST.map(([k]) => k), "Kids"];
export const SOAP_FOODS: readonly string[] = FOOD.map(([k]) => k);
/** (bump ART when a portrait changes: files under public/ are kept a year) */
export const SOAP_ART = 2;
export const soapImg = (a: string | Pick<SoapActor, "id" | "own">): string => (typeof a !== "string" && a.own ? a.own : `/soaps/${typeof a === "string" ? a : a.id}.jpg?v=${SOAP_ART}`);

/** A MAKER'S OWN CREATURE, as a soap actor: what it is comes from the words it was made with, its picture from their account */
export const SOAP_OWN = "own:";
export function ownSoapActor(o: { rowId: string; name: string; desc: string; gender: string; img: string }): SoapActor {
  const look = o.desc.replace(/["\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || "the character in their picture";
  return { id: `${SOAP_OWN}${o.rowId}`, world: "animals", kind: "Yours", sex: o.gender === "f" ? "f" : "m", name: o.name.replace(/["\n]+/g, " ").trim().slice(0, 30) || "Star", role: "Your character", look, voice: `a ${o.gender === "f" ? "woman" : "man"}'s voice that suits them`, own: o.img };
}
