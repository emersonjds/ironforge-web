import SignUpForm from "@/components/auth/SignUpForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Criar conta | IronForge",
  description: "Crie sua conta de personal na IronForge.",
  // other metadata
};

export default function SignUp() {
  return <SignUpForm />;
}
