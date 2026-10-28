import type { Metadata } from "next";
import { Outfit, Ovo } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--next-font-outfit"
});

const ovo = Ovo({
  subsets: ["latin"], weight: ["400"], variable: "--next-font-ovo"
});

export const metadata: Metadata = {
  title: "James Le Tien Portfolio",
  description: "",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className='scroll-smooth'
    >
      <body className={`${outfit.variable} ${ovo.variable} antialiased leading-8
      overflow-x-hidden`}>{children}</body>
    </html>
  );
}
