import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { BottomNav, SaveErrorBar } from "@/components/ui";

export const metadata: Metadata = {
  title: "초록이웃 — 우리 동네 나눔·교환",
  description: "동네 이웃과 무료 나눔·교환·구해요 글을 주고받는 지역 나눔 플랫폼",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#236B58" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <StoreProvider>
          <div className="app">
            <main className="main"><SaveErrorBar />{children}</main>
            <BottomNav />
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}
