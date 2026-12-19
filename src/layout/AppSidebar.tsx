"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";
import { Logo } from "@/shared/ui/logo";
import { useSidebar } from "../context/SidebarContext";
import {
  BoxCubeIcon,
  DocsIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PieChartIcon,
  TaskIcon,
  UserCircleIcon,
} from "../icons/index";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path: string;
};

// Navegação do painel do personal (IronForge). Ver docs/platform-vision.md.
const navItems: NavItem[] = [
  { icon: <GridIcon />, name: "Dashboard", path: "/" },
  { icon: <UserCircleIcon />, name: "Alunos", path: "/students" },
  { icon: <PieChartIcon />, name: "Radar de retenção", path: "/retention" },
  { icon: <ListIcon />, name: "Treinos", path: "/plans" },
  { icon: <TaskIcon />, name: "Exercícios", path: "/exercises" },
  { icon: <DocsIcon />, name: "Dietas", path: "/diets" },
  { icon: <BoxCubeIcon />, name: "Vídeos", path: "/videos" },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobile, isMobileOpen, isHovered, setIsHovered } =
    useSidebar();
  const pathname = usePathname();

  const renderMenuItems = (navItems: NavItem[]) => (
    <ul className="flex flex-col gap-4">
      {navItems.map((nav) => (
        <li key={nav.name}>
          <Link
            href={nav.path}
            className={`menu-item group ${
              nav.path === pathname ? "menu-item-active" : "menu-item-inactive"
            }`}
          >
            <span
              className={`${
                nav.path === pathname
                  ? "menu-item-icon-active"
                  : "menu-item-icon-inactive"
              }`}
            >
              {nav.icon}
            </span>
            {(isExpanded || isHovered || isMobileOpen) && (
              <span className={`menu-item-text`}>{nav.name}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: hover expansion is a pointer enhancement; the header toggle is the keyboard path
    <aside
      inert={isMobile && !isMobileOpen}
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-stroke-dark text-gray-900 h-[calc(100dvh-4rem)] lg:h-dvh transition-all duration-300 ease-in-out z-50 border-r border-gray-200
        ${
          isExpanded || isMobileOpen
            ? "w-72.5"
            : isHovered
              ? "w-72.5"
              : "w-22.5"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex  ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link
          href="/"
          aria-label="IronForge — início"
          className="flex items-center gap-2.5"
        >
          <Logo size={36} />
          {isExpanded || isHovered || isMobileOpen ? (
            <span className="text-title-sm font-bold tracking-tight text-gray-900 dark:text-white">
              IronForge
            </span>
          ) : null}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-5 text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              {renderMenuItems(navItems)}
            </div>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
