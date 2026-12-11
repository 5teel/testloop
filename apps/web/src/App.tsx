import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './lib/auth';
import { Shell } from './components/shell';
import { Landing } from './pages/landing';
import { SignIn } from './pages/sign-in';
import { Verify } from './pages/verify';
import { Overview } from './pages/overview';
import { Requests } from './pages/requests';
import { RequestDetail } from './pages/request-detail';
import { Browse } from './pages/browse';
import { Pickup } from './pages/pickup';
import { Sessions } from './pages/sessions';
import { FeedbackInbox } from './pages/feedback-inbox';
import { Minutes } from './pages/minutes';
import { Settings } from './pages/settings';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/verify" element={<Verify />} />
      <Route element={<RequireAuth />}>
        <Route element={<Shell />}>
          <Route path="/app" element={<Overview />} />
          <Route path="/app/requests" element={<Requests />} />
          <Route path="/app/requests/:testId" element={<RequestDetail />} />
          <Route path="/app/browse" element={<Browse />} />
          <Route path="/app/browse/:testId" element={<Pickup />} />
          <Route path="/app/sessions" element={<Sessions />} />
          <Route path="/app/feedback" element={<FeedbackInbox />} />
          <Route path="/app/minutes" element={<Minutes />} />
          <Route path="/app/settings" element={<Settings />} />
        </Route>
      </Route>
      <Route
        path="*"
        element={
          <div className="mx-auto max-w-lg px-5 py-24">
            <h1 className="font-display text-5xl">That page is not on the loop.</h1>
            <Link to="/" className="mt-4 inline-block text-sm underline">
              Back home
            </Link>
          </div>
        }
      />
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
