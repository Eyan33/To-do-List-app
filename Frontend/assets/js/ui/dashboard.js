import { getState, subscribe } from "../core/state.js";
import { toggleTask } from "../modules/tasks.js";
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const todayKey = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); };
export function renderDashboard() {
  const tasks=getState().tasks, completed=tasks.filter(t=>t.completed), open=tasks.filter(t=>!t.completed);
  const overdue=open.filter(t=>t.dueDate && t.dueDate<todayKey());
  const set=(id,value)=>{const el=document.querySelector(id);if(el)el.textContent=String(value);};
  set("#stat-total",tasks.length);set("#stat-completed",completed.length);set("#stat-open",open.length);set("#stat-overdue",overdue.length);
  const percent=tasks.length?Math.round(completed.length/tasks.length*100):0;
  set("#completion-percentage",percent+"%");
  set("#completion-summary",tasks.length?completed.length+" of "+tasks.length+" tasks completed.":"Add tasks to start tracking your progress.");
  const bar=document.querySelector("#completion-progress");
  if(bar){bar.setAttribute("aria-valuenow",String(percent));const fill=document.querySelector("#completion-progress-bar");if(fill)fill.style.width=percent+"%";}
  const upcoming=document.querySelector("#dashboard-upcoming");
  if(upcoming){const items=open.filter(t=>t.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,5);upcoming.innerHTML=items.length?items.map(t=>'<article class="dashboard-list__item"><span>'+escapeHTML(t.title)+'</span><small>'+escapeHTML(t.dueDate)+'</small></article>').join(""):'<p class="dashboard-empty">No upcoming tasks yet.</p>';}
  const recent=document.querySelector("#dashboard-completed");
  if(recent){const items=completed.slice().sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||"")).slice(0,5);recent.innerHTML=items.length?items.map(t=>'<article class="dashboard-list__item"><label><input type="checkbox" checked data-dashboard-reopen="'+escapeHTML(t.id)+'"><span class="is-completed">'+escapeHTML(t.title)+'</span></label></article>').join(""):'<p class="dashboard-empty">Completed tasks will appear here.</p>';}
}
export function bindDashboard(){subscribe(renderDashboard);document.querySelector("#dashboard-completed")?.addEventListener("change",async e=>{const input=e.target.closest("[data-dashboard-reopen]");if(input)await toggleTask(input.dataset.dashboardReopen);});document.querySelector("#dashboard-search")?.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.value.trim())location.href="../index.html#today";});renderDashboard();}