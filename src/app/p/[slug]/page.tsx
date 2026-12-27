import type { Metadata } from "next";
import { PublicCoachScreen } from "@/features/public-coach";
import { getPublicCoachProfile } from "@/shared/lib/api/public-coach";

type PublicCoachPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PublicCoachPageProps): Promise<Metadata> {
  const { slug } = await params;
  const coach = await getPublicCoachProfile(slug).catch(() => null);
  if (!coach) return { title: "Personal | IronForge" };

  const title = `${coach.displayName} | IronForge`;
  const description = coach.bio ?? undefined;
  return {
    title,
    description,
    openGraph: { title, description, type: "profile" },
  };
}

export default async function Page({ params }: PublicCoachPageProps) {
  const { slug } = await params;
  return <PublicCoachScreen slug={slug} />;
}
