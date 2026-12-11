import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion";
import PageIntro from "@/components/page-intro";

export const metadata: Metadata = {
  title: "Flower & plant care",
  description: "Simple tips to make your bouquet last longer in Dhaka's heat, plus care guides for orchids, peace lilies and ZZ plants.",
};

const flowerTips = [
  { title: "Trim the stems", text: "Cut 2 cm off each stem at an angle with a clean knife or scissors before putting them in water." },
  { title: "Fresh, cool water", text: "Use the flower food sachet and change the water every two days. Rinse the vase each time." },
  { title: "Remove low leaves", text: "Strip any leaves that would sit under the water line. They rot and shorten vase life." },
  { title: "Keep them cool", text: "Away from direct sun, the AC's blast and the fruit bowl (ripening fruit makes flowers wilt faster)." },
  { title: "Lilies & tulips", text: "Pull off lily pollen as buds open to avoid stains. Tulips keep growing in the vase, so trim them often." },
  { title: "Roses drooping?", text: "Re-cut the stem and stand the rose in deep, cool water for two hours. It usually revives." },
];

const plants = [
  { name: "Orchids", image: "/products/white-orchid-plant.jpg", text: "Bright, indirect light. Water with 3 ice cubes or a light splash once a week. Never let the roots sit in water." },
  { name: "Peace lily", image: "/products/peace-lily.jpg", text: "Low to medium light. Water when the leaves start to droop slightly. Mist the leaves in dry weather." },
  { name: "ZZ plant", image: "/products/zz-plant.jpg", text: "Happy almost anywhere, even in low light. Water only when the soil is completely dry, every 2–3 weeks." },
];

export default function CarePage() {
  return (
    <>
      <PageIntro eyebrow="Care guide" title="Make them last">
        A few small habits keep most Phool Ghor bouquets fresh for 5–8 days, even in a Dhaka summer.
      </PageIntro>
      <div className="mx-auto max-w-[1100px] space-y-20 px-5 py-16">
        <section>
          <h2 className="display-font text-3xl font-bold text-ink">Cut flowers</h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {flowerTips.map((tip, index) => (
              <Reveal as="li" key={tip.title} delay={(index % 3) * 90} className="rounded-lg border border-line bg-surface p-6">
                <span className="display-font text-3xl text-rose-ink">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-bold text-ink">{tip.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{tip.text}</p>
              </Reveal>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="display-font text-3xl font-bold text-ink">Plants</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {plants.map((plant, index) => (
              <Reveal key={plant.name} delay={index * 100} className="overflow-hidden rounded-lg bg-cream">
                <div className="relative aspect-[4/3]">
                  <Image src={plant.image} alt={plant.name} fill sizes="(min-width: 768px) 340px, 100vw" className="object-cover" />
                </div>
                <div className="p-6">
                  <h3 className="display-font text-xl font-bold text-ink">{plant.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{plant.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
