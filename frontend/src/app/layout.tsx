import type { Metadata } from "next"
import { Bebas_Neue } from "next/font/google"
import type { ReactNode } from "react"
import "./globals.css"

const display = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-bebas" })

export const metadata: Metadata = {
  title: "Concert Finder",
  description: "Search the web for concerts and festivals by music style, place and dates",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={display.variable}>
      <body className="min-h-screen text-foreground antialiased">{children}</body>
    </html>
  )
}
