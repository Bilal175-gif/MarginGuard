import type { Metadata } from "next";
import Landing from "@/components/Landing";

export const metadata: Metadata = {
  title: "MarginGuard — Follow one parcel. Catch the leak.",
  description: "Match COD orders to courier settlements, spot missing payouts and protect the profit on each sale. Built for Pakistani ecommerce teams.",
  openGraph: {
    title: "MarginGuard — You made the sale. Did you get paid?",
    description: "Follow one parcel from order to payout and see where profit slips away.",
    type: "website",
  },
};

export default function Home() {
  return <Landing />;
}
