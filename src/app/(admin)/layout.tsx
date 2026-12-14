"use client";

import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect } from "react";
import Button from "@/components/ui/button/Button";
import { useAuth } from "@/context/AuthContext";
import { useSidebar } from "@/context/SidebarContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import { UploadTray } from "@/widgets/upload-tray";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const { session, isLoading, restoreFailed, retryRestore } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !session && !restoreFailed) router.replace("/signin");
  }, [isLoading, session, restoreFailed, router]);

  // Dynamic class for main content margin based on sidebar state
  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
      ? "lg:ml-[290px]"
      : "lg:ml-[90px]";

  if (!isLoading && !session && restoreFailed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p
          role="alert"
          className="text-theme-sm text-error-600 dark:text-error-400"
        >
          Não foi possível retomar sua sessão. Verifique a conexão e tente de
          novo.
        </p>
        <Button size="sm" onClick={retryRestore}>
          Tentar de novo
        </Button>
      </div>
    );
  }

  if (isLoading || !session) return null;

  return (
    <div className="min-h-screen xl:flex">
      {/* Sidebar and Backdrop */}
      <AppSidebar />
      <Backdrop />
      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all  duration-300 ease-in-out ${mainContentMargin}`}
      >
        {/* Header */}
        <AppHeader />
        {/* Page Content */}
        <div className="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6">
          {children}
        </div>
      </div>
      <UploadTray />
    </div>
  );
}
