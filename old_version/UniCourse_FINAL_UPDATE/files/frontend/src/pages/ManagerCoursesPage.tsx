import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import type { CourseSummary } from "../types";

export default function ManagerCoursesPage() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  useEffect(() => { api<CourseSummary[]>("/courses").then(d => setCourses(Array.isArray(d) ? d : [])).catch(e => setError(e.message || "Не удалось загрузить курсы")).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="panel">Загрузка курсов...</div>;
  return <>
    <div className="page-head"><div><div className="eyebrow">КОНТЕНТ</div><h1>Курсы</h1><p>Создавайте материалы, тесты и назначайте обучение.</p></div><button className="primary" onClick={() => nav('/manager/courses/new')}>+ Создать курс</button></div>
    {error && <div className="alert error">{error}</div>}
    <div className="manager-course-list">{courses.map(c => {
      const blocks = c._count?.blocks ?? 0, assignments = c._count?.assignments ?? 0, questions = c.test?._count?.questions ?? 0;
      return <article key={c.id} onClick={() => nav(`/manager/courses/${c.id}`)}>
        <div className={`manager-course-cover ${c.coverImageUrl ? "has-photo" : ""}`} style={c.coverImageUrl ? { backgroundImage: `url(${c.coverImageUrl})` } : undefined}>{!c.coverImageUrl && (c.status === "PUBLISHED" ? "✓" : "✦")}</div>
        <div className="grow"><div className="card-kicker">{c.status === "PUBLISHED" ? "Опубликован" : "Черновик"}</div><h3>{c.title}</h3><p>{c.description || "Без описания"}</p></div>
        <div className="course-meta"><span>{blocks} карточек</span><span>{questions} вопросов</span><span>{assignments} назначений</span></div><button className="ghost">Открыть →</button>
      </article>;
    })}{courses.length === 0 && !error && <div className="empty-card">Пока нет курсов. Создайте первый.</div>}</div>
  </>;
}
