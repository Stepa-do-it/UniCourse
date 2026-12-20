import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../contexts/AuthContext";
export function ProtectedRoute({role,children}:{role?:"MANAGER"|"EMPLOYEE";children:ReactNode}){ const {user,loading}=useAuth(); if(loading)return <div className="center-screen">Загрузка…</div>; if(!user)return <Navigate to="/login" replace/>; if(role&&user.role!==role)return <Navigate to={user.role==="MANAGER"?"/manager":"/employee"} replace/>; return <>{children}</>; }
