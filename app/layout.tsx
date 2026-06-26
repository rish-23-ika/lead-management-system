import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Lead Management System",
  description: "Capture leads, send tracked emails, and monitor engagement",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <Link href="/" className="text-lg font-semibold text-gray-900">
              LeadFlow
            </Link>
            <nav className="flex gap-4 text-sm font-medium">
              <Link
                href="/"
                className="text-gray-600 transition hover:text-blue-600"
              >
                Submit Lead
              </Link>
              <Link
                href="/dashboard"
                className="text-gray-600 transition hover:text-blue-600"
              >
                Dashboard
              </Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
