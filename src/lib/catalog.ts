// Demo catalogue. Everything a real API would return lives here so pages only import data + helpers.

export type ProductType =
  | "roses"
  | "mixed"
  | "lilies"
  | "orchids"
  | "sunflowers"
  | "gerberas"
  | "tulips"
  | "plants"
  | "combos";

export type OccasionSlug =
  | "birthday"
  | "anniversary"
  | "love"
  | "congratulations"
  | "get-well"
  | "sympathy"
  | "thank-you"
  | "mothers-day"
  | "just-because";

export type Colour = "red" | "pink" | "white" | "yellow" | "orange" | "purple" | "mixed" | "green";

export type Size = { id: "classic" | "deluxe" | "grand"; label: string; detail: string; price: number };

export type Product = {
  slug: string;
  name: string;
  type: ProductType;
  occasions: OccasionSlug[];
  colours: Colour[];
  tagline: string;
  description: string;
  sizes: Size[];
  images: string[];
  included: string[];
  rating: number;
  reviewCount: number;
  popularity: number;
  badge?: "Best seller" | "New" | "Florist's pick" | "Limited";
  sameDay: boolean;
};

export const productTypes: { slug: ProductType; label: string; blurb: string }[] = [
  { slug: "roses", label: "Roses", blurb: "Hand-tied roses, from a single dozen to a grand fifty." },
  { slug: "mixed", label: "Mixed bouquets", blurb: "Seasonal stems arranged by our florists each morning." },
  { slug: "lilies", label: "Lilies", blurb: "Fragrant stargazers and elegant whites." },
  { slug: "orchids", label: "Orchids", blurb: "Long-lasting orchid plants and orchid bouquets." },
  { slug: "sunflowers", label: "Sunflowers", blurb: "Bright, happy stems that light up a room." },
  { slug: "gerberas", label: "Gerberas", blurb: "Playful, colourful daisies for every mood." },
  { slug: "tulips", label: "Tulips", blurb: "Imported tulips, available while the season lasts." },
  { slug: "plants", label: "Plants", blurb: "Indoor plants that keep giving long after the day." },
  { slug: "combos", label: "Flowers & cake", blurb: "Flowers paired with a fresh cake from our partner bakery." },
];

export const occasions: { slug: OccasionSlug; label: string; image: string; intro: string }[] = [
  { slug: "birthday", label: "Birthday", image: "/products/birthday-roses-cake.jpg", intro: "Bright bouquets and flower-and-cake combos to make their day. Add a cake, balloons or a teddy at checkout." },
  { slug: "anniversary", label: "Anniversary", image: "/products/anniversary-cake-roses.jpg", intro: "Celebrate the years together with roses, lilies and something sweet. Midnight delivery available." },
  { slug: "love", label: "Love & romance", image: "/products/crimson-promise.jpg", intro: "Red roses, blush pinks and grand gestures, hand-tied the same day." },
  { slug: "congratulations", label: "Congratulations", image: "/products/grand-celebration.jpg", intro: "New job, new home, results day or a new baby: flowers that say well done." },
  { slug: "get-well", label: "Get well soon", image: "/products/sunshine-bouquet.jpg", intro: "Cheerful, gentle arrangements for homes and hospitals across Dhaka." },
  { slug: "sympathy", label: "Sympathy", image: "/products/white-roses.jpg", intro: "Quiet whites and soft greens, delivered with care and discretion." },
  { slug: "thank-you", label: "Thank you", image: "/products/garden-party.jpg", intro: "A thoughtful way to say thank you to a teacher, colleague or host." },
  { slug: "mothers-day", label: "For Ammu", image: "/products/pink-lemonade.jpg", intro: "Soft pinks, orchids and plants for the woman who deserves them most." },
  { slug: "just-because", label: "Just because", image: "/products/tulip-medley.jpg", intro: "No reason needed. Little luxuries for an ordinary Tuesday." },
];

export const colours: { slug: Colour; label: string; swatch: string }[] = [
  { slug: "red", label: "Red", swatch: "#b3263a" },
  { slug: "pink", label: "Pink", swatch: "#e48aa3" },
  { slug: "white", label: "White", swatch: "#f6f1ea" },
  { slug: "yellow", label: "Yellow", swatch: "#f2c230" },
  { slug: "orange", label: "Orange", swatch: "#ec8a3a" },
  { slug: "purple", label: "Purple", swatch: "#8e5aa8" },
  { slug: "green", label: "Green", swatch: "#6f9465" },
  { slug: "mixed", label: "Mixed", swatch: "conic-gradient(#b3263a, #f2c230, #e48aa3, #8e5aa8, #b3263a)" },
];

