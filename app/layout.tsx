import type { Metadata } from "next";
import "./globals.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import { InteractiveFeedback } from "@/components/InteractiveFeedback";

export const metadata: Metadata = {
  title: "MarginGuard",
  description: "COD reconciliation and margin leak guard for Pakistani e-commerce sellers.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <InteractiveFeedback />
      </body>
    </html>
  );
}
