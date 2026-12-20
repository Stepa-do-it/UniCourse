import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";

type Data = { id:string; status:string; dueAt:string|null; deadlineExpired?:boolean; progress:Array<{blockId:string}>; course:{title:string;description:string;passingScore:number;blocks:Array<{id:string;title:string;content:string;imageUrl:string|null;position:number}>;test:{id:string;questions:Array<{id:string;text:string;position:number;options:Array<{id:string;text:string}>}>}|null} };

export default function LearningPage() {
  const { id } = useParams(); const nav = useNavigate();
  const [data,setData] = useState<Data|null>(null), [index,setIndex] = useState(0), [error,setError] = useState(""), [busy,setBusy] = useState(false);
  useEffect(() => { api<Data>(`/assignments/${id}`).then(d => { setData(d); const done = new Set(d.progress.map(p=>p.blockId)); const first=d.course.blocks.findIndex(b=>!done.has(b.id)); setIndex(first===-1?Math.max(0,d.course.blocks.length-1):first); }).catch(e=>setError(e.message)); }, [id]);
  const done = useMemo(() => new Set(data?.progress.map(p=>p.blockId)||[]), [data]);
  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <div className="center-screen">Загрузка…</div>;
  if (data.deadlineExpired) return <div className="deadline-block-page"><div className="modal-icon">!</div><h1>Срок прохождения истёк</h1><p>Доступ к курсу «{data.course.title}» заблокирован. Обратитесь к менеджеру для продления срока.</p><button className="primary" onClick={()=>nav('/employee')}>Вернуться к моим курсам</button></div>;
  const blocks=data.course.blocks, block=blocks[index];
  if(!block) return <div className="empty-card">В курсе пока нет карточек.</div>;
  async function next(){setBusy(true);try{if(!done.has(block.id)){await api(`/learning/assignments/${id}/blocks/${block.id}/complete`,{method:"POST"});setData({...data!,progress:[...data!.progress,{blockId:block.id}]})}if(index<blocks.length-1)setIndex(index+1);else if(data!.course.test)nav(`/employee/assignments/${id}/test`);else nav('/employee')}catch(e:any){setError(e.message)}finally{setBusy(false)}}
  return <div className="learning-wrap"><div className="learning-top"><button className="ghost" onClick={()=>nav('/employee')}>← Мои курсы</button><span>{index+1} из {blocks.length}</span></div><div className="learning-progress"><i style={{width:`${((index+1)/blocks.length)*100}%`}}/></div><article className="learning-card"><div className={`learning-image ${block.imageUrl?'has-image':''}`} style={block.imageUrl?{backgroundImage:`url(${block.imageUrl})`}:undefined}><span>{block.imageUrl?"":"☕"}</span></div><div className="learning-content"><div className="eyebrow">{data.course.title}</div><h1>{block.title}</h1><p>{block.content}</p></div></article><div className="learning-actions"><button className="secondary" disabled={index===0} onClick={()=>setIndex(Math.max(0,index-1))}>Назад</button><button className="primary" disabled={busy} onClick={next}>{busy?"Сохраняем…":index===blocks.length-1?"Перейти к тесту":"Далее"}</button></div></div>;
}
