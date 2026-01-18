import Navbar from '@/components/shared/Navbar'
import '../styles/globals.css'
import Footer from '@/components/shared/Footer'
import LoginModalController from '@/components/LoginModalController'
import EditPromptModal from '@/components/EditPromptModal'
import DeletePromptListener from '@/components/DeletePromptListener'
import EditPromptController from '@/components/EditPromptController'

// Global SEO Metadata
export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'),
  title: {
    default: 'Cuehut – AI Prompt Database',
    template: '%s | Cuehut',
  },
  description: 'Discover, share, and explore AI prompts for ChatGPT, Midjourney, and more. Browse curated prompts across categories like Business, Creative, Tech, and Productivity.',
  keywords: ['AI prompts', 'ChatGPT prompts', 'Midjourney prompts', 'prompt database', 'AI tools', 'prompt library'],
  authors: [{ name: 'Cuehut' }],
  creator: 'Cuehut',
  publisher: 'Cuehut',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'Cuehut',
    title: 'Cuehut – AI Prompt Database',
    description: 'Discover, share, and explore AI prompts for ChatGPT, Midjourney, and more.',
    url: process.env.NEXT_PUBLIC_URL || 'http://localhost:3000',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Cuehut – AI Prompt Database',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cuehut – AI Prompt Database',
    description: 'Discover, share, and explore AI prompts for ChatGPT, Midjourney, and more.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '512x512', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
};

// Organization JSON-LD for Google Search Results Logo
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Cuehut",
  "url": process.env.NEXT_PUBLIC_URL || "https://cuehut.com",
  "logo": `${process.env.NEXT_PUBLIC_URL || "https://cuehut.com"}/favicon.png`,
  "sameAs": []
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body>
        <main>
          <Navbar />
          {children}
          <LoginModalController />
          <EditPromptModal />
          <EditPromptController />
          <DeletePromptListener />
          <Footer />
        </main>
      </body>
    </html>
  )
}



