import "server-only";
// The words on the search pages (src/lib/landing.ts). Prices, fees, times and payment methods come
// from the shop data, so the page can't promise something the admin has changed.

export type LandingFacts = {
  count: number;
  /** "৳1,449" */
  lowest: string;
  highest: string;
  /** "2 pm" */
  cutoff: string;
  /** "bKash or cash on delivery" */
  pay: string;
  /** "Dhaka city ৳150, Greater Dhaka ৳300" */
  fees: string;
  /** Extra charge for the midnight slot, "৳300", or "" when it is off or free. */
  midnightExtra: string;
  midnightTime: string;
  bookableDays: number;
};

export type LandingCopy = {
  /** Page title in Google, without the shop name. */
  title: string;
  heading: string;
  description: (facts: LandingFacts) => string;
  intro: (facts: LandingFacts) => string;
  /** One line in Bangla, for people who search in Bangla. */
  bangla: string;
  sections: (facts: LandingFacts) => { title: string; text: string }[];
  keywords: string[];
};

const midnightLine = (f: LandingFacts) => (f.midnightTime ? ` For a surprise as the date changes, choose the midnight slot (${f.midnightTime}) at checkout.` : "");
const priceSpan = (f: LandingFacts) => (f.lowest === f.highest ? f.lowest : `${f.lowest} to ${f.highest}`);

