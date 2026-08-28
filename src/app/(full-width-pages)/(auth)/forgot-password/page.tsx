import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Recuperar senha | IronForge",
  description: "Peça um link para redefinir a senha do seu painel IronForge.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
