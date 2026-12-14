import type React from "react";
import { useSidebar } from "@/context/SidebarContext";

const Backdrop: React.FC = () => {
  const { isMobileOpen, closeMobileSidebar } = useSidebar();

  if (!isMobileOpen) return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-40 bg-gray-900/50 lg:hidden"
      onClick={closeMobileSidebar}
    />
  );
};

export default Backdrop;
