import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import VerifyBanner from "./components/VerifyBanner";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicOnlyRoute from "./components/PublicOnlyRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import DashboardPage from "./pages/DashboardPage";
import ExpensesPage from "./pages/ExpensesPage";
import CryptoPage from "./pages/CryptoPage";
import BudgetsPage from "./pages/BudgetsPage";
import InsightsPage from "./pages/InsightsPage";
import GoalsPage from "./pages/GoalsPage";
import BillsPage from "./pages/BillsPage";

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

// Every signed-in page needs the same three wrappers, so they are applied once
// here instead of being repeated around each Route.
function PrivatePage({ children }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function PublicPage({ children }) {
  return <PublicOnlyRoute>{children}</PublicOnlyRoute>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicPage><LoginPage /></PublicPage>} />
      <Route path="/register" element={<PublicPage><RegisterPage /></PublicPage>} />
      <Route path="/forgot-password" element={<PublicPage><ForgotPasswordPage /></PublicPage>} />
      <Route path="/reset-password" element={<PublicPage><ResetPasswordPage /></PublicPage>} />
      {/* Verification is reachable while signed in too: the link in an email is
          clicked from a browser that may already hold a session. */}
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      <Route path="/" element={<PrivatePage><DashboardPage /></PrivatePage>} />
      <Route path="/expenses" element={<PrivatePage><ExpensesPage /></PrivatePage>} />
      <Route path="/budgets" element={<PrivatePage><BudgetsPage /></PrivatePage>} />
      <Route path="/insights" element={<PrivatePage><InsightsPage /></PrivatePage>} />
      <Route path="/goals" element={<PrivatePage><GoalsPage /></PrivatePage>} />
      <Route path="/bills" element={<PrivatePage><BillsPage /></PrivatePage>} />
      <Route path="/crypto" element={<PrivatePage><CryptoPage /></PrivatePage>} />
    </Routes>
  );
}