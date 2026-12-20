import { useEffect, useState } from "react";
import { api } from "../api";

type ManagedUser = {
  id: string;
  fullName: string;
  email: string;
  role: "MANAGER" | "EMPLOYEE";
  isActive: boolean;
  createdAt: string;
  _count?: { assignments: number };
};

type UserForm = {
  fullName: string;
  email: string;
  role: "MANAGER" | "EMPLOYEE";
  password: string;
};

const emptyForm = (): UserForm => ({ fullName: "", email: "", role: "EMPLOYEE", password: "" });

export default function ManagerEmployeesPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [form, setForm] = useState<UserForm>(emptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      setUsers(await api<ManagedUser[]>("/users"));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function flash(text: string) {
    setMessage(text);
    setTimeout(() => setMessage(""), 2500);
  }

  function editUser(user: ManagedUser) {
    setEditingId(user.id);
    setForm({ fullName: user.fullName, email: user.email, role: user.role, password: "" });
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        const payload: Record<string, unknown> = {
          fullName: form.fullName,
          email: form.email,
          role: form.role,
        };
        if (form.password) payload.password = form.password;
        await api(`/users/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        flash("Данные пользователя обновлены");
      } else {
        if (!form.password) {
          setError("Для нового пользователя задайте временный пароль");
          return;
        }
        await api("/users", { method: "POST", body: JSON.stringify(form) });
        flash("Пользователь создан");
      }
      cancelEdit();
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function toggleActive(user: ManagedUser) {
    setError("");
    try {
      await api(`/users/${user.id}`, { method: "PUT", body: JSON.stringify({ isActive: !user.isActive }) });
      flash(user.isActive ? "Пользователь деактивирован" : "Пользователь активирован");
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  return <>
    <div className="page-head">
      <div>
        <div className="eyebrow">КОМАНДА</div>
        <h1>Сотрудники</h1>
        <p>Пользователи вашей компании, их роли и доступ к обучению.</p>
      </div>
    </div>

    {message && <div className="alert success">{message}</div>}
    {error && <div className="alert error">{error}</div>}

    <div className="people-layout">
      <section className="panel people-form-panel">
        <h2>{editingId ? "Редактировать пользователя" : "Добавить сотрудника"}</h2>
        <form className="form-grid" onSubmit={save}>
          <label>ФИО
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Иван Иванов" required />
          </label>
          <label>Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="employee@company.ru" required />
          </label>
          <label>Роль
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserForm["role"] })}>
              <option value="EMPLOYEE">Сотрудник</option>
              <option value="MANAGER">Менеджер</option>
            </select>
          </label>
          <label>{editingId ? "Новый пароль (необязательно)" : "Временный пароль"}
            <input type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editingId ? "Оставьте пустым, чтобы не менять" : "Минимум 6 символов"} required={!editingId} />
          </label>
          <div className="form-actions">
            <button className="primary">{editingId ? "Сохранить" : "+ Добавить пользователя"}</button>
            {editingId && <button className="ghost" type="button" onClick={cancelEdit}>Отмена</button>}
          </div>
        </form>
      </section>

      <section className="panel people-list-panel">
        <div className="panel-head"><h2>Пользователи компании</h2><span>{users.length}</span></div>
        {loading ? <div className="muted">Загрузка...</div> : <div className="people-list">
          {users.map((user) => <article key={user.id} className={!user.isActive ? "inactive" : ""}>
            <div className="avatar-circle">{user.fullName.trim().charAt(0).toUpperCase() || "U"}</div>
            <div className="grow">
              <div className="people-name-row">
                <strong>{user.fullName}</strong>
                <span className={`role-chip ${user.role.toLowerCase()}`}>{user.role === "MANAGER" ? "Менеджер" : "Сотрудник"}</span>
                {!user.isActive && <span className="status">Неактивен</span>}
              </div>
              <p>{user.email}</p>
              <small>{user._count?.assignments ?? 0} назначений</small>
            </div>
            <div className="people-actions">
              <button className="mini-button" onClick={() => editUser(user)}>Изменить</button>
              <button className={`mini-button ${user.isActive ? "danger-text" : ""}`} onClick={() => toggleActive(user)}>
                {user.isActive ? "Деактивировать" : "Активировать"}
              </button>
            </div>
          </article>)}
          {users.length === 0 && <div className="empty-card">Пока нет пользователей.</div>}
        </div>}
      </section>
    </div>
  </>;
}
