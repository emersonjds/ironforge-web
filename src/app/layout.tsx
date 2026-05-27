import { Inter } from 'next/font/google';
import './globals.css';
import "flatpickr/dist/flatpickr.css";
import { SidebarProvider } from '@/context/SidebarContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { QueryProvider } from '@/shared/lib/query/query-provider';
import { MswGate } from '@/shared/lib/msw/msw-gate';

// IronForge brand font (ver docs/design-system.md): Inter exclusivamente,
// para alinhar com o app mobile (Forest Minimalist).
const inter = Inter({
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} dark:bg-gray-900`}>
        <QueryProvider>
          <MswGate>
            <ThemeProvider>
              <SidebarProvider>{children}</SidebarProvider>
            </ThemeProvider>
          </MswGate>
        </QueryProvider>
      </body>
    </html>
  );
}
