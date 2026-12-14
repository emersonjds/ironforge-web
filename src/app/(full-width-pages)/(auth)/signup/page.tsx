import type { Metadata } from "next";
import SignUpForm from "@/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Criar conta | IronForge",
  description: "Crie sua conta de personal na IronForge.",
  // other metadata
};

export default function SignUp() {
  return <SignUpForm />;
}
