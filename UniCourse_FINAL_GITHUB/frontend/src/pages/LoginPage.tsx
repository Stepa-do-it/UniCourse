import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function LoginPage(){
  const {login}=useAuth(); const nav=useNavigate();
  const [email,setEmail]=useState("manager@demo.local"),[password,setPassword]=useState("Demo123!"),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault();setError("");setBusy(true);try{const u=await login(email,password);nav(u.role==="MANAGER"?"/manager":"/employee")}catch(e:any){setError(e.message||"Не удалось войти")}finally{setBusy(false)}}
  return <div className="login-page"><div className="login-visual"><div><div className="eyebrow">UNICOURSE · HORECA</div><h1>Обучение, которое сотрудник действительно проходит.</h1><p>Короткие карточки, понятные тесты и результат для менеджера — без PDF и хаоса в чатах.</p><div className="login-card-demo"><span>Курс недели</span><strong>Новое зимнее меню</strong><div className="mini-progress"><i style={{width:"68%"}}/></div><small>5 карточек · 5 вопросов</small></div></div></div><div className="login-panel"><form className="auth-card" onSubmit={submit}><div className="brand big"><span className="brand-dot">U</span>UniCourse</div><h2>Вход в систему</h2><p className="muted">Используйте тестовый аккаунт или свои данные.</p><label>Email<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required/></label><label>Пароль<input value={password} onChange={e=>setPassword(e.target.value)} type="password" required/></label>{error&&<div className="alert error">{error}</div>}<button className="primary wide" disabled={busy}>{busy?"Входим…":"Войти"}</button><div className="demo-accounts"><button type="button" onClick={()=>{setEmail("manager@demo.local");setPassword("Demo123!")}}>Менеджер</button><button type="button" onClick={()=>{setEmail("employee@demo.local");setPassword("Demo123!")}}>Сотрудник</button></div></form></div></div>
}
