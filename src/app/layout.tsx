import type { Metadata } from "next";
import { ThemeProvider } from "@/lib/theme";
import { SaveStateProvider } from "@/lib/storage";
import { SettingsInitializer } from "@/components/reader/SettingsInitializer";
import "./globals.css";

export const metadata: Metadata = {
  title: "کتاب‌خوان فارسی",
  description: "یک کتاب‌خوان محلی برای کتاب‌های فارسی",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className="h-full" data-theme="light" suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-env text-primary font-sans antialiased overflow-x-hidden">
        <ThemeProvider>
          <SaveStateProvider>
            <SettingsInitializer />
            {children}
          </SaveStateProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}