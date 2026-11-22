import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { UpdatePrompt } from "./components/UpdatePrompt";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { MobileOnlyGate } from "./components/MobileOnlyGate";
import { AddToHomeScreen } from "./components/AddToHomeScreen";
import { PageLoader } from "./components/PageLoader";
import { isEmbedded } from "./utils/embed";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Asynchronously load routes with named export resolution for optimal performance
const HomePage = lazy(() => import("./pages/HomePage").then((module) => ({ default: module.HomePage })));
const WelcomePage = lazy(() => import("./pages/WelcomePage").then((module) => ({ default: module.WelcomePage })));
const LoginPage = lazy(() => import("./pages/LoginPage").then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import("./pages/RegisterPage").then((module) => ({ default: module.RegisterPage })));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage").then((module) => ({ default: module.ForgotPasswordPage })));
const OfflinePage = lazy(() => import("./pages/OfflinePage").then((module) => ({ default: module.OfflinePage })));
const GymDetailPage = lazy(() => import("./pages/GymDetailPage").then((module) => ({ default: module.GymDetailPage })));
const AllGymsPage = lazy(() => import("./pages/AllGymsPage").then((module) => ({ default: module.AllGymsPage })));
const ProfilePage = lazy(() => import("./pages/ProfilePage").then((module) => ({ default: module.ProfilePage })));
const Subscriptions = lazy(() => import("./pages/Subscriptions").then((module) => ({ default: module.default })));
const SubscriptionHistoryPage = lazy(() => import("./pages/SubscriptionHistoryPage").then((module) => ({ default: module.SubscriptionHistoryPage })));
const PaymentPage = lazy(() => import("./pages/PaymentPage").then((module) => ({ default: module.PaymentPage })));
const GymAccessTokenPage = lazy(() => import("./pages/GymAccessTokenPage").then((module) => ({ default: module.GymAccessTokenPage })));
const CompleteProfilePage = lazy(() => import("./pages/CompleteProfilePage").then((module) => ({ default: module.CompleteProfilePage })));
const OnboardingPage = lazy(() => import("./pages/OnboardingPage").then((module) => ({ default: module.OnboardingPage })));
const PlanDetailPage = lazy(() => import("./pages/PlanDetailPage").then((module) => ({ default: module.PlanDetailPage })));
const PaymentResultPage = lazy(() => import("./pages/PaymentResultPage").then((module) => ({ default: module.PaymentResultPage })));
const PaymentTestPage = lazy(() => import("./pages/PaymentTestPage").then((module) => ({ default: module.PaymentTestPage })));
const MyProgramsPage = lazy(() => import("./pages/MyProgramsPage").then((module) => ({ default: module.MyProgramsPage })));
const CoachesPage = lazy(() => import("./pages/CoachesPage").then((module) => ({ default: module.CoachesPage })));
const CoachProfilePage = lazy(() => import("./pages/CoachProfilePage").then((module) => ({ default: module.CoachProfilePage })));
const MyCoachPage = lazy(() => import("./pages/MyCoachPage").then((module) => ({ default: module.MyCoachPage })));
const CoachChatPage = lazy(() => import("./pages/CoachChatPage").then((module) => ({ default: module.CoachChatPage })));
const SupportPage = lazy(() => import("./pages/SupportPage").then((module) => ({ default: module.SupportPage })));
const InfoPage = lazy(() => import("./pages/InfoPage").then((module) => ({ default: module.InfoPage })));
const TokensPage = lazy(() => import("./pages/TokensPage").then((module) => ({ default: module.TokensPage })));
const GymMapPage = lazy(() => import("./pages/GymMapPage").then((module) => ({ default: module.GymMapPage })));

import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { RealtimeProvider } from "./context/RealtimeContext";
import { ProfileProvider } from "./context/ProfileContext";

function AppContent() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return <PageLoader label="در حال آماده‌سازی…" />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/profile" element={<CompleteProfilePage />} />
        <Route path="/complete-profile" element={<ProtectedRoute><CompleteProfilePage /></ProtectedRoute>} />
        <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
        <Route path="/about" element={<InfoPage page="about" />} />
        <Route path="/contact" element={<InfoPage page="contact" />} />
        <Route path="/terms" element={<InfoPage page="terms" />} />
        <Route path="/my-programs" element={<ProtectedRoute><MyProgramsPage /></ProtectedRoute>} />
        <Route path="/coaches" element={<ProtectedRoute><CoachesPage /></ProtectedRoute>} />
        <Route path="/coaches/:handle" element={<ProtectedRoute><CoachProfilePage /></ProtectedRoute>} />
        <Route path="/my-coach" element={<ProtectedRoute><MyCoachPage /></ProtectedRoute>} />
        <Route path="/my-coach/chat/:linkId" element={<ProtectedRoute><CoachChatPage /></ProtectedRoute>} />
        <Route path="/support" element={<ProtectedRoute><SupportPage /></ProtectedRoute>} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/home" element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        } />
        <Route path="/gym/:gymId" element={
          <ProtectedRoute>
            <GymDetailPage />
          </ProtectedRoute>
        } />
        <Route path="/gym/all" element={
          <ProtectedRoute>
            <AllGymsPage />
          </ProtectedRoute>
        } />
        <Route path="/gym-map" element={
          <ProtectedRoute>
            <GymMapPage />
          </ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        } />
        <Route path="/subscriptions" element={
          <ProtectedRoute>
            <Subscriptions />
          </ProtectedRoute>
        } />
        <Route path="/subscriptions/history" element={
          <ProtectedRoute>
            <SubscriptionHistoryPage />
          </ProtectedRoute>
        } />
        <Route path="/subscriptions/payment" element={
          <ProtectedRoute>
            <PaymentPage />
          </ProtectedRoute>
        } />
        <Route path="/subscriptions/payment/test" element={
          <ProtectedRoute>
            <PaymentTestPage />
          </ProtectedRoute>
        } />
        <Route path="/subscriptions/payment/result" element={
          <ProtectedRoute>
            <PaymentResultPage />
          </ProtectedRoute>
        } />
        <Route path="/subscriptions/:planId" element={
          <ProtectedRoute>
            <PlanDetailPage />
          </ProtectedRoute>
        } />
        <Route path="/gym-access/history" element={
          <ProtectedRoute>
            <TokensPage />
          </ProtectedRoute>
        } />
        <Route path="/gym-access/tokens" element={
          <ProtectedRoute>
            <GymAccessTokenPage />
          </ProtectedRoute>
        } />
        <Route path="/offline" element={<OfflinePage />} />
        {/* Clean redirect for any other path directly to /home */}
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
      <ProfileProvider>
      <BrowserRouter>
        <MobileOnlyGate>
          {/* Global chrome is skipped inside the map's gym-detail iframe (?embed=1) */}
          {!isEmbedded() ? (
            <>
              {/* 1. Global Offline Connectivity Tracker */}
              <OfflineIndicator />

              {/* 2. Global Hot Service Worker Dynamic Updater Toast */}
              <UpdatePrompt />

              {/* 3. Add to Home Screen banner + guide */}
              <AddToHomeScreen />
            </>
          ) : null}

          {/* 4. Suspense Lazy Route Code Splitting Wrapper with Auth State Loading Barrier */}
          <ErrorBoundary>
            <AppContent />
          </ErrorBoundary>
        </MobileOnlyGate>
      </BrowserRouter>
      </ProfileProvider>
      </RealtimeProvider>
    </AuthProvider>
  );
}
