export type Addon = { id: string; name: string; detail: string; price: number; icon: string };

export const addons: Addon[] = [
  { id: "chocolate-cake-half", name: "Chocolate cake", detail: "½ kg, baked today", price: 950, icon: "🎂" },
  { id: "chocolates", name: "Chocolate box", detail: "Assorted, 16 pieces", price: 650, icon: "🍫" },
  { id: "teddy", name: "Teddy bear", detail: "Soft, 30 cm", price: 850, icon: "🧸" },
  { id: "balloons", name: "Balloons", detail: "3 helium balloons", price: 450, icon: "🎈" },
  { id: "vase", name: "Glass vase", detail: "Tall, clear glass", price: 600, icon: "🏺" },
];

export const getAddon = (id: string) => addons.find((addon) => addon.id === id);

export const formatPrice = (price: number) => `৳${price.toLocaleString("en-IN")}`;
