import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { guidance } from '../../engine/guidance.mjs';
import type { Note, Report } from '@/lib/report';

const labels = {verify:'How to verify', meaning:'Why it matters', context:'Possible exceptions'};
export default function LocalNotes({report, update}:{report:Report; update:(next:Report)=>void}) {
  const [choice, setChoice] = useState('');
  const [focus, setFocus] = useState<Note['focus']>('verify');
  const items = report.groups.flatMap(g=>g.checks).filter(c=>c.status==='review' && guidance.has(c.id));
  const notes = (report.notes || []).filter(n=>items.some(c=>c.id===n.id));
  if (!items.length) return null;
  function explain() {
    const next = items.filter(c=>!choice || c.id===choice).map(c=>({
      id:c.id, focus, text:guidance.get(c.id)![focus]
    }));
    update({...report, notes:[...notes.filter(n=>!next.some(c=>c.id===n.id)), ...next]});
  }
  return <section className={'localNotes'+(notes.length?' hasNotes':'')} aria-label="Review guidance">
    <div className="noteIntro">
      <BookOpen/>
      <div>
        <h2>Review guide</h2>
        <p className="noprint">Choose a question to add guidance to this report. Your selections stay in this browser and appear in exports.</p>
      </div>
    </div>
    <div className="noteTools noprint">
      <select aria-label="Review item" value={choice} onChange={e=>setChoice(e.target.value)}>
        <option value="">All items to review</option>
        {items.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
      </select>
      <select aria-label="Guidance topic" value={focus} onChange={e=>setFocus(e.target.value as Note['focus'])}>
        {Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select>
      <button className="secondary" onClick={explain}>Show guidance</button>
      {notes.length > 0 && <button className="plain" onClick={()=>update({...report,notes:[]})}>Clear notes</button>}
    </div>
    {notes.length>0 && <div className="generated" aria-live="polite">
      {notes.map(n=><div key={n.id}>
        <strong>{items.find(i=>i.id===n.id)?.title} · {labels[n.focus]}</strong>
        <p>{n.text}</p>
      </div>)}
    </div>}
  </section>;
}
