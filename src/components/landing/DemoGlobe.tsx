"use client";

import { ConnectionGlobe } from "@/components/globe/ConnectionGlobe";

const DEMO_CHAIN = [
  { name: "You", country: "MR", city: "Nouakchott", avatar_url: null },
  { name: "Amina", country: "FR", city: "Paris", avatar_url: null },
  { name: "Youssef", country: "MA", city: "Casablanca", avatar_url: null },
  { name: "Salma", country: "MA", city: "Rabat", avatar_url: null },
  { name: "Kenji", country: "JP", city: "Tokyo", avatar_url: null },
  { name: "Jisoo", country: "KR", city: "Seoul", avatar_url: null },
];

export function DemoGlobe() {
  return <ConnectionGlobe degrees={5} chain={DEMO_CHAIN} />;
}
