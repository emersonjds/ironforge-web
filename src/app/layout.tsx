import { Inter } from 'next/font/google';
import { headers } from 'next/headers';
import './globals.css';
import "flatpickr/dist/flatpickr.css";
import { SidebarProvider } from '@/context/SidebarContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { QueryProvider } from '@/shared/lib/query/query-provider';
import { MswGate } from '@/shared/lib/msw/msw-gate';
import { ToastViewport } from '@/shared/ui/toast';

// IronForge brand font (ver docs/design-system.md): Inter exclusivamente,
// para alinhar com o app mobile (Forest Minimalist).
const inter = Inter({
  subsets: ["latin"],
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Lendo o nonce do CSP (definido no middleware) força renderização dinâmica
  // — necessário para o Next aplicar o nonce nos próprios scripts inline.
  await headers();

  return (
    <html lang="en">
      <body className={`${inter.className} dark:bg-gray-900`}>
        <QueryProvider>
          <MswGate>
            <AuthProvider>
              <ThemeProvider>
                <ToastViewport />
                <SidebarProvider>{children}</SidebarProvider>
              </ThemeProvider>
            </AuthProvider>
          </MswGate>
        </QueryProvider>
      </body>
    </html>
  );
}
