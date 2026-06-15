import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "おさんぽPodcast",
  description: "声の記録を、聴かせたいPodcastに",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="text-white antialiased">
        <div className="mx-auto max-w-[430px] min-h-screen min-h-dvh px-4 pb-safe">
          {children}
        </div>
      </body>
    </html>
  );
}
