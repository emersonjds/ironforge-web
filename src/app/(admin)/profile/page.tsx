import type { Metadata } from "next";
import { CoachProfileScreen } from "@/features/coach-profile";

export const metadata: Metadata = { title: "Perfil | IronForge" };

export default function ProfilePage() {
  return <CoachProfileScreen />;
}
