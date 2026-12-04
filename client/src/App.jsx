import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import VerifyBanner from "./components/VerifyBanner";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import DashboardPage from "./pages/DashboardPage";
import ExpensesPage from "./pages/ExpensesPage";
import CryptoPage from "./pages/CryptoPage";

// The shell: a top rail and one measured column. `key` on the wrapper restarts
// the settle animation on each route change, which is the only page transition.
function AppLayout({ children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen">
      <Navbar />
      <VerifyBanner />
      <main className="mx-auto max-w-[1180px] px-5 py-10 md:px-8 md:py-14">
        <div key={location.pathname} className="animate-settle">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/expenses"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ExpensesPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/crypto"
        element={
          <ProtectedRoute>
            <AppLayout>
              <CryptoPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}