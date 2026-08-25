import type { Metadata } from "next";
import { PublicCoachScreen } from "@/features/public-coach";

// Metadata estática — sem SSR por slug ainda (sem backend real; MSW é client-side).
// Quando houver backend, promover a generateMetadata(slug) com OG image dinâmica.
export const metadata: Metadata = { title: "Personal | IronForge" };

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PublicCoachScreen slug={slug} />;
}
