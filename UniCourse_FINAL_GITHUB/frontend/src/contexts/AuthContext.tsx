import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../api";
import type { User } from "../types";

type AuthCtx = { user: User|null; loading:boolean; login:(email:string,password:string)=>Promise<User>; logout:()=>void };
const Ctx = createContext<AuthCtx|null>(null);

export function AuthProvider({children}:{children:ReactNode}) {
  const [user,setUser]=useState<User|null>(()=>{ try{return JSON.parse(localStorage.getItem("unicourse_user")||"null")}catch{return null} });
  const [loading,setLoading]=useState(true);
  useEffect(()=>{ const token=localStorage.getItem("unicourse_token"); if(!token){setLoading(false);return;} api<User>("/auth/me").then(u=>{const normalized={...u,id:String(u.id),organizationId:String(u.organizationId)} as User; setUser(normalized); localStorage.setItem("unicourse_user",JSON.stringify(normalized));}).catch(()=>{localStorage.removeItem("unicourse_token");localStorage.removeItem("unicourse_user");setUser(null)}).finally(()=>setLoading(false)); },[]);
  async function login(email:string,password:string){ const data=await api<{token:string;user:User}>("/auth/login",{method:"POST",body:JSON.stringify({email,password})}); localStorage.setItem("unicourse_token",data.token); localStorage.setItem("unicourse_user",JSON.stringify(data.user)); setUser(data.user); return data.user; }
  function logout(){localStorage.removeItem("unicourse_token");localStorage.removeItem("unicourse_user");setUser(null)}
  const value=useMemo(()=>({user,loading,login,logout}),[user,loading]); return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function useAuth(){const v=useContext(Ctx);if(!v)throw new Error("AuthProvider missing");return v}
