import type { Metadata } from "next";
import SignInForm from "@/components/auth/SignInForm";

export const metadata: Metadata = {
  title: "Entrar | IronForge",
  description: "Acesse o painel do personal IronForge.",
};

export default function SignIn() {
  return <SignInForm />;
}