export const landingCopy: Record<string, LandingCopy> = {
  "rose-bouquets": {
    title: "Rose Bouquet Delivery in Dhaka",
    heading: "Rose bouquets in Dhaka",
    description: (f) => `Fresh rose bouquets from ${f.lowest}, delivered the same day in Dhaka when you order by ${f.cutoff}. Red, pink, white and lavender roses.`,
    intro: (f) => `${f.count} bouquets with fresh roses, from ${f.lowest}. Order by ${f.cutoff} for delivery in Dhaka today.`,
    bangla: "গোলাপ ফুলের তোড়া অনলাইনে অর্ডার করুন, ঢাকার যেকোনো ঠিকানায় পৌঁছে দেব।",
    sections: (f) => [
      { title: "Which colour of rose to send", text: "Red roses are the classic for love and anniversaries. Pink says thank you or happy birthday, white suits a wedding, an apology or a quiet moment, and lavender is the unusual choice for someone who has had plenty of red ones." },
      { title: "Rose bouquet price in Bangladesh", text: `Our rose bouquets (golap fuler tora) cost ${priceSpan(f)}. The wrapping and a hand-written message card are included. Delivery is added at checkout: ${f.fees}. For a small bouquet or a big one of 50 or 100 roses, message us and we will give you a price.` },
    ],
    keywords: ["rose bouquet dhaka", "red rose bouquet", "rose delivery dhaka", "rose bouquet price in bangladesh", "red rose bouquet price in bangladesh", "white rose bouquet price in bangladesh", "50 rose bouquet price", "100 rose bouquet price", "golap ful", "golap fuler tora", "গোলাপ ফুল", "গোলাপ ফুলের তোড়া", "গোলাপ ফুলের তোড়া দাম", "লাল গোলাপ ফুলের তোড়া"],
  },
  "lily-bouquets": {
    title: "Lily Bouquet Delivery in Dhaka",
    heading: "Lily bouquets in Dhaka",
    description: (f) => `Lily bouquets from ${f.lowest}: pink stargazer, Oriental and white lilies with roses and lisianthus. Same-day delivery in Dhaka, order by ${f.cutoff}.`,
    intro: (f) => `Big, scented lilies arranged with roses, lisianthus and asters. From ${f.lowest}, delivered in Dhaka the same day if you order by ${f.cutoff}.`,
    bangla: "লিলি ফুলের তোড়া অর্ডার করুন, ঢাকায় হোম ডেলিভারি।",
    sections: (f) => [
      { title: "Lily bouquet price in Bangladesh", text: `Our lily bouquets cost ${priceSpan(f)}, wrapping and message card included. We arrange lilies with other flowers and sell them as a bouquet, not by the piece.` },
      { title: "Why some lilies arrive in bud", text: "Lilies open one after another over several days. A few closed buds on the day of delivery is a good sign: the bouquet will still be opening when other flowers have finished." },
      { title: "Before you put them on the table", text: "Pull off the orange pollen as each flower opens, because it stains clothes and tablecloths. Lilies are poisonous to cats, so choose roses or gerberas for a home with a cat." },
    ],
    keywords: ["lily bouquet dhaka", "lily flower price in bangladesh", "lily bouquet price in bangladesh", "white lily bouquet", "pink lily bouquet", "stargazer lily", "লিলি ফুল", "লিলি ফুলের তোড়া", "লিলি ফুলের দাম"],
  },
  "gerbera-bouquets": {
    title: "Gerbera Bouquet Delivery in Dhaka",
    heading: "Gerbera bouquets in Dhaka",
    description: (f) => `Bright gerbera daisy bouquets from ${f.lowest} in red, orange, pink and white. Same-day flower delivery in Dhaka when you order by ${f.cutoff}.`,
    intro: (f) => `Large, cheerful daisies in strong colours, from ${f.lowest}. An easy choice when you don't know their favourite flower.`,
    bangla: "জারবেরা ফুলের তোড়া, ঢাকায় একই দিনে ডেলিভারি।",
    sections: (f) => [
      { title: "Gerbera bouquet price in Bangladesh", text: `Our bouquets with gerberas cost ${priceSpan(f)}, wrapping and message card included. Delivery is added at checkout: ${f.fees}.` },
      { title: "When gerberas are the right choice", text: "They look happy without being romantic, so they suit friends, colleagues, teachers and anyone who is unwell. They have almost no scent, which many hospital rooms and offices prefer." },
      { title: "Keeping gerberas upright", text: "Their stems are soft. Stand them in a few centimetres of water, not a full vase, and change it every two days." },
    ],
    keywords: ["gerbera bouquet dhaka", "gerbera flower price in bangladesh", "gerbera daisy bouquet", "জারবেরা ফুল", "জারবেরা ফুলের তোড়া", "জারবেরা ফুলের দাম"],
  },
  "chrysanthemum-bouquets": {
    title: "Chrysanthemum Bouquet Delivery in Dhaka",
    heading: "Chrysanthemum bouquets in Dhaka",
    description: (f) => `Chrysanthemum bouquets from ${f.lowest}: white, blush, magenta and pink blooms, some with roses and lilies. Same-day delivery in Dhaka by our own riders.`,
    intro: (f) => `Full, long-lasting chandramallika blooms on their own or with roses and lilies, from ${f.lowest}.`,
    bangla: "চন্দ্রমল্লিকা ফুলের তোড়া অনলাইনে কিনুন, ঢাকায় হোম ডেলিভারি।",
    sections: () => [
      { title: "A winter flower that lasts", text: "Chrysanthemums are in season in Bangladesh through the cool months, and they are among the longest-lasting cut flowers. Trim the stems and change the water every two days to get the most from them." },
      { title: "What the colours say", text: "White and blush are calm, for sympathy, get-well wishes and thank-yous. Magenta and bright pink are for birthdays and good news." },
    ],
    keywords: ["chrysanthemum bouquet dhaka", "chandramallika flower", "chandromollika ful", "চন্দ্রমল্লিকা ফুল"],
  },
  "flower-bag-bouquets": {
    title: "Flower Bag Bouquets in Dhaka",
    heading: "Flower bag bouquets",
    description: (f) => `Fresh roses, lilies and chrysanthemums arranged in a gift handbag, from ${f.lowest}. No vase needed. Same-day delivery in Dhaka, order by ${f.cutoff}.`,
    intro: (f) => `Fresh flowers arranged inside a gift handbag, ready to carry and ready to put on a table. ${f.count} designs from ${f.lowest}.`,
    bangla: "ব্যাগে সাজানো তাজা ফুলের তোড়া, উপহারের জন্য একদম তৈরি।",
    sections: () => [
      { title: "Why send flowers in a bag?", text: "The person who gets it has nothing to do: no wrapping to cut, no vase to find. It stands on its own on a desk, a restaurant table or a hospital shelf, and it is easy to carry home." },
      { title: "Looking after a flower bag", text: "Keep it out of direct sun and away from the AC. Add a little water to the flowers every day, and lift out any bloom that fades so the rest stay fresh." },
    ],
    keywords: ["flower bag bouquet", "flower handbag bouquet dhaka", "flower box dhaka", "flower gift dhaka", "bouquet bag price in bangladesh", "ফুলের ব্যাগ", "ফুলের গিফট"],
  },
  "mixed-flower-bouquets": {
    title: "Mixed Flower Bouquet Delivery in Dhaka",
    heading: "Mixed flower bouquets in Dhaka",
    description: (f) => `Mixed flower bouquets from ${f.lowest}: roses, chrysanthemums, lilies, asters and gladiolus together. Same-day delivery in Dhaka, order by ${f.cutoff}.`,
    intro: (f) => `Several kinds of fresh flower in one arrangement, chosen to look good together. ${f.count} designs from ${f.lowest}.`,
    bangla: "নানা রকম তাজা ফুলের মিক্সড তোড়া, ঢাকায় একই দিনে ডেলিভারি।",
    sections: (f) => [
      { title: "What is in a mixed bouquet?", text: "Usually one or two large flowers, such as roses or a lily, then chrysanthemums and asters to fill it out, and something light like baby's breath or statice around the edge. Each bouquet's page lists the flowers in it." },
      { title: "When to choose a mix over roses", text: "When you don't know their favourite flower, or when a dozen roses would say too much. A mix suits parents, colleagues, teachers and hosts, and it stays interesting for longer because the flowers open and fade at different times." },
      { title: "Mixed flower bouquet price", text: `Ours cost ${priceSpan(f)}, wrapping and message card included. Delivery is added at checkout: ${f.fees}.` },
    ],
    keywords: ["mixed flower bouquet dhaka", "mix flower bouquet", "mixed bouquet price in bangladesh", "colourful flower bouquet", "মিক্সড ফুলের তোড়া", "মিক্স ফুলের তোড়া"],
  },
  "red-flower-bouquets": {
    title: "Red Flower Bouquet Delivery in Dhaka",
    heading: "Red flower bouquets in Dhaka",
    description: (f) => `Red flower bouquets from ${f.lowest}: red roses and red gerberas, with white, pink or orange. Same-day delivery in Dhaka when you order by ${f.cutoff}.`,
    intro: (f) => `Red roses and red gerberas, arranged with a second colour so the red stands out. ${f.count} bouquets from ${f.lowest}.`,
    bangla: "লাল ফুলের তোড়া অর্ডার করুন, লাল গোলাপ আর লাল জারবেরা, ঢাকায় হোম ডেলিভারি।",
    sections: (f) => [
      { title: "Red roses or red gerberas?", text: "Red roses are romantic, and everyone reads them that way. Red gerberas are just as bright but friendly, so they work for a birthday, a new job or a thank-you." },
      { title: "Busy days for red flowers", text: `Red is in demand before 14 February, and for Pohela Boishakh and 16 December too. You can book up to ${f.bookableDays} days ahead.` },
    ],
    keywords: ["red flower bouquet dhaka", "red flower bouquet", "red flower bouquet price in bangladesh", "red gerbera bouquet", "লাল ফুল", "লাল ফুলের তোড়া"],
  },
  "pink-flower-bouquets": {
    title: "Pink Flower Bouquet Delivery in Dhaka",
    heading: "Pink flower bouquets in Dhaka",
    description: (f) => `Pink flower bouquets from ${f.lowest}: pink lilies, roses and chrysanthemums, from pale blush to magenta. Same-day delivery in Dhaka, order by ${f.cutoff}.`,
    intro: (f) => `From pale blush to strong magenta: pink lilies, roses and chrysanthemums in ${f.count} bouquets, from ${f.lowest}.`,
    bangla: "গোলাপি ফুলের তোড়া, লিলি, গোলাপ আর চন্দ্রমল্লিকা দিয়ে সাজানো, ঢাকায় ডেলিভারি।",
    sections: () => [
      { title: "Who pink flowers are for", text: "Pink is the easiest colour to get right. Pale pink is gentle enough for a mother, a mother-in-law or a new baby, and magenta is cheerful enough for a friend's birthday." },
      { title: "Picking the shade", text: "Pink lilies are large and scented, and look best in a room with some space. Pink roses are softer and suit a smaller table. For the strongest colour, choose magenta chrysanthemums." },
    ],
    keywords: ["pink flower bouquet dhaka", "pink flower bouquet", "pink rose bouquet dhaka", "pink lily bouquet dhaka", "গোলাপি ফুল", "গোলাপি ফুলের তোড়া"],
  },
  "white-flower-bouquets": {
    title: "White Flower Bouquet Delivery in Dhaka",
    heading: "White flower bouquets in Dhaka",
    description: (f) => `White flower bouquets from ${f.lowest}: white lilies, roses and chrysanthemums, plain or with a little colour. Same-day delivery in Dhaka, order by ${f.cutoff}.`,
    intro: (f) => `White lilies, roses and chrysanthemums, some on their own and some with a second colour. ${f.count} bouquets from ${f.lowest}.`,
    bangla: "সাদা ফুলের তোড়া, লিলি, গোলাপ আর চন্দ্রমল্লিকা, ঢাকায় হোম ডেলিভারি।",
    sections: () => [
      { title: "When to send white flowers", text: "White is calm and formal. It suits a wedding or engagement, an apology, a thank-you to someone senior, and condolences, where bright colours can feel wrong." },
      { title: "Keeping white flowers white", text: "White petals show every mark. Lift the bouquet by its wrapping, not the blooms, keep it out of direct sun, and pull the orange pollen off lilies as they open so it doesn't fall on the petals." },
    ],
    keywords: ["white flower bouquet dhaka", "white flower bouquet", "white rose bouquet dhaka", "white lily bouquet dhaka", "sympathy flowers dhaka", "সাদা ফুল", "সাদা ফুলের তোড়া"],
  },
  "birthday-flowers": {
    title: "Birthday Flower Delivery in Dhaka",
    heading: "Birthday flower delivery in Dhaka",
    description: (f) => `Send birthday flowers in Dhaka from ${f.lowest}. Same-day delivery when you order by ${f.cutoff}${f.midnightTime ? ", or a midnight surprise" : ""}, with a free hand-written card.`,
    intro: (f) => `Birthday bouquets from ${f.lowest}, with your message hand-written on the card. Forgot until this morning? Order by ${f.cutoff} and they arrive today.`,
    bangla: "জন্মদিনের ফুল পাঠান ঢাকার যেকোনো ঠিকানায়, সাথে আপনার বার্তা লেখা কার্ড।",
    sections: (f) => [
      { title: "Choosing birthday flowers", text: "For a wife, husband or partner, go for roses or scented lilies. For a friend, sister or colleague, bright gerberas and mixed bouquets are cheerful without being romantic. For parents, soft pinks and whites are always safe." },
      { title: "Make it a surprise", text: `Give us the recipient's address and number at checkout and pick a delivery slot. You can send it without your name on it if you like.${midnightLine(f)}` },
    ],
    keywords: ["birthday flower delivery dhaka", "birthday flowers dhaka", "birthday bouquet", "birthday flower shop in dhaka", "birthday surprise dhaka", "jonmodiner ful", "জন্মদিনের ফুল", "জন্মদিনের ফুলের তোড়া"],
  },
  "anniversary-flowers": {
    title: "Anniversary Flower Delivery in Dhaka",
    heading: "Anniversary flower delivery in Dhaka",
    description: (f) => `Anniversary flowers from ${f.lowest}: roses, lilies and lisianthus, delivered in Dhaka the same day${f.midnightTime ? " or at midnight" : ""}. Free hand-written card.`,
    intro: (f) => `Roses, lilies and lisianthus for the day you both remember. From ${f.lowest}, sent to home, the office or the restaurant.`,
    bangla: "বিবাহবার্ষিকীর ফুল অনলাইনে অর্ডার করুন, ঢাকায় ডেলিভারি।",
    sections: (f) => [
      { title: "For your own anniversary", text: `Red roses are the traditional choice, and lilies add scent that fills the room.${midnightLine(f)}` },
      { title: "For your parents or friends", text: "Choose a mixed bouquet in soft pinks, whites or purples. Put both names on the card, and tell us in the order notes if the flowers are for a party so we can plan the slot around it." },
    ],
    keywords: ["anniversary flower delivery dhaka", "anniversary flowers", "marriage anniversary flowers dhaka", "anniversary bouquet", "বিবাহবার্ষিকীর ফুল", "বিবাহবার্ষিকী ফুলের তোড়া"],
  },
  "valentines-day-flowers": {
    title: "Valentine's Day Flowers in Dhaka",
    heading: "Valentine's Day & romantic flowers in Dhaka",
    description: (f) => `Valentine's Day flowers and romantic bouquets in Dhaka from ${f.lowest}. Book your 14 February delivery up to ${f.bookableDays} days ahead, or send love today.`,
    intro: (f) => `Roses, lilies and flower bags for 14 February, Pohela Falgun or any day you want to say it. From ${f.lowest}.`,
    bangla: "ভালোবাসা দিবস ও পহেলা ফাল্গুনের ফুল আগেই বুক করুন, ঢাকায় ডেলিভারি।",
    sections: (f) => [
      { title: "Order early for 14 February", text: `Pohela Falgun and Valentine's Day fall together in Bangladesh, so it is the busiest flower day of the year and slots fill up. You can book a delivery date up to ${f.bookableDays} days ahead.` },
      { title: "Any other day of the year", text: `Order by ${f.cutoff} and we deliver the same day. You can also send flowers without your name, and leave them to guess.` },
    ],
    keywords: ["valentine flowers dhaka", "valentines day flower delivery bangladesh", "love bouquet", "romantic flowers dhaka", "pohela falgun flowers", "propose flower", "ভালোবাসা দিবসের ফুল", "পহেলা ফাল্গুনের ফুল"],
  },
  "mothers-day-flowers": {
    title: "Mother's Day Flowers in Dhaka",
    heading: "Mother's Day flowers for Ammu",
    description: (f) => `Send Mother's Day flowers to Ammu in Dhaka from ${f.lowest}. Soft pink, white and purple bouquets with a hand-written card, delivered to her door.`,
    intro: (f) => `Soft pinks, whites and purples for Mother's Day, her birthday or a day she isn't expecting it. From ${f.lowest}.`,
    bangla: "আম্মুর জন্য ফুল পাঠান, মা দিবসে বা যেকোনো দিনে।",
    sections: (f) => [
      { title: "When is Mother's Day in Bangladesh?", text: `It is the second Sunday of May. You can book up to ${f.bookableDays} days ahead, and a Sunday morning is a working day for many families, so check who will be at home.` },
      { title: "Living away from home?", text: "Give us her address and number and we call her before arriving. We send you a photo of the bouquet on WhatsApp before it leaves, so you see what she sees." },
    ],
    keywords: ["mothers day flowers dhaka", "flowers for mother", "mothers day gift bangladesh", "flowers for ammu", "মা দিবসের ফুল", "মায়ের জন্য ফুল"],
  },
  "congratulations-flowers": {
    title: "Congratulations Flowers in Dhaka",
    heading: "Congratulations flowers in Dhaka",
    description: (f) => `Congratulations bouquets in Dhaka from ${f.lowest} for a new job, graduation, new baby or shop opening. Same-day delivery when you order by ${f.cutoff}.`,
    intro: (f) => `For a new job, exam results, a new baby or an opening day. Bright bouquets from ${f.lowest}, delivered to a home or office.`,
    bangla: "অভিনন্দন জানাতে ফুল পাঠান, ঢাকার বাসা বা অফিসে ডেলিভারি।",
    sections: () => [
      { title: "Sending flowers to an office", text: "Add the company name, floor and a contact number to the address. Our rider calls before arriving, which helps where the reception desk doesn't take deliveries." },
      { title: "Flowers for a new baby", text: "Choose pale colours and a light scent. Many maternity wards don't allow flowers, so it is usually better to send them home a day or two later." },
    ],
    keywords: ["congratulations flowers dhaka", "graduation flowers dhaka", "new baby flowers", "corporate flowers dhaka", "office flower delivery", "অভিনন্দনের ফুল", "শুভেচ্ছা ফুল"],
  },
  "get-well-soon-flowers": {
    title: "Get Well Soon Flowers in Dhaka",
    heading: "Get well soon flowers in Dhaka",
    description: (f) => `Get well soon flowers from ${f.lowest}, delivered the same day to homes and hospitals in Dhaka. Cheerful colours, free hand-written card.`,
    intro: (f) => `Something cheerful for someone who is resting at home or in hospital. From ${f.lowest}, delivered the same day if you order by ${f.cutoff}.`,
    bangla: "অসুস্থ প্রিয়জনের জন্য ফুল পাঠান, ঢাকায় একই দিনে ডেলিভারি।",
    sections: () => [
      { title: "Sending flowers to a hospital", text: "Ask the ward first: intensive care units don't allow flowers, and some hospitals only accept them at reception. Give us the patient's full name, ward or cabin number and a relative's phone number." },
      { title: "What to choose", text: "Gerberas are bright and have almost no scent, which is kinder in a small room. Flower bags stand up on their own, so nobody has to look for a vase." },
    ],
    keywords: ["get well soon flowers dhaka", "hospital flower delivery dhaka", "flowers for patient", "রোগীর জন্য ফুল"],
  },
  "midnight-flower-delivery": {
    title: "Midnight Flower Delivery in Dhaka",
    heading: "Midnight flower delivery in Dhaka",
    description: (f) => `Midnight flower delivery in Dhaka city, ${f.midnightTime}. Bouquets from ${f.lowest}${f.midnightExtra ? `, midnight slot + ${f.midnightExtra}` : ""}. Order by ${f.cutoff} for tonight.`,
    intro: (f) => `Flowers at the door as the date changes, between ${f.midnightTime}. Order by ${f.cutoff} for tonight, or book up to ${f.bookableDays} days ahead.`,
    bangla: "রাত ১২টায় ফুল ডেলিভারি, জন্মদিন বা বার্ষিকীর সারপ্রাইজের জন্য।",
    sections: (f) => [
      { title: "How midnight delivery works", text: `Choose a bouquet, pick the date and select the midnight slot at checkout.${f.midnightExtra ? ` The slot costs ${f.midnightExtra} on top of the normal delivery fee.` : ""} Midnight delivery is for addresses in Dhaka city.` },
      { title: "Picking the right date", text: "For a birthday on the 15th, book the midnight slot on the 14th: the flowers arrive just before or after the date changes. Tell the building guard to expect a rider, and make sure someone can answer the phone." },
    ],
    keywords: ["midnight flower delivery dhaka", "12 am flower delivery", "midnight surprise dhaka", "midnight birthday surprise", "late night flower shop dhaka", "রাত ১২টায় ফুল ডেলিভারি"],
  },
  "flower-bouquet-price": {
    title: "Flower Bouquet Price in Bangladesh",
    heading: "Flower bouquet prices in Dhaka, Bangladesh",
    description: (f) => `Flower bouquet price list for Dhaka: ${f.count} fresh bouquets from ${f.lowest} to ${f.highest}. Wrapping and card included. Pay by ${f.pay}.`,
    intro: (f) => `What each bouquet in our shop costs today, from ${f.lowest} to ${f.highest}. The price includes VAT, wrapping and a hand-written message card.`,
    bangla: "ফুলের তোড়া দাম কত? আজকের মূল্য তালিকা দেখে অনলাইনে অর্ডার করুন।",
    sections: (f) => [
      { title: "Small flower bouquet price in Bangladesh", text: `Our lowest price is ${f.lowest}. For a mini bouquet, or a few stems on a smaller budget, message us with what you want to spend and we will tell you what we can make.` },
      { title: "What is added at checkout", text: `Only delivery: ${f.fees}. You can pay by ${f.pay}.` },
      { title: "Why bouquet prices change", text: "Imported stems such as lilies cost more than flowers grown in Jashore and Savar, and prices at the wholesale markets jump around Pohela Falgun, Valentine's Day, 21 February and Pohela Boishakh. The list on this page is always our current price." },
    ],
    keywords: ["flower bouquet price in bangladesh", "flower price in dhaka", "bouquet price", "small flower bouquet price in bangladesh", "mini flower bouquet price in bangladesh", "cheap flower bouquet dhaka", "fuler tora price", "ফুলের তোড়া দাম", "ফুলের তোড়ার দাম", "ফুলের বুকেট দাম", "ফুলের দাম"],
  },
  // A buyer's guide. It must stay fair: the shop has no customer ratings to call itself the best with.
  "best-flower-shop-in-dhaka": {
    title: "Best Flower Shop in Dhaka: How to Choose",
    heading: "How to choose the best flower shop in Dhaka",
    description: (f) => `Looking for the best flower shop in Dhaka? Compare Shahbag market with online delivery, and see what to check first. Bouquets from ${f.lowest}.`,
    intro: () => "The best flower shop depends on what you need: loose flowers at a bargain, or a finished bouquet at someone's door today. Here is how the two compare, and what to ask any shop before you pay.",
    bangla: "ঢাকায় ভালো ফুলের দোকান খুঁজছেন? অর্ডার করার আগে দাম, ডেলিভারির সময় আর ফুলের ছবি দেখে নিন।",
    sections: (f) => [
      { title: "Is the full price clear?", text: `Ask for the total with wrapping and delivery before you pay. Ours is on every bouquet: ${priceSpan(f)} with wrapping and a hand-written card, then delivery (${f.fees}).` },
      { title: "Will you see the real bouquet?", text: "A photo on a website shows the design, not the flowers you will get. Ask for a picture of yours. We send one before it goes out for delivery." },
      { title: "When will it arrive?", text: `Look for a cut-off time and a delivery slot, not just "same day". With us, order by ${f.cutoff} for delivery in Dhaka today, or book up to ${f.bookableDays} days ahead.` },
      { title: "What if the flowers wilt early?", text: "Ask what the shop does about it. Send us a photo within 24 hours of delivery and we replace the arrangement or refund you, under our 7-day freshness promise." },
      { title: "Can you reach a real person?", text: "Call or message before you order and see who answers. We are a delivery-only shop, so there is no counter to visit, but our phone and WhatsApp numbers are at the bottom of every page." },
      { title: "How do you pay?", text: `Be careful with a shop you don't know that only takes full payment in advance. You can pay us by ${f.pay}; the delivery page shows which areas have which.` },
    ],
    keywords: ["best flower shop in dhaka", "best flower shop dhaka", "best online flower shop in dhaka", "best flower shop in bangladesh", "best flower delivery in dhaka", "flower shop dhaka", "flower shop in dhaka city", "which flower shop is best", "shahbag flower market", "ঢাকার সেরা ফুলের দোকান", "ভালো ফুলের দোকান"],
  },
};
