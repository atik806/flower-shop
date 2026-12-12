import type { Metadata } from "next";
import TrackView from "./track-view";

export const metadata: Metadata = { title: "Track your order", description: "Track your Phool Ghor flower delivery with your order number and phone number." };

export default function TrackPage() {
  return <TrackView />;
}
