import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar/Navbar'
import BottomNav from './components/BottomNav/BottomNav'
import Footer from './components/Footer/Footer'
import ScrollToTop from './components/ScrollToTop/ScrollToTop'
import { SkeletonPage } from './components/Skeleton/Skeleton'
import HomePage from './pages/HomePage'

// The home page is in the main bundle. Every other page is its own small file,
// downloaded only when someone opens it, so the first visit loads less code.
const BeachDetailPage = lazy(() => import('./pages/BeachDetailPage'))
const UtilityCalculatorPage = lazy(() => import('./pages/UtilityCalculatorPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const BeachFinderPage = lazy(() => import('./pages/BeachFinderPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const SafetyPage = lazy(() => import('./pages/SafetyPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const CompareBeachesPage = lazy(() => import('./pages/CompareBeachesPage'))
const BeachMapPage = lazy(() => import('./pages/BeachMapPage'))

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="app-wrapper">
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" className="main-content">
          <Suspense fallback={<SkeletonPage />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/beach-finder" element={<BeachFinderPage />} />
              {/* /beaches consolidated into /beach-finder – redirect so old links keep working */}
              <Route path="/beaches" element={<Navigate to="/beach-finder" replace />} />
              <Route path="/beaches/:id" element={<BeachDetailPage />} />
              <Route path="/compare" element={<CompareBeachesPage />} />
              <Route path="/map" element={<BeachMapPage />} />
              <Route path="/calculator" element={<UtilityCalculatorPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/safety" element={<SafetyPage />} />
              <Route path="/contact" element={<ContactPage />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
        <BottomNav />
      </div>
    </BrowserRouter>
  )
}
