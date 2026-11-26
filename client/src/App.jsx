import { Link, Route, Routes } from "react-router";
import Landing from "./pages/Landing";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import GuestRoute from "./components/auth/GuestRoute";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import StudentProfile from "./pages/student/StudentProfile";
import StudentDashboard from "./pages/student/StudentDashboard";
import FindTutors from "./pages/student/FindTutors";
import TutorDetail from "./pages/student/TutorDetail";
import TutorDashboard from "./pages/tutor/TutorDashboard";
import TutorProfile from "./pages/tutor/TutorProfile";
import TutorAvailability from "./pages/tutor/TutorAvailability";
import AdminApplications from "./pages/admin/AdminApplications";
import AdminApplicationDetail from "./pages/admin/AdminApplicationDetail";

function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-6 font-sans">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>

        <p className="mt-3 text-slate-600">
          This page does not exist or has not been implemented yet.
        </p>

        <Link
          to="/login"
          className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          Go to login
        </Link>
      </div>
    </main>
  );
}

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
      <Route path="/" element={<Landing />} />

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

      {/* Student */}
      <Route path="/student" element={student(<StudentDashboard />)} />
      <Route
        path="/student/profile"
        element={student(<StudentProfile />)}
      />
      <Route path="/student/tutors" element={student(<FindTutors />)} />
      <Route path="/student/tutors/:id" element={student(<TutorDetail />)} />

      {/* Tutor */}
      <Route path="/tutor" element={tutor(<TutorDashboard />)} />
      <Route path="/tutor/profile" element={tutor(<TutorProfile />)} />
      <Route path="/tutor/availability" element={tutor(<TutorAvailability />)} />

      {/* Admin */}
      <Route path="/admin" element={admin(<AdminApplications />)} />
      <Route
        path="/admin/applications/:id"
        element={admin(<AdminApplicationDetail />)}
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
