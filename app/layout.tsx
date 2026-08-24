import type { Metadata } from 'next'
// @ts-ignore
import { Analytics } from '@vercel/analytics/next'
import { UserProvider } from '@/lib/user-context'
import { WorkspaceProvider } from '@/lib/workspace-context'
import { SavedJobsProvider } from '@/lib/saved-jobs-context'
import { SavedCompaniesProvider } from '@/lib/saved-companies-context'
import { SavedProfilesProvider } from '@/lib/saved-profiles-context'
import { AgentStateProvider } from '@/lib/agent-state-context'
import { Footer } from '@/components/footer'
import './globals.css'

export const metadata: Metadata = {
  title: 'TalxBird - Find Your Perfect Career Match',
  description: 'AI-powered talent platform connecting talented professionals with top employers',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className="font-sans antialiased min-h-screen flex flex-col">
        <UserProvider>
          <WorkspaceProvider>
            <SavedJobsProvider>
              <SavedCompaniesProvider>
                <SavedProfilesProvider>
                  <AgentStateProvider>
                    {children}
                  </AgentStateProvider>
                </SavedProfilesProvider>
              </SavedCompaniesProvider>
            </SavedJobsProvider>
          </WorkspaceProvider>
        </UserProvider>
        <Footer />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
