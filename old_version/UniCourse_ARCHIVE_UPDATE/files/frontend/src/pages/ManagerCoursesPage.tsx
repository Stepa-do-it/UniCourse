import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import type { CourseSummary } from "../types";

type Tab = "active" | "archive";

export default function ManagerCoursesPage() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("active");
  const [busyId, setBusyId] = useState<string | null>(null);
  const nav = useNavigate();

  async function loadCourses() {
    setLoading(true);
    setError("");
    try {
      const data = await api<CourseSummary[]>("/courses");
      setCourses(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e.message || "Не удалось загрузить курсы");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadCourses(); }, []);

  const visibleCourses = useMemo(() => {
    return courses.filter(c => tab === "archive" ? c.status === "ARCHIVED" : c.status !== "ARCHIVED");
  }, [courses, tab]);

  const activeCount = courses.filter(c => c.status !== "ARCHIVED").length;
  const archivedCount = courses.filter(c => c.status === "ARCHIVED").length;

  async function archiveCourse(course: CourseSummary) {
    const ok = window.confirm(`Архивировать курс «${course.title}»?\n\nОн исчезнет у сотрудников, но все результаты и история прохождения сохранятся.`);
    if (!ok) return;
    setBusyId(course.id);
    setError("");
    try {
      await api(`/courses/${course.id}/archive`, { method: "POST" });
      await loadCourses();
    } catch (e: any) {
      setError(e.message || "Не удалось архивировать курс");
    } finally {
      setBusyId(null);
    }
  }

  async function restoreCourse(course: CourseSummary) {
    setBusyId(course.id);
    setError("");
    try {
      await api(`/courses/${course.id}/restore`, { method: "POST" });
      await loadCourses();
      setTab("active");
    } catch (e: any) {
      setError(e.message || "Не удалось восстановить курс");
    } finally {
      setBusyId(null);
    }
  }

  if (loading && courses.length === 0) return <div className="panel">Загрузка курсов...</div>;

  return <>
    <div className="page-head">
      <div>
        <div className="eyebrow">КОНТЕНТ</div>
        <h1>Курсы</h1>
        <p>Создавайте материалы, тесты и назначайте обучение.</p>
      </div>
      <button className="primary" onClick={() => nav('/manager/courses/new')}>+ Создать курс</button>
    </div>

    <div className="course-tabs" role="tablist" aria-label="Разделы курсов">
      <button className={tab === "active" ? "active" : ""} onClick={() => setTab("active")}>Активные <span>{activeCount}</span></button>
      <button className={tab === "archive" ? "active" : ""} onClick={() => setTab("archive")}>Архив <span>{archivedCount}</span></button>
    </div>

    {error && <div className="alert error">{error}</div>}

    <div className="manager-course-list">
      {visibleCourses.map(c => {
        const blocks = c._count?.blocks ?? 0;
        const assignments = c._count?.assignments ?? 0;
        const questions = c.test?._count?.questions ?? 0;
        const archived = c.status === "ARCHIVED";
        return <article key={c.id} className={archived ? "archived-course" : ""} onClick={() => nav(`/manager/courses/${c.id}`)}>
          <div className={`manager-course-cover ${c.coverImageUrl ? "has-photo" : ""}`} style={c.coverImageUrl ? { backgroundImage: `url(${c.coverImageUrl})` } : undefined}>
            {!c.coverImageUrl && (archived ? "▣" : c.status === "PUBLISHED" ? "✓" : "✦")}
          </div>
          <div className="grow">
            <div className="card-kicker">{archived ? "В архиве" : c.status === "PUBLISHED" ? "Опубликован" : "Черновик"}</div>
            <h3>{c.title}</h3>
            <p>{c.description || "Без описания"}</p>
          </div>
          <div className="course-meta"><span>{blocks} карточек</span><span>{questions} вопросов</span><span>{assignments} назначений</span></div>
          <div className="course-row-actions" onClick={e => e.stopPropagation()}>
            {archived ? <button className="ghost restore-course" disabled={busyId === c.id} onClick={() => restoreCourse(c)}>{busyId === c.id ? "..." : "Восстановить"}</button>
              : <button className="ghost archive-course" disabled={busyId === c.id} onClick={() => archiveCourse(c)}>{busyId === c.id ? "..." : "В архив"}</button>}
            <button className="ghost" onClick={() => nav(`/manager/courses/${c.id}`)}>Открыть →</button>
          </div>
        </article>;
      })}

      {visibleCourses.length === 0 && !error && <div className="empty-card">
        {tab === "archive" ? "В архиве пока нет курсов." : "Пока нет активных курсов. Создайте первый."}
      </div>}
    </div>
  </>;
}
