export type Review = { id: string; product: string; name: string; area: string; rating: number; date: string; title: string; body: string; occasion: string };

export const reviews: Review[] = [
  { id: "r1", product: "crimson-promise", name: "Tanvir H.", area: "Gulshan", rating: 5, date: "2026-11-28", title: "She cried (the good kind)", body: "Ordered at 11 am, delivered at 4 pm sharp. The roses were even bigger than the photo and they sent me a picture before delivery.", occasion: "Anniversary" },
  { id: "r2", product: "sunny-side-up", name: "Nusrat J.", area: "Dhanmondi", rating: 5, date: "2026-11-21", title: "Brightened her birthday", body: "The gerberas were fresh and full, and the card message was hand-written perfectly. Rider called before arriving.", occasion: "Birthday" },
  { id: "r3", product: "pink-lemonade", name: "Farhan A.", area: "Uttara", rating: 5, date: "2026-11-15", title: "Sent from Toronto", body: "I live abroad and ordered for my mother. The team kept me updated on WhatsApp and Ammu loved the colours.", occasion: "For Ammu" },
  { id: "r4", product: "blush-and-crimson", name: "Sadia R.", area: "Banani", rating: 5, date: "2026-11-09", title: "Beautifully wrapped", body: "The wrapping was so neat. The flowers lasted 8 days with the flower food they included.", occasion: "Love" },
  { id: "r5", product: "white-orchid-plant", name: "Mahmud K.", area: "Bashundhara", rating: 5, date: "2026-11-02", title: "Perfect office gift", body: "Sent to a client's new office. Still blooming three weeks later. Very professional delivery.", occasion: "Congratulations" },
  { id: "r6", product: "garden-party", name: "Ishrat Z.", area: "Mirpur", rating: 4, date: "2026-10-27", title: "Lovely, slight colour change", body: "They called to say one flower was out of stock and swapped it for a similar one. Still looked gorgeous.", occasion: "Thank you" },
  { id: "r7", product: "rajanigandha-rose", name: "Rafiq U.", area: "Mohammadpur", rating: 5, date: "2026-10-19", title: "The smell!", body: "The rajanigandha filled the whole flat. My wife said it was the best anniversary flowers in 12 years.", occasion: "Anniversary" },
  { id: "r8", product: "golden-hour-roses", name: "Priyanka D.", area: "Lalmatia", rating: 5, date: "2026-10-12", title: "Midnight surprise worked", body: "Booked the midnight slot and they arrived at 11:50 pm. Total surprise. Worth the extra charge.", occasion: "Anniversary" },
  { id: "r9", product: "sunshine-bouquet", name: "Arif M.", area: "Badda", rating: 5, date: "2026-10-04", title: "Cheered up my dad", body: "Delivered to the hospital ward. The rider knew the visiting rules and handed it to the nurse station.", occasion: "Get well" },
  { id: "r10", product: "crimson-promise", name: "Shuvo B.", area: "Khilgaon", rating: 5, date: "2026-09-29", title: "Worth every taka", body: "Went for the Grand 50 roses. Absolutely stunning, and the bKash payment was quick.", occasion: "Love" },
  { id: "r11", product: "peace-lily", name: "Lamia S.", area: "Uttara", rating: 4, date: "2026-09-20", title: "Healthy plant", body: "Plant arrived healthy with a care card. Pot was a bit smaller than I expected, but nice quality.", occasion: "Sympathy" },
  { id: "r12", product: "grand-celebration", name: "Kamrul I.", area: "Motijheel", rating: 5, date: "2026-09-11", title: "Showstopper at our opening", body: "Ordered two for our branch opening. Everyone asked where they were from.", occasion: "Congratulations" },
];

export const reviewsFor = (slug: string) => reviews.filter((review) => review.product === slug);