const sizes = (classic: number, deluxe: number, grand: number, unit = "stems", counts: [number, number, number] = [12, 24, 50]): Size[] => [
  { id: "classic", label: "Classic", detail: `${counts[0]} ${unit}`, price: classic },
  { id: "deluxe", label: "Deluxe", detail: `${counts[1]} ${unit}`, price: deluxe },
  { id: "grand", label: "Grand", detail: `${counts[2]} ${unit}`, price: grand },
];

const plantSizes = (small: number, medium: number, large: number): Size[] => [
  { id: "classic", label: "Small", detail: "Desk size, ceramic pot", price: small },
  { id: "deluxe", label: "Medium", detail: "Table size, ceramic pot", price: medium },
  { id: "grand", label: "Large", detail: "Floor size, premium planter", price: large },
];

const comboSizes = (classic: number, deluxe: number, grand: number): Size[] => [
  { id: "classic", label: "Classic", detail: "Bouquet + ½ kg cake", price: classic },
  { id: "deluxe", label: "Deluxe", detail: "Bigger bouquet + 1 kg cake", price: deluxe },
  { id: "grand", label: "Grand", detail: "Grand bouquet + 1 kg cake + balloons", price: grand },
];

const wrapped = ["Hand-tied by a Phool Ghor florist", "Premium wrapping paper and satin ribbon", "Free message card", "Flower food and care card"];
const plantIncluded = ["Healthy plant, nursery-checked", "Ceramic pot with drainage saucer", "Free message card", "Plant care card"];
const comboIncluded = ["Hand-tied bouquet", "Fresh cake from our partner bakery (baked the same day)", "Candles and a knife", "Free message card"];

