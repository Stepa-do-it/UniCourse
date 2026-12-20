import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { EmployeeLayout, ManagerLayout } from "./components/Layout";
import { useAuth } from "./contexts/AuthContext";
import LoginPage from "./pages/LoginPage";
import EmployeeCoursesPage from "./pages/EmployeeCoursesPage";
import LearningPage from "./pages/LearningPage";
import TestPage from "./pages/TestPage";
import ResultPage from "./pages/ResultPage";
import ManagerDashboardPage from "./pages/ManagerDashboardPage";
import ManagerCoursesPage from "./pages/ManagerCoursesPage";
import CourseEditorPage from "./pages/CourseEditorPage";
import ManagerResultsPage from "./pages/ManagerResultsPage";
import ManagerEmployeesPage from "./pages/ManagerEmployeesPage";

function Home(){const {user}=useAuth();return <Navigate to={user?.role==="MANAGER"?"/manager":user?.role==="EMPLOYEE"?"/employee":"/login"} replace/>}
export default function App(){return <Routes><Route path="/" element={<Home/>}/><Route path="/login" element={<LoginPage/>}/><Route element={<ProtectedRoute role="MANAGER"><ManagerLayout/></ProtectedRoute>}><Route path="/manager" element={<ManagerDashboardPage/>}/><Route path="/manager/courses" element={<ManagerCoursesPage/>}/><Route path="/manager/courses/:id" element={<CourseEditorPage/>}/><Route path="/manager/employees" element={<ManagerEmployeesPage/>}/><Route path="/manager/results" element={<ManagerResultsPage/>}/></Route><Route element={<ProtectedRoute role="EMPLOYEE"><EmployeeLayout/></ProtectedRoute>}><Route path="/employee" element={<EmployeeCoursesPage/>}/><Route path="/employee/assignments/:id" element={<LearningPage/>}/><Route path="/employee/assignments/:id/test" element={<TestPage/>}/><Route path="/employee/assignments/:id/result" element={<ResultPage/>}/></Route><Route path="*" element={<Home/>}/></Routes>}
