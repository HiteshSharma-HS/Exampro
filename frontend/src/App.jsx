import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './routes/guards';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import Landing from './pages/Landing';
import { Login, Register, ForgotPassword, ResetPassword } from './pages/Auth';
import { About, Contact, Legal, NotFound } from './pages/Static';
import ExamAttempt from './pages/ExamAttempt';
import { ManageExams, ManageQuestions, ResultsTable } from './dashboards/Shared';
import { AdminDashboard, AdminUsers } from './dashboards/AdminPages';
import { TeacherDashboard } from './dashboards/TeacherPages';
import { StudentDashboard, StudentExams, StudentResults, ResultDetail, StudentHistory } from './dashboards/StudentPages';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Legal type="privacy" />} />
        <Route path="/terms" element={<Legal type="terms" />} />
      </Route>

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
      </Route>

      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/exams" element={<ManageExams />} />
          <Route path="/admin/exams/:id/questions" element={<ManageQuestions />} />
          <Route path="/admin/results" element={<ResultsTable title="All results" subtitle="Every submission across the platform" endpoint="/admin/results" />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['teacher']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
          <Route path="/teacher/exams" element={<ManageExams />} />
          <Route path="/teacher/exams/:id/questions" element={<ManageQuestions />} />
          <Route path="/teacher/submissions" element={<ResultsTable title="Student submissions" subtitle="Results for your exams" endpoint="/teacher/submissions" />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['student']} />}>
        <Route path="/student/exam/:id" element={<ExamAttempt />} />
        <Route element={<DashboardLayout />}>
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/exams" element={<StudentExams />} />
          <Route path="/student/results" element={<StudentResults />} />
          <Route path="/student/results/:id" element={<ResultDetail />} />
          <Route path="/student/history" element={<StudentHistory />} />
        </Route>
      </Route>

      <Route path="/dashboard" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
