import type { Metadata } from "next";
import { Suspense } from "react";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Redefinir senha | IronForge",
  description: "Escolha uma nova senha para o seu painel IronForge.",
};

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col flex-1 w-full lg:w-1/2">
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
