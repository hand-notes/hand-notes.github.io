import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { AuthProvider } from '@/contexts/AuthProvider'
import { AdminPage } from '@/pages/AdminPage'
import { AuthCallbackPage } from '@/pages/AuthCallbackPage'
import { BcsPage } from '@/pages/BcsPage'
import { BcsTopicPage } from '@/pages/BcsTopicPage'
import { HomePage } from '@/pages/HomePage'
import { LibraryPage } from '@/pages/LibraryPage'
import { LoginPage } from '@/pages/LoginPage'
import { MyContributionsPage } from '@/pages/MyContributionsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { TermsPage } from '@/pages/TermsPage'
import { UploadPage } from '@/pages/UploadPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<LibraryPage />} />
            <Route path="/bcs" element={<BcsPage />} />
            <Route path="/bcs/:subjectSlug/:topicSlug/:subtopicSlug" element={<BcsTopicPage />} />
            <Route path="/notes/:noteKey" element={<LibraryPage />} />
            <Route path="/notes/:id/:slug" element={<LibraryPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/me" element={<MyContributionsPage />} />
            <Route path="/u/:profileKey" element={<ProfilePage />} />
            <Route path="/u/:id/:slug" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
