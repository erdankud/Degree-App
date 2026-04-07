import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Degree Navigator',
  description: 'Find the right university curriculum for any field of study',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0a0a0a] text-white min-h-screen antialiased">
        {children}
      </body>
    </html>
  )
}
