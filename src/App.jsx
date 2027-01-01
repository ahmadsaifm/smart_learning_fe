import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { ThemeProvider } from "./theme";
import Layout from "./components/Layout";
import Approval from "./pages/Approvals";
import AssignmentDetail from "./pages/AssignmentDetail";
import Assignments from "./pages/Assignments";
import AuditLog from "./pages/AuditLog";
import Attendance from "./pages/Attendance";
import Dashboard from "./pages/Dashboard";
import Grades from "./pages/Grades";
import Guide from "./pages/Guide";
import HomeroomAttendance from "./pages/HomeroomAttendance";
import Inventory from "./pages/Inventory";
import Journal from "./pages/Journal";
import Monitoring from "./pages/Monitoring";
import MonitoringKbm from "./pages/MonitoringKbm";
import Overview from "./pages/Overview";
import Schedules from "./pages/Schedules";
import TeachingDocuments from "./pages/TeachingDocuments";
import Violations from "./pages/Violations";
import Login from "./pages/Login";
import MyAttendance from "./pages/MyAttendance";
import MasterData from "./pages/MasterData";
import Materials from "./pages/Materials";
import Periods from "./pages/Periods";
import Positions from "./pages/Positions";
import Procurements from "./pages/Procurements";
import Reports from "./pages/Reports";
import Supervision from "./pages/Supervision";
import Teachings from "./pages/Teachings";
import Users from "./pages/Users";

function Protected({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="page-loading">Memuat data…</div>;
  if (!user) return <Navigate to="/login" replace />;

  return <Layout>{children}</Layout>;
}

function AdminOnly({ children }) {
  const { user } = useAuth();

  if (user.role !== "admin") return <Navigate to="/" replace />;

  return children;
}

function AdminOrTeacher({ children }) {
  const { user } = useAuth();

  if (!["admin", "teacher"].includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function StudentOnly({ children }) {
  const { user } = useAuth();

  if (user.role !== "student") return <Navigate to="/" replace />;

  return children;
}

function AdminOrKurikulum({ children }) {
  const { user } = useAuth();

  const allowed =
    user.role === "admin" ||
    (user.role === "teacher" && user.positions?.includes("kurikulum"));

  if (!allowed) return <Navigate to="/" replace />;

  return children;
}

function AdminOrSarpras({ children }) {
  const { user } = useAuth();

  const allowed =
    user.role === "admin" ||
    (user.role === "teacher" && user.positions?.includes("sarpras"));

  if (!allowed) return <Navigate to="/" replace />;

  return children;
}

function AdminOrKepalaSekolah({ children }) {
  const { user } = useAuth();

  const allowed = user.role === "admin" || user.role === "kepala_sekolah";

  if (!allowed) return <Navigate to="/" replace />;

  return children;
}

function AdminOrTeacherOrPrincipal({ children }) {
  const { user } = useAuth();

  if (!["admin", "teacher", "kepala_sekolah"].includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <Protected>
                <Dashboard />
              </Protected>
            }
          />
          <Route
            path="/materials"
            element={
              <Protected>
                <Materials />
              </Protected>
            }
          />
          <Route
            path="/assignments"
            element={
              <Protected>
                <Assignments />
              </Protected>
            }
          />
          <Route
            path="/assignments/:id"
            element={
              <Protected>
                <AssignmentDetail />
              </Protected>
            }
          />
          <Route
            path="/my-attendance"
            element={
              <Protected>
                <StudentOnly>
                  <MyAttendance />
                </StudentOnly>
              </Protected>
            }
          />
          <Route
            path="/grades"
            element={
              <Protected>
                <StudentOnly>
                  <Grades />
                </StudentOnly>
              </Protected>
            }
          />
          <Route
            path="/attendance"
            element={
              <Protected>
                <AdminOrTeacher>
                  <Attendance />
                </AdminOrTeacher>
              </Protected>
            }
          />
          <Route
            path="/journal"
            element={
              <Protected>
                <AdminOrTeacher>
                  <Journal />
                </AdminOrTeacher>
              </Protected>
            }
          />
          <Route
            path="/homeroom-attendance"
            element={
              <Protected>
                <AdminOrTeacher>
                  <HomeroomAttendance />
                </AdminOrTeacher>
              </Protected>
            }
          />
          <Route
            path="/violations"
            element={
              <Protected>
                <AdminOrTeacher>
                  <Violations />
                </AdminOrTeacher>
              </Protected>
            }
          />
          <Route
            path="/monitoring"
            element={
              <Protected>
                <AdminOrTeacher>
                  <Monitoring />
                </AdminOrTeacher>
              </Protected>
            }
          />
          <Route
            path="/teachings"
            element={
              <Protected>
                <AdminOnly>
                  <Teachings />
                </AdminOnly>
              </Protected>
            }
          />
          <Route
            path="/reports"
            element={
              <Protected>
                <AdminOrTeacher>
                  <Reports />
                </AdminOrTeacher>
              </Protected>
            }
          />
          <Route
            path="/supervision"
            element={
              <Protected>
                <Supervision />
              </Protected>
            }
          />
          <Route
            path="/positions"
            element={
              <Protected>
                <AdminOrKepalaSekolah>
                  <Positions />
                </AdminOrKepalaSekolah>
              </Protected>
            }
          />
          <Route
            path="/periods"
            element={
              <Protected>
                <AdminOnly>
                  <Periods />
                </AdminOnly>
              </Protected>
            }
          />
          <Route
            path="/master"
            element={
              <Protected>
                <AdminOnly>
                  <MasterData />
                </AdminOnly>
              </Protected>
            }
          />
          <Route
            path="/users"
            element={
              <Protected>
                <AdminOnly>
                  <Users />
                </AdminOnly>
              </Protected>
            }
          />
          <Route
            path="/schedules"
            element={
              <Protected>
                <AdminOrKurikulum>
                  <Schedules />
                </AdminOrKurikulum>
              </Protected>
            }
          />
          <Route
            path="/teaching-documents"
            element={
              <Protected>
                <AdminOrTeacher>
                  <TeachingDocuments />
                </AdminOrTeacher>
              </Protected>
            }
          />
          <Route
            path="/monitoring-kbm"
            element={
              <Protected>
                <AdminOrKurikulum>
                  <MonitoringKbm />
                </AdminOrKurikulum>
              </Protected>
            }
          />
          <Route
            path="/inventory"
            element={
              <Protected>
                <AdminOrSarpras>
                  <Inventory />
                </AdminOrSarpras>
              </Protected>
            }
          />
          <Route
            path="/procurements"
            element={
              <Protected>
                <AdminOrSarpras>
                  <Procurements />
                </AdminOrSarpras>
              </Protected>
            }
          />
          <Route
            path="/overview"
            element={
              <Protected>
                <AdminOrKepalaSekolah>
                  <Overview />
                </AdminOrKepalaSekolah>
              </Protected>
            }
          />
          <Route
            path="/approvals"
            element={
              <Protected>
                <AdminOrTeacherOrPrincipal>
                  <Approval />
                </AdminOrTeacherOrPrincipal>
              </Protected>
            }
          />
          <Route
            path="/audit-log"
            element={
              <Protected>
                <AdminOnly>
                  <AuditLog />
                </AdminOnly>
              </Protected>
            }
          />
          <Route
            path="/guide"
            element={
              <Protected>
                <Guide />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
