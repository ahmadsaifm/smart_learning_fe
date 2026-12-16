import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import Layout from "./components/Layout";
import AssignmentDetail from "./pages/AssignmentDetail";
import Assignments from "./pages/Assignments";
import Attendance from "./pages/Attendance";
import Dashboard from "./pages/Dashboard";
import Journal from "./pages/Journal";
import Login from "./pages/Login";
import MasterData from "./pages/MasterData";
import Materials from "./pages/Materials";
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

export default function App() {
  return (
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
