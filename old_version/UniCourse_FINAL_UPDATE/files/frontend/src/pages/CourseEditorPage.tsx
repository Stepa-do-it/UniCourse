import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";

type Block = { id: string; title: string; content: string; imageUrl: string | null; position: number };
type Option = { id: string; text: string; isCorrect: boolean };
type Question = { id: string; text: string; position: number; options: Option[] };
type Course = {
  id: string;
  title: string;
  description: string;
  coverImageUrl: string | null;
  passingScore: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  blocks: Block[];
  test: { id: string; questions: Question[] } | null;
};
type Employee = { id: string; fullName: string; email: string };

type QuestionDraft = { text: string; options: string[]; correct: number };
const emptyQuestion = (): QuestionDraft => ({ text: "", options: ["", ""], correct: 0 });

export default function CourseEditorPage() {
  const { id } = useParams();
  const isNew = id === "new";
  const nav = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({ title: "", description: "", coverImageUrl: "", passingScore: "80", status: "DRAFT" });
  const [block, setBlock] = useState({ title: "", content: "", imageUrl: "" });
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [q, setQ] = useState<QuestionDraft>(emptyQuestion());
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);

  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [dueAt, setDueAt] = useState("");
  const [noDeadline, setNoDeadline] = useState(true);
  const [publishNotice, setPublishNotice] = useState(false);

  async function load(cid = id) {
    if (!cid || cid === "new") return;
    const c = await api<Course>(`/courses/${cid}`);
    setCourse(c);
    setForm({
      title: c.title,
      description: c.description || "",
      coverImageUrl: c.coverImageUrl || "",
      passingScore: String(c.passingScore),
      status: c.status,
    });
  }

  useEffect(() => {
    api<Employee[]>("/users/employees").then(setEmployees).catch(() => {});
    if (!isNew) load().catch((e) => setError(e.message));
  }, [id]);

  const allSelected = useMemo(
    () => employees.length > 0 && selectedEmployeeIds.length === employees.length,
    [employees, selectedEmployeeIds]
  );

  function flash(m: string) {
    setMessage(m);
    setTimeout(() => setMessage(""), 2500);
  }

  async function saveCourse(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const passingScore = Number(form.passingScore);
    if (form.passingScore === "" || Number.isNaN(passingScore) || passingScore < 0 || passingScore > 100) {
      setError("Укажите проходной балл от 0 до 100");
      return;
    }
    const payload = { ...form, passingScore };
    try {
      if (isNew) {
        const c = await api<Course>("/courses", { method: "POST", body: JSON.stringify(payload) });
        nav(`/manager/courses/${c.id}`, { replace: true });
      } else {
        await api(`/courses/${id}`, { method: "PUT", body: JSON.stringify(payload) });
        await load();
        flash("Курс сохранён");
      }
    } catch (e: any) {
      setError(e.message);
    }
  }

  function startEditBlock(b: Block) {
    setEditingBlockId(b.id);
    setBlock({ title: b.title, content: b.content, imageUrl: b.imageUrl || "" });
  }

  function cancelBlockEdit() {
    setEditingBlockId(null);
    setBlock({ title: "", content: "", imageUrl: "" });
  }

  async function uploadBlockImage(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Можно загружать только изображения");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Изображение должно быть не больше 8 МБ");
      return;
    }
    setUploadingImage(true);
    try {
      const data = new FormData();
      data.append("image", file);
      const result = await api<{ url: string }>("/uploads/image", { method: "POST", body: data });
      setBlock((current) => ({ ...current, imageUrl: result.url }));
      flash("Изображение загружено");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploadingImage(false);
    }
  }

  async function uploadCoverImage(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Можно загружать только изображения");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Изображение должно быть не больше 8 МБ");
      return;
    }
    setUploadingCover(true);
    try {
      const data = new FormData();
      data.append("image", file);
      const result = await api<{ url: string }>("/uploads/image", { method: "POST", body: data });
      setForm((current) => ({ ...current, coverImageUrl: result.url }));
      flash("Обложка курса загружена");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploadingCover(false);
    }
  }

  async function saveBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!course) return;
    setError("");
    try {
      if (editingBlockId) {
        await api(`/courses/blocks/${editingBlockId}`, {
          method: "PUT",
          body: JSON.stringify(block),
        });
        flash("Карточка обновлена");
      } else {
        await api(`/courses/${course.id}/blocks`, {
          method: "POST",
          body: JSON.stringify({ ...block, position: course.blocks.length + 1 }),
        });
        flash("Карточка добавлена");
      }
      cancelBlockEdit();
      await load(course.id);
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function deleteBlock(blockId: string) {
    if (!course || !window.confirm("Удалить эту карточку?")) return;
    try {
      await api(`/courses/blocks/${blockId}`, { method: "DELETE" });
      if (editingBlockId === blockId) cancelBlockEdit();
      await load(course.id);
      flash("Карточка удалена");
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function ensureTest() {
    if (!course) return null;
    if (course.test) return course.test.id;
    const t = await api<{ id: string }>(`/courses/${course.id}/test`, { method: "POST" });
    await load(course.id);
    return t.id;
  }

  function addOption() {
    if (q.options.length >= 8) return;
    setQ({ ...q, options: [...q.options, ""] });
  }

  function removeOption(index: number) {
    if (q.options.length <= 2) return;
    const options = q.options.filter((_, i) => i !== index);
    let correct = q.correct;
    if (index === q.correct) correct = 0;
    else if (index < q.correct) correct -= 1;
    setQ({ ...q, options, correct });
  }

  function startEditQuestion(question: Question) {
    const correct = Math.max(0, question.options.findIndex((o) => o.isCorrect));
    setEditingQuestionId(question.id);
    setQ({ text: question.text, options: question.options.map((o) => o.text), correct });
  }

  function cancelQuestionEdit() {
    setEditingQuestionId(null);
    setQ(emptyQuestion());
  }

  async function saveQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!course) return;
    setError("");
    if (q.options.length < 2 || q.options.some((x) => !x.trim())) {
      setError("У вопроса должно быть минимум два заполненных варианта ответа");
      return;
    }
    try {
      const testId = await ensureTest();
      const existing = course.test?.questions.find((x) => x.id === editingQuestionId);
      const payload = {
        text: q.text,
        position: existing?.position ?? (course.test?.questions.length || 0) + 1,
        options: q.options.map((text, i) => ({ text, isCorrect: i === q.correct })),
      };
      if (editingQuestionId) {
        await api(`/courses/questions/${editingQuestionId}`, { method: "PUT", body: JSON.stringify(payload) });
        flash("Вопрос обновлён");
      } else {
        await api(`/courses/tests/${testId}/questions`, { method: "POST", body: JSON.stringify(payload) });
        flash("Вопрос добавлен");
      }
      cancelQuestionEdit();
      await load(course.id);
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function deleteQuestion(questionId: string) {
    if (!course || !window.confirm("Удалить этот вопрос?")) return;
    try {
      await api(`/courses/questions/${questionId}`, { method: "DELETE" });
      if (editingQuestionId === questionId) cancelQuestionEdit();
      await load(course.id);
      flash("Вопрос удалён");
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function publish() {
    if (!course) return;
    try {
      if (course.blocks.length < 1 || !course.test || course.test.questions.length < 1) {
        setError("Для публикации добавьте хотя бы одну карточку и один вопрос");
        return;
      }
      await api(`/courses/${course.id}`, { method: "PUT", body: JSON.stringify({ status: "PUBLISHED" }) });
      await load(course.id);
      flash("Курс опубликован");
    } catch (e: any) {
      setError(e.message);
    }
  }

  function toggleEmployee(userId: string) {
    setSelectedEmployeeIds((ids) => ids.includes(userId) ? ids.filter((x) => x !== userId) : [...ids, userId]);
  }

  function toggleAllEmployees() {
    setSelectedEmployeeIds(allSelected ? [] : employees.map((e) => e.id));
  }

  async function assignCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!course || selectedEmployeeIds.length === 0) return;
    if (course.status !== "PUBLISHED") { setPublishNotice(true); return; }
    setError("");
    const results = await Promise.allSettled(selectedEmployeeIds.map((userId) =>
      api('/assignments', {
        method: 'POST',
        body: JSON.stringify({ courseId: course.id, userId, dueAt: noDeadline ? null : (dueAt ? new Date(`${dueAt}T23:59:59`).toISOString() : null) }),
      })
    ));
    const ok = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - ok;
    if (ok > 0) flash(`Курс назначен: ${ok} сотрудник(ам)`);
    if (failed > 0) setError(`${failed} назначение(й) не создано — возможно, курс уже назначен этим сотрудникам`);
    if (ok > 0) setSelectedEmployeeIds([]);
  }

  return <>
    <div className="page-head">
      <div>
        <button className="ghost" onClick={() => nav('/manager/courses')}>← Курсы</button>
        <h1>{isNew ? "Новый курс" : course?.title || "Курс"}</h1>
      </div>
      {course && course.status !== "PUBLISHED" && <button className="primary" onClick={publish}>Опубликовать</button>}
    </div>

    {message && <div className="alert success">{message}</div>}
    {error && <div className="alert error">{error}</div>}

    <div className="editor-grid">
      <section className="panel">
        <h2>Основное</h2>
        <form className="form-grid" onSubmit={saveCourse}>
          <label>Название<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label>Описание<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <div className="image-upload-box course-cover-editor">
            <div className="image-upload-head"><div><strong>Обложка курса</strong><small>Показывается сотруднику в списке курсов</small></div>{form.coverImageUrl && <button type="button" className="mini-button danger-text" onClick={() => setForm({ ...form, coverImageUrl: "" })}>Убрать</button>}</div>
            {form.coverImageUrl && <img className="course-cover-preview" src={form.coverImageUrl} alt="Обложка курса" />}
            <label className={`upload-button ${uploadingCover ? "disabled" : ""}`}>
              {uploadingCover ? "Загружаем..." : form.coverImageUrl ? "Заменить обложку" : "+ Загрузить обложку"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploadingCover} onChange={(e) => uploadCoverImage(e.target.files?.[0])} />
            </label>
          </div>
          <label>Проходной балл
            <input
              type="number"
              min="0"
              max="100"
              value={form.passingScore}
              onChange={(e) => setForm({ ...form, passingScore: e.target.value })}
              placeholder="Например, 80"
            />
          </label>
          <button className="primary">{isNew ? "Создать и продолжить" : "Сохранить"}</button>
        </form>
      </section>

      {course && <>
        <section className="panel">
          <div className="panel-head"><h2>Карточки</h2><span>{course.blocks.length}</span></div>
          <div className="content-items editable-items">
            {course.blocks.map((b) => <div key={b.id} className={editingBlockId === b.id ? "editing" : ""}>
              <span>{b.position}</span>
              <div className="grow"><strong>{b.title}</strong><p>{b.content}</p></div>
              <div className="item-actions">
                <button className="mini-button" type="button" onClick={() => startEditBlock(b)}>Изменить</button>
                <button className="mini-button danger" type="button" onClick={() => deleteBlock(b.id)}>×</button>
              </div>
            </div>)}
          </div>

          <form className="form-grid compact" onSubmit={saveBlock}>
            <div className="editor-form-title">{editingBlockId ? "Редактирование карточки" : "Новая карточка"}</div>
            <label>Заголовок<input value={block.title} onChange={(e) => setBlock({ ...block, title: e.target.value })} required /></label>
            <label>Текст<textarea value={block.content} onChange={(e) => setBlock({ ...block, content: e.target.value })} required /></label>
            <div className="image-upload-box">
              <div className="image-upload-head">
                <div><strong>Изображение карточки</strong><small>JPG, PNG, WEBP или GIF, до 8 МБ</small></div>
                {block.imageUrl && <button type="button" className="mini-button danger-text" onClick={() => setBlock({ ...block, imageUrl: "" })}>Убрать</button>}
              </div>
              {block.imageUrl && <img className="image-preview" src={block.imageUrl} alt="Предпросмотр карточки" />}
              <label className={`upload-button ${uploadingImage ? "disabled" : ""}`}>
                {uploadingImage ? "Загружаем..." : block.imageUrl ? "Заменить изображение" : "+ Загрузить изображение"}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploadingImage} onChange={(e) => uploadBlockImage(e.target.files?.[0])} />
              </label>
              <label className="url-fallback">Или URL изображения
                <input value={block.imageUrl} onChange={(e) => setBlock({ ...block, imageUrl: e.target.value })} placeholder="https://..." />
              </label>
            </div>
            <div className="form-actions">
              <button className="secondary">{editingBlockId ? "Сохранить карточку" : "+ Добавить карточку"}</button>
              {editingBlockId && <button type="button" className="ghost" onClick={cancelBlockEdit}>Отмена</button>}
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Тест</h2><span>{course.test?.questions.length || 0}</span></div>
          <div className="content-items editable-items">
            {course.test?.questions.map((x) => <div key={x.id} className={editingQuestionId === x.id ? "editing" : ""}>
              <span>{x.position}</span>
              <div className="grow"><strong>{x.text}</strong><p>{x.options.map((o) => o.isCorrect ? `✓ ${o.text}` : o.text).join(' · ')}</p></div>
              <div className="item-actions">
                <button className="mini-button" type="button" onClick={() => startEditQuestion(x)}>Изменить</button>
                <button className="mini-button danger" type="button" onClick={() => deleteQuestion(x.id)}>×</button>
              </div>
            </div>)}
          </div>

          <form className="form-grid compact" onSubmit={saveQuestion}>
            <div className="editor-form-title">{editingQuestionId ? "Редактирование вопроса" : "Новый вопрос"}</div>
            <label>Вопрос<input value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} required /></label>
            <div className="answer-builder">
              {q.options.map((o, i) => <div key={i} className="option-edit-row">
                <input type="radio" name="correct" checked={q.correct === i} onChange={() => setQ({ ...q, correct: i })} title="Правильный ответ" />
                <input
                  placeholder={`Вариант ${i + 1}`}
                  value={o}
                  onChange={(e) => {
                    const arr = [...q.options];
                    arr[i] = e.target.value;
                    setQ({ ...q, options: arr });
                  }}
                  required
                />
                <button type="button" className="remove-option" onClick={() => removeOption(i)} disabled={q.options.length <= 2} title="Удалить вариант">×</button>
              </div>)}
              <button type="button" className="add-option" onClick={addOption} disabled={q.options.length >= 8}>+ Добавить вариант ответа</button>
              <small className="muted">От 2 до 8 вариантов. Кружком отметьте правильный.</small>
            </div>
            <div className="form-actions">
              <button className="secondary">{editingQuestionId ? "Сохранить вопрос" : "+ Добавить вопрос"}</button>
              {editingQuestionId && <button type="button" className="ghost" onClick={cancelQuestionEdit}>Отмена</button>}
            </div>
          </form>
        </section>

        <section className="panel">
          <h2>Назначить сотрудникам</h2>
          <p className="muted">Сотрудники вашей компании. Можно выбрать одного, нескольких или всех.</p>
          <form className="form-grid compact" onSubmit={assignCourse}>
            <div className="employee-picker">
              <label className="employee-check select-all">
                <input type="checkbox" checked={allSelected} onChange={toggleAllEmployees} />
                <span><strong>Выбрать всех</strong><small>{employees.length} сотрудник(ов)</small></span>
              </label>
              {employees.map((u) => <label className="employee-check" key={u.id}>
                <input type="checkbox" checked={selectedEmployeeIds.includes(u.id)} onChange={() => toggleEmployee(u.id)} />
                <span><strong>{u.fullName}</strong><small>{u.email}</small></span>
              </label>)}
            </div>
            <label className="no-deadline-check"><input type="checkbox" checked={noDeadline} onChange={(e) => setNoDeadline(e.target.checked)} /><span><strong>Без дедлайна</strong><small>Курс можно пройти в любое время</small></span></label>
            {!noDeadline && <label>Срок прохождения<input type="date" value={dueAt} min={new Date().toISOString().slice(0,10)} onChange={(e) => setDueAt(e.target.value)} required /></label>}
            <button className="primary" disabled={selectedEmployeeIds.length === 0}>
              Назначить выбранным ({selectedEmployeeIds.length})
            </button>
          </form>
        </section>
      </>}
    </div>
    {publishNotice && <div className="modal-backdrop" onClick={() => setPublishNotice(false)}><div className="modal-card" onClick={(e) => e.stopPropagation()}><div className="modal-icon">!</div><h2>Сначала опубликуйте курс</h2><p>Назначить обучение сотрудникам можно только после публикации курса. Проверьте карточки и тест, затем нажмите «Опубликовать».</p><div className="modal-actions"><button className="secondary" onClick={() => setPublishNotice(false)}>Понятно</button><button className="primary" onClick={() => { setPublishNotice(false); publish(); }}>Опубликовать сейчас</button></div></div></div>}
  </>;
}
