import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import type { Assignment } from "../types";
import { useAuth } from "../contexts/AuthContext";

export default function EmployeeCoursesPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expiredAssignment, setExpiredAssignment] = useState<Assignment | null>(null);

  useEffect(() => {
    api<Assignment[]>("/assignments/my").then(setItems).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const completed = items.filter(x => x.status === "COMPLETED").length;

  function openCourse(a: Assignment) {
    if (a.deadlineExpired) {
      setExpiredAssignment(a);
      return;
    }
    nav(`/employee/assignments/${a.id}`);
  }

  return <>
    <section className="hero-row">
      <div><div className="eyebrow">МОЁ ОБУЧЕНИЕ</div><h1>Привет, {user?.fullName.split(' ')[0]} 👋</h1><p>Продолжайте курс с того места, где остановились.</p></div>
      <div className="stat-bubbles"><div><b>{items.length}</b><span>назначено</span></div><div><b>{completed}</b><span>пройдено</span></div></div>
    </section>
    {error && <div className="alert error">{error}</div>}
    {loading ? <div className="empty-card">Загрузка курсов…</div> : items.length === 0 ? <div className="empty-card">Пока нет назначенных курсов.</div> :
      <div className="course-grid">
        {items.map(a => {
          const isCompleted = a.status === "COMPLETED";
          const isExpired = !!a.deadlineExpired;
          return <article className={`course-card ${isExpired ? "expired" : ""}`} key={a.id}>
            <div className={`course-cover ${a.course.coverImageUrl ? "has-photo" : ""}`} style={a.course.coverImageUrl ? { backgroundImage: `url(${a.course.coverImageUrl})` } : undefined}>
              {isCompleted && <span className="completed-check">✓</span>}
              {isExpired && <span className="expired-badge">Срок истёк</span>}
            </div>
            <div className="course-card-body">
              <div className="card-kicker">{a.course._count?.blocks || 0} карточек · {a.course.test?._count?.questions || 0} вопросов</div>
              <h3>{a.course.title}</h3>
              <p>{a.course.description}</p>
              <div className="progress-label"><span>Прогресс</span><b>{a.progressPercent || 0}%</b></div>
              <div className="progress"><i style={{ width: `${a.progressPercent || 0}%` }} /></div>
              <div className="card-footer">
                <span className={isExpired ? "deadline-expired" : ""}>{a.dueAt ? `${isExpired ? "Истёк" : "Срок"}: ${new Date(a.dueAt).toLocaleDateString('ru-RU')}` : "Без срока"}</span>
                <button className={`primary small ${isExpired ? "expired-button" : ""}`} onClick={() => openCourse(a)}>
                  {isExpired ? "Срок истёк" : isCompleted ? "Посмотреть" : (a.progressPercent || 0) > 0 ? "Продолжить" : "Начать"}
                </button>
              </div>
            </div>
          </article>;
        })}
      </div>}
    {expiredAssignment && <div className="modal-backdrop" onClick={() => setExpiredAssignment(null)}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-icon">!</div>
        <h2>Срок прохождения истёк</h2>
        <p>Доступ к курсу «{expiredAssignment.course.title}» временно заблокирован. Обратитесь к менеджеру вашей компании для продления срока.</p>
        <div className="modal-actions"><button className="primary" onClick={() => setExpiredAssignment(null)}>Понятно</button></div>
      </div>
    </div>}
  </>;
}
