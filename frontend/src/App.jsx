import { Routes, Route, Navigate } from "react-router-dom";
import "./styles/site.css";
import "./styles/explore.css";
import "./styles/owner.css";
import Home from "./pages/Home";
import PartnerNetwork from "./pages/PartnerNetwork";
import ComingSoon from "./pages/ComingSoon";
import Explore from "./pages/Explore";
import WorkspaceDetail from "./pages/WorkspaceDetail";
import Plans from "./pages/Plans";
import Notifications from "./pages/Notifications";
import AccountType from "./pages/AccountType";
import OwnerProfile from "./pages/OwnerProfile";
import OwnerPlan from "./pages/OwnerPlan";
import OwnerHub from "./pages/OwnerHub";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import CheckEmail from "./pages/CheckEmail";
import ActivateAccount from "./pages/ActivateAccount";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOtp from "./pages/VerifyOtp";
import ResetPassword from "./pages/ResetPassword";
import ResetSuccess from "./pages/ResetSuccess";
import Dashboard from "./pages/Dashboard";
import OwnerWorkspaces from "./pages/OwnerWorkspaces";
import OwnerWorkspaceForm from "./pages/OwnerWorkspaceForm";
import ProtectedRoute from "./components/ProtectedRoute";
import FloatingAssistant from "./components/FloatingAssistant";

const owner = (el) => <ProtectedRoute roles={["owner"]}>{el}</ProtectedRoute>;

export default function App() {
  return (
    <>
    <Routes>
      {/* public */}
      <Route path="/" element={<Home />} />
      <Route path="/partners" element={<PartnerNetwork />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/workspaces/:id" element={<WorkspaceDetail />} />
      <Route path="/plans" element={<Plans />} />
      <Route path="/bookings" element={<ComingSoon />} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

      {/* auth */}
      <Route path="/get-started" element={<AccountType />} />
      <Route path="/login" element={<SignIn />} />
      <Route path="/register" element={<SignUp />} />
      <Route path="/check-email" element={<CheckEmail />} />
      <Route path="/activate-account" element={<ActivateAccount />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/reset-success" element={<ResetSuccess />} />

      {/* owner onboarding: step 1 = register, step 2 = profile, step 3 = plan */}
      <Route path="/owner/setup/profile" element={owner(<OwnerProfile />)} />
      <Route path="/owner/setup/plan" element={owner(<OwnerPlan />)} />
      <Route path="/owner/hub" element={owner(<OwnerHub />)} />
      <Route path="/owner/workspaces" element={owner(<OwnerWorkspaces />)} />
      <Route path="/owner/workspaces/new" element={owner(<OwnerWorkspaceForm />)} />
      <Route path="/owner/workspaces/:id/edit" element={owner(<OwnerWorkspaceForm />)} />

      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <FloatingAssistant />
    </>
  );
}
