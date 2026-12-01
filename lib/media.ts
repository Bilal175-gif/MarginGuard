import type { Role } from "./types";

export interface PersonaMedia {
  role: Role | "AI";
  name: string;
  title: string;
  avatar: string;
  badge: string;
  summary: string;
}

export const PERSONAS: Record<Role | "AI", PersonaMedia> = {
  Owner: {
    role: "Owner",
    name: "Ayesha Khan",
    title: "Business Owner",
    avatar: "/images/avatar-owner.jpg",
    badge: "Full control · Policy & Reports",
    summary: "Monitors contribution profit, sets margin guardrails, resolves payout gaps, and audits clerk actions.",
  },
  Clerk: {
    role: "Clerk",
    name: "Hamza Ali",
    title: "Billing Clerk",
    avatar: "/images/avatar-clerk.jpg",
    badge: "Operations · Orders & Settlements",
    summary: "Logs orders, imports CSVs, records courier payout batches, and runs daily COD reconciliation.",
  },
  AI: {
    role: "AI",
    name: "Mina AI",
    title: "MarginGuard Copilot",
    avatar: "/images/avatar-ai.jpg",
    badge: "24/7 Interactive Guide",
    summary: "Walks you through every screen, checks live margins, and flags courier discrepancies instantly.",
  },
};

export const DEMO_VISUALS = {
  hero: "/images/hero-commerce.jpg",
  orders: "/images/demo-orders.jpg",
  marginGuard: "/images/demo-marginguard.jpg",
  reconcile: "/images/demo-reconcile.jpg",
  taxAudit: "/images/demo-tax-audit.svg",
} as const;

const PRODUCT_IMAGE_RULES: Array<[RegExp, string]> = [
  [/kurta|linen|shirt|co-ord|apparel|dress/i, "/images/prod-apparel.svg"],
  [/weekender|tote|bag|duffel|backpack/i, "/images/prod-bags.jpg"],
  [/cup|stoneware|throw|blanket|mug|home/i, "/images/prod-home.svg"],
  [/cardholder|leather|organiser|organizer|wallet|quote/i, "/images/prod-accessories.jpg"],
];

/** Returns a product thumbnail path matching the item description. */
export function getProductImage(productName: string): string {
  for (const [pattern, src] of PRODUCT_IMAGE_RULES) {
    if (pattern.test(productName)) return src;
  }
  return "/images/prod-bags.jpg";
}

/** Returns persona avatar metadata for a demo session role. */
export function getPersonaMedia(role?: Role | null): PersonaMedia {
  if (role === "Clerk") return PERSONAS.Clerk;
  return PERSONAS.Owner;
}
