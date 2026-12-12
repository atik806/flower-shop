import type { Metadata } from "next";
import CareView from "./care-view";

export const metadata: Metadata = {
  title: "Flower & plant care",
  description: "Simple tips to make your bouquet last longer in Dhaka's heat, plus care guides for orchids, peace lilies and ZZ plants.",
};

export default function CarePage() {
  return <CareView />;
}
