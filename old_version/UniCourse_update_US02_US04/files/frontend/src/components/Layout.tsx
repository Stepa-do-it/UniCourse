import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function ManagerLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const out = () => { logout(); nav('/login'); };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-dot">U</span>UniCourse</div>
      <nav>
        <NavLink end to="/manager">Обзор</NavLink>
        <NavLink to="/manager/courses">Курсы</NavLink>
        <NavLink to="/manager/employees">Сотрудники</NavLink>
        <NavLink to="/manager/results">Результаты</NavLink>
      </nav>
      <div className="sidebar-user">
        <strong>{user?.fullName}</strong>
        <span>Менеджер</span>
        <button className="link-button" onClick={out}>Выйти</button>
      </div>
    </aside>
    <main className="manager-main"><Outlet /></main>
  </div>;
}

export function EmployeeLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const out = () => { logout(); nav('/login'); };

  return <div className="employee-shell">
    <header className="employee-header">
      <div className="brand"><span className="brand-dot">U</span>UniCourse</div>
      <div className="employee-user"><span>{user?.fullName}</span><button className="link-button" onClick={out}>Выйти</button></div>
    </header>
    <main className="employee-main"><Outlet /></main>
  </div>;
}
