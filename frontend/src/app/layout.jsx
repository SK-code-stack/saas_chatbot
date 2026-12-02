import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import Providers from '../components/Providers'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
})

export const metadata = {
  title: 'ChattiAI — Enterprise RAG Chatbot Platform',
  description:
    'Turn your company documents into trusted AI chatbots with verified page citations, a no-code Widget Studio, and scoped REST API keys.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#111827] dark:text-[#F3F4F6]`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