export const products: Product[] = [
  {
    slug: "crimson-promise", name: "Crimson Promise", type: "roses", occasions: ["love", "anniversary", "just-because"], colours: ["red"],
    tagline: "A dome of deep red roses", description: "Our signature red-rose dome: long-stem roses packed tightly and finished in clear wrap so every bloom shows. The arrangement people ask for by name.",
    sizes: sizes(2450, 3950, 7450), images: ["/products/crimson-promise.jpg", "/products/red-garden-roses.jpg"], included: wrapped, rating: 4.9, reviewCount: 412, popularity: 100, badge: "Best seller", sameDay: true,
  },
  {
    slug: "blush-and-crimson", name: "Blush & Crimson", type: "roses", occasions: ["love", "anniversary", "birthday"], colours: ["red", "pink"],
    tagline: "Red and pink roses with baby's breath", description: "Red and blush-pink roses softened with clouds of baby's breath, wrapped in white. Romantic without being too serious.",
    sizes: sizes(2650, 4250, 7850), images: ["/products/blush-and-crimson.jpg", "/products/red-roses-babys-breath.jpg"], included: wrapped, rating: 4.9, reviewCount: 268, popularity: 95, badge: "Florist's pick", sameDay: true,
  },
  {
    slug: "golden-hour-roses", name: "Golden Hour Roses", type: "roses", occasions: ["anniversary", "love", "congratulations"], colours: ["red"],
    tagline: "Red roses in gold-trim wrap", description: "Velvet red roses and baby's breath in an ivory-and-gold wrap. Made for anniversaries and big moments.",
    sizes: sizes(2850, 4450, 7950), images: ["/products/golden-hour-roses.jpg", "/products/red-roses-babys-breath.jpg"], included: wrapped, rating: 4.8, reviewCount: 143, popularity: 82, sameDay: true,
  },
  {
    slug: "red-roses-babys-breath", name: "Classic Dozen", type: "roses", occasions: ["love", "birthday", "just-because"], colours: ["red", "white"],
    tagline: "The timeless red rose bouquet", description: "Red roses with baby's breath. Simple, classic and always right. Our most-sent bouquet for first dates and 'sorry'.",
    sizes: sizes(1950, 3450, 6950), images: ["/products/red-roses-babys-breath.jpg", "/products/crimson-promise.jpg"], included: wrapped, rating: 4.8, reviewCount: 389, popularity: 92, sameDay: true,
  },
  {
    slug: "white-roses", name: "Pure Grace", type: "roses", occasions: ["sympathy", "thank-you", "get-well"], colours: ["white"],
    tagline: "Soft white garden roses", description: "Creamy white roses with fresh greenery. Calm and dignified, often chosen for sympathy and quiet thank-yous.",
    sizes: sizes(2350, 3850, 7250), images: ["/products/white-roses.jpg"], included: wrapped, rating: 4.9, reviewCount: 97, popularity: 60, sameDay: true,
  },
  {
    slug: "pink-lemonade", name: "Pink Lemonade", type: "gerberas", occasions: ["birthday", "mothers-day", "thank-you", "just-because"], colours: ["pink"],
    tagline: "Pink gerberas, carnations and astilbe", description: "Pink gerberas, carnations and feathery astilbe in a rose-pink wrap. Sweet and cheerful, a favourite for Ammu.",
    sizes: sizes(1850, 2950, 4950, "stems", [10, 18, 30]), images: ["/products/pink-lemonade.jpg"], included: wrapped, rating: 4.8, reviewCount: 176, popularity: 88, badge: "Best seller", sameDay: true,
  },
  {
    slug: "ruby-gerbera", name: "Ruby Gerbera", type: "gerberas", occasions: ["birthday", "congratulations", "just-because"], colours: ["red", "white"],
    tagline: "Red gerberas with white spray roses", description: "Bold red gerberas and white spray roses in a gift-ready wrap with handles. Easy to carry and impossible to miss.",
    sizes: sizes(1750, 2850, 4650, "stems", [10, 18, 30]), images: ["/products/ruby-gerbera.jpg"], included: wrapped, rating: 4.7, reviewCount: 88, popularity: 66, sameDay: true,
  },
  {
    slug: "sunny-side-up", name: "Sunny Side Up", type: "gerberas", occasions: ["get-well", "birthday", "just-because"], colours: ["yellow", "red", "mixed"],
    tagline: "Yellow and red gerbera mix", description: "A sunny yellow gerbera centre framed by red and white blooms. Guaranteed to brighten a hospital room.",
    sizes: sizes(1650, 2750, 4450, "stems", [10, 18, 30]), images: ["/products/sunny-side-up.jpg"], included: wrapped, rating: 4.7, reviewCount: 64, popularity: 58, sameDay: true,
  },
  {
    slug: "festival-glow", name: "Festival Glow", type: "mixed", occasions: ["congratulations", "birthday", "thank-you"], colours: ["orange", "red", "yellow", "mixed"],
    tagline: "Orange, red and gold in a round posy", description: "A round posy of red roses ringed with orange and gold blooms. It has the warmth of a Boishakh morning.",
    sizes: sizes(2250, 3650, 6250, "stems", [20, 35, 60]), images: ["/products/festival-glow.jpg"], included: wrapped, rating: 4.8, reviewCount: 72, popularity: 70, badge: "New", sameDay: true,
  },
  {
    slug: "rajanigandha-rose", name: "Rajanigandha & Rose", type: "mixed", occasions: ["anniversary", "love", "thank-you"], colours: ["pink", "red", "white"],
    tagline: "Tuberose, roses and lisianthus", description: "Fragrant rajanigandha (tuberose) with deep red and pink roses and soft lisianthus. The scent fills the whole room.",
    sizes: sizes(2150, 3450, 5850, "stems", [15, 25, 45]), images: ["/products/rajanigandha-rose.jpg"], included: wrapped, rating: 4.9, reviewCount: 121, popularity: 78, badge: "Florist's pick", sameDay: true,
  },
  {
    slug: "garden-party", name: "Garden Party", type: "mixed", occasions: ["thank-you", "congratulations", "birthday", "just-because"], colours: ["orange", "pink", "yellow", "mixed"],
    tagline: "Alstroemeria, chrysanthemums and roses", description: "An abundant, just-picked mix of alstroemeria, button chrysanthemums, daisies and roses in sunset tones.",
    sizes: sizes(2350, 3750, 6450, "stems", [20, 35, 60]), images: ["/products/garden-party.jpg"], included: wrapped, rating: 4.8, reviewCount: 104, popularity: 74, sameDay: true,
  },
  {
    slug: "midnight-mums", name: "Midnight Mums", type: "mixed", occasions: ["birthday", "congratulations", "just-because"], colours: ["pink", "yellow", "purple", "mixed"],
    tagline: "Spider mums in a black gift wrap", description: "Pink, peach and lilac spider chrysanthemums with baby's breath, wrapped in matte black paper. Modern and a little dramatic.",
    sizes: sizes(1950, 3150, 5450, "stems", [12, 20, 35]), images: ["/products/midnight-mums.jpg"], included: wrapped, rating: 4.6, reviewCount: 39, popularity: 52, badge: "New", sameDay: true,
  },
  {
    slug: "moonlit-orchid", name: "Moonlit Orchid", type: "orchids", occasions: ["congratulations", "anniversary", "thank-you"], colours: ["purple", "white"],
    tagline: "Blue dendrobium orchids with white lilies", description: "Dyed-blue dendrobium orchids with white lilies and chrysanthemums. A striking, long-lasting bouquet.",
    sizes: sizes(3250, 4950, 8450, "stems", [10, 18, 30]), images: ["/products/moonlit-orchid.jpg"], included: wrapped, rating: 4.8, reviewCount: 58, popularity: 61, badge: "Limited", sameDay: false,
  },
  {
    slug: "stargazer-lilies", name: "Stargazer", type: "lilies", occasions: ["anniversary", "mothers-day", "congratulations"], colours: ["pink"],
    tagline: "Pink stargazer lilies in a glass vase", description: "Fragrant pink stargazer lilies delivered in a tall glass vase, ready to place on the table. Buds open over several days.",
    sizes: sizes(2750, 4150, 6950, "stems", [3, 6, 10]), images: ["/products/stargazer-lilies.jpg"], included: ["Glass vase included", "Lilies delivered in bud so they open at home", "Free message card", "Flower food and care card"], rating: 4.8, reviewCount: 83, popularity: 64, sameDay: true,
  },
  {
    slug: "grand-celebration", name: "Grand Celebration", type: "sunflowers", occasions: ["congratulations", "birthday", "get-well"], colours: ["yellow", "orange", "mixed"],
    tagline: "Sunflowers, lilies and roses in a vase", description: "Our showpiece: sunflowers, lilies, roses, hypericum and ferns in a deep glass vase. Made for openings, promotions and big birthdays.",
    sizes: sizes(4450, 6450, 9950, "stems", [25, 40, 65]), images: ["/products/grand-celebration.jpg"], included: ["Glass vase included", "Designed by a senior florist", "Free message card", "Flower food and care card"], rating: 4.9, reviewCount: 66, popularity: 72, badge: "Florist's pick", sameDay: false,
  },
  {
    slug: "sunshine-bouquet", name: "Sunshine", type: "sunflowers", occasions: ["get-well", "thank-you", "just-because"], colours: ["yellow", "mixed"],
    tagline: "A sunflower with wildflowers", description: "One big sunflower surrounded by alstroemeria, statice and solidago in a blush wrap. Pure happiness.",
    sizes: sizes(1550, 2650, 4250, "stems", [8, 15, 25]), images: ["/products/sunshine-bouquet.jpg"], included: wrapped, rating: 4.7, reviewCount: 91, popularity: 68, sameDay: true,
  },
  {
    slug: "tulip-medley", name: "Tulip Medley", type: "tulips", occasions: ["just-because", "mothers-day", "birthday"], colours: ["pink", "red", "yellow", "mixed"],
    tagline: "Imported pink, red and yellow tulips", description: "Imported Dutch tulips in pink, red and butter yellow. Tulips keep growing in the vase, so expect them to dance.",
    sizes: sizes(3450, 5950, 10950, "stems", [10, 20, 40]), images: ["/products/tulip-medley.jpg"], included: wrapped, rating: 4.7, reviewCount: 44, popularity: 55, badge: "Limited", sameDay: false,
  },
  {
    slug: "white-orchid-plant", name: "White Phalaenopsis", type: "orchids", occasions: ["sympathy", "congratulations", "thank-you", "mothers-day"], colours: ["white"],
    tagline: "White moth orchid plant", description: "An elegant white moth orchid that blooms for weeks. Low-maintenance, perfect for offices and new homes.",
    sizes: plantSizes(2950, 4450, 6950), images: ["/products/white-orchid-plant.jpg"], included: plantIncluded, rating: 4.9, reviewCount: 77, popularity: 63, sameDay: true,
  },
  {
    slug: "pink-orchid-plant", name: "Magenta Orchid", type: "orchids", occasions: ["mothers-day", "birthday", "get-well"], colours: ["pink", "purple"],
    tagline: "Vivid magenta orchid plant", description: "A bold magenta phalaenopsis with several flowering spikes. It reblooms each year with a little care.",
    sizes: plantSizes(2850, 4250, 6650), images: ["/products/pink-orchid-plant.jpg"], included: plantIncluded, rating: 4.8, reviewCount: 52, popularity: 57, sameDay: true,
  },
  {
    slug: "peace-lily", name: "Peace Lily", type: "plants", occasions: ["sympathy", "get-well", "congratulations"], colours: ["white", "green"],
    tagline: "Air-purifying peace lily", description: "A lush peace lily that purifies the air and tells you when it's thirsty. A gentle gift that lasts for years.",
    sizes: plantSizes(1450, 2450, 3950), images: ["/products/peace-lily.jpg"], included: plantIncluded, rating: 4.8, reviewCount: 69, popularity: 54, sameDay: true,
  },
  {
    slug: "zz-plant", name: "ZZ Plant", type: "plants", occasions: ["congratulations", "thank-you", "just-because"], colours: ["green"],
    tagline: "Practically unkillable ZZ plant", description: "Glossy, architectural and almost impossible to kill. Thrives in low light. Ideal for busy people and office desks.",
    sizes: plantSizes(1350, 2250, 3650), images: ["/products/zz-plant.jpg"], included: plantIncluded, rating: 4.7, reviewCount: 48, popularity: 50, sameDay: true,
  },
  {
    slug: "desk-buddy-plant", name: "Desk Buddy", type: "plants", occasions: ["thank-you", "congratulations", "just-because"], colours: ["green"],
    tagline: "A small plant in a white pot", description: "A cheerful little plant in a white ceramic pot that fits any desk. A small thank-you that stays around.",
    sizes: plantSizes(950, 1650, 2850), images: ["/products/desk-buddy-plant.jpg"], included: plantIncluded, rating: 4.6, reviewCount: 35, popularity: 46, sameDay: true,
  },
  {
    slug: "birthday-roses-cake", name: "Birthday Roses & Cake", type: "combos", occasions: ["birthday", "love"], colours: ["red"],
    tagline: "Red roses with a 'Happy Birthday' cake", description: "Red roses in a satin-ribbon wrap with a vanilla cake piped with your birthday message. Our most-loved combo.",
    sizes: comboSizes(3250, 4650, 7250), images: ["/products/birthday-roses-cake.jpg", "/products/chocolate-cake.jpg"], included: comboIncluded, rating: 4.9, reviewCount: 301, popularity: 98, badge: "Best seller", sameDay: true,
  },
  {
    slug: "anniversary-cake-roses", name: "Anniversary Cake & Roses", type: "combos", occasions: ["anniversary", "love"], colours: ["red", "white"],
    tagline: "Two-tier cake dressed with red roses", description: "An elegant two-tier white cake dressed with fresh red roses, plus a matching rose bouquet. Midnight delivery available.",
    sizes: comboSizes(4950, 6450, 8950), images: ["/products/anniversary-cake-roses.jpg", "/products/golden-hour-roses.jpg"], included: comboIncluded, rating: 4.9, reviewCount: 118, popularity: 86, sameDay: false,
  },
  {
    slug: "ammu-chocolate-combo", name: "Chocolate Cake & Pinks", type: "combos", occasions: ["mothers-day", "birthday", "thank-you"], colours: ["pink"],
    tagline: "Chocolate cake with pink gerberas", description: "A rich chocolate fudge cake with your message in icing, paired with our Pink Lemonade bouquet.",
    sizes: comboSizes(3150, 4450, 6950), images: ["/products/chocolate-cake.jpg", "/products/pink-lemonade.jpg"], included: comboIncluded, rating: 4.8, reviewCount: 87, popularity: 76, sameDay: true,
  },
];

