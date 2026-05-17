import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Rushing Roadside | Roadside Assistance Management',
  description: 'Professional roadside assistance dispatch and driver management platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
