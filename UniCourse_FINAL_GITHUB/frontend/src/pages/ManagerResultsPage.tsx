import { useEffect, useState } from "react";
import { api } from "../api";

type Row = any;

export default function ManagerResultsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [deadline, setDeadline] = useState("");

  async function load() {
    try { setRows(await api<Row[]>("/results")); } catch (e: any) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);

  function startDeadline(r: Row) {
    setEditing(r.id);
    setDeadline(r.dueAt ? new Date(r.dueAt).toISOString().slice(0, 10) : "");
  }

  async function saveDeadline(id: string, value: string | null) {
    try {
      await api(`/assignments/${id}/deadline`, { method: "PATCH", body: JSON.stringify({ dueAt: value ? new Date(`${value}T23:59:59`).toISOString() : null }) });
      setEditing(null); setDeadline(""); setMessage(value ? "Срок обновлён" : "Дедлайн снят");
      setTimeout(() => setMessage(""), 2200);
      await load();
    } catch (e: any) { setError(e.message); }
  }

  return <>
    <div className="page-head"><div><div className="eyebrow">АНАЛИТИКА MVP</div><h1>Результаты</h1><p>Прогресс, результаты и сроки прохождения обучения.</p></div></div>
    {message && <div className="alert success">{message}</div>}
    {error && <div className="alert error">{error}</div>}
    <section className="panel"><div className="table-wrap"><table><thead><tr><th>Сотрудник</th><th>Курс</th><th>Прогресс</th><th>Балл</th><th>Статус</th><th>Срок</th><th>Управление сроком</th></tr></thead><tbody>
      {rows.map(r => {
        const expired = r.status !== "COMPLETED" && r.dueAt && new Date(r.dueAt).getTime() < Date.now();
        return <tr key={r.id}>
          <td><strong>{r.user.fullName}</strong><small>{r.user.email}</small></td>
          <td>{r.course.title}</td><td>{r.progressPercent}%</td><td>{r.lastScore !== null ? `${r.lastScore}%` : "—"}</td>
          <td><span className={`status ${expired ? "failed" : (r.lastAttemptStatus || r.status).toLowerCase()}`}>{expired ? "Срок истёк" : r.status === "COMPLETED" ? "Пройден" : r.status === "IN_PROGRESS" ? "В процессе" : "Назначен"}</span></td>
          <td>{r.dueAt ? new Date(r.dueAt).toLocaleDateString('ru-RU') : "Без срока"}</td>
          <td>{editing === r.id ? <div className="deadline-editor"><input type="date" value={deadline} min={new Date().toISOString().slice(0,10)} onChange={e => setDeadline(e.target.value)} /><button className="mini-button" disabled={!deadline} onClick={() => saveDeadline(r.id, deadline)}>Сохранить</button><button className="mini-button" onClick={() => saveDeadline(r.id, null)}>Без срока</button><button className="mini-button" onClick={() => setEditing(null)}>×</button></div> : <button className="mini-button" onClick={() => startDeadline(r)}>{r.dueAt ? "Изменить срок" : "Добавить срок"}</button>}</td>
        </tr>;
      })}
      {rows.length === 0 && <tr><td colSpan={7}>Назначений пока нет.</td></tr>}
    </tbody></table></div></section>
  </>;
}