export const getProduct = (slug: string) => products.find((product) => product.slug === slug);
export const getOccasion = (slug: string) => occasions.find((occasion) => occasion.slug === slug);
export const typeLabel = (type: ProductType) => productTypes.find((item) => item.slug === type)?.label ?? type;
export const occasionLabel = (slug: OccasionSlug) => occasions.find((item) => item.slug === slug)?.label ?? slug;
export const fromPrice = (product: Product) => Math.min(...product.sizes.map((size) => size.price));

/** Free-text search over name, tagline, type, occasions and colours ("roses" matches rose products). */
export function matchesQuery(product: Product, query: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [
    product.name,
    product.tagline,
    typeLabel(product.type),
    product.type,
    ...product.occasions.map(occasionLabel),
    ...product.occasions,
    ...product.colours,
  ]
    .join(" ")
    .toLowerCase();
  // Accept singular/plural: "roses" matches "rose", "lily" matches "lilies".
  const stem = (word: string) => word.replace(/(ies|es|s)$/, "");
  return words.every((word) => haystack.includes(word) || haystack.includes(stem(word)));
}

export function relatedProducts(product: Product, count = 4) {
  return products
    .filter((other) => other.slug !== product.slug)
    .map((other) => ({
      other,
      score: (other.type === product.type ? 3 : 0) + other.occasions.filter((o) => product.occasions.includes(o)).length + other.popularity / 100,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ other }) => other);
}
