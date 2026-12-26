import { Route, Routes } from "react-router";
import Landing from "./pages/Landing";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import GuestRoute from "./components/auth/GuestRoute";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import Navbar from "./components/Navbar";
import NotFoundState from "./components/ui/NotFoundState";
import StudentProfile from "./pages/student/StudentProfile";
import StudentDashboard from "./pages/student/StudentDashboard";
import FindTutors from "./pages/student/FindTutors";
import TutorDetail from "./pages/student/TutorDetail";
import TutorDashboard from "./pages/tutor/TutorDashboard";
import TutorProfile from "./pages/tutor/TutorProfile";
import TutorAvailability from "./pages/tutor/TutorAvailability";
import AdminApplications from "./pages/admin/AdminApplications";
import AdminApplicationDetail from "./pages/admin/AdminApplicationDetail";
import AdminAccounts from "./pages/admin/AdminAccounts";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminDisputes from "./pages/admin/AdminDisputes";
import AdminRefunds from "./pages/admin/AdminRefunds";
import AdminReports from "./pages/admin/AdminReports";
import TutorInsights from "./pages/tutor/TutorInsights";




/**
 * Global fallback page rendered for any unmatched route.
 * Uses the shared interactive NotFoundState component inside the standard page chrome.
 */
function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900">
      <Navbar />
      <main className="grid flex-1 place-items-center px-6 py-14">
        <NotFoundState
          badge="Error 404 · Page Not Found"
          title="We couldn't find that page"
          description="The address may have been mistyped or moved. Search for a subject below or return to your workspace."
        />
      </main>
    </div>
  );
}

// Role-based route guard helpers
const student = (page) => (
  <ProtectedRoute roles={["student"]}>{page}</ProtectedRoute>
);
const tutor = (page) => (
  <ProtectedRoute roles={["tutor"]}>{page}</ProtectedRoute>
);
const admin = (page) => (
  <ProtectedRoute roles={["admin"]}>{page}</ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      {/* Public landing page */}
      <Route path="/" element={<Landing />} />

      {/* Guest-only authentication routes */}
      <Route
        path="/login"
        element={
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        }
      />

      {/* Student routes */}
      <Route path="/student" element={student(<StudentDashboard />)} />
      <Route path="/student/tutors" element={student(<FindTutors />)} />
      <Route path="/student/tutors/:id" element={student(<TutorDetail />)} />
      <Route path="/student/profile" element={student(<StudentProfile />)} />

      {/* Tutor routes */}
      <Route path="/tutor" element={tutor(<TutorDashboard />)} />
      <Route path="/tutor/profile" element={tutor(<TutorProfile />)} />
      <Route path="/tutor/availability" element={tutor(<TutorAvailability />)} />
      <Route path="/tutor/insights" element={tutor(<TutorInsights />)} />

      {/* Admin routes */}
      <Route path="/admin" element={admin(<AdminApplications />)} />
      <Route
        path="/admin/applications/:id"
        element={admin(<AdminApplicationDetail />)}
      />
      <Route path="/admin/accounts" element={admin(<AdminAccounts />)} />
      <Route path="/admin/settings" element={admin(<AdminSettings />)} />
      <Route path="/admin/disputes" element={admin(<AdminDisputes />)} />
      <Route path="/admin/refunds" element={admin(<AdminRefunds />)} />
      <Route path="/admin/reports" element={admin(<AdminReports />)} />

      {/* Catch-all 404 route */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}