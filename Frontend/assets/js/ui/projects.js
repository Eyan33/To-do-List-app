import { getState, setState, subscribe } from "../core/state.js";
import { storage } from "../core/storage.js";
import { updateTask } from "../modules/tasks.js";
const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let query="",sort="name",editingId=null;
function metrics(project){const tasks=getState().tasks.filter(t=>t.projectId===project.id);const done=tasks.filter(t=>t.completed).length;return {total:tasks.length,done,percent:tasks.length?Math.round(done/tasks.length*100):0};}
export function renderProjects(){
 const grid=document.querySelector("#projects-grid"),empty=document.querySelector("#projects-empty");if(!grid)return;
 let projects=getState().projects.filter(p=>p.name.toLowerCase().includes(query));
 projects=projects.slice().sort((a,b)=>sort==="created"?(b.createdAt||"").localeCompare(a.createdAt||""):sort==="progress"?metrics(b).percent-metrics(a).percent:a.name.localeCompare(b.name));
 const inbox=getState().tasks.filter(t=>!t.projectId),inboxDone=inbox.filter(t=>t.completed).length,inboxPct=inbox.length?Math.round(inboxDone/inbox.length*100):0;
 const inboxHTML='<article class="project-card project-card--inbox"><div class="project-card__top"><span class="project-card__icon" aria-hidden="true">▣</span><span class="badge badge--info">Default</span></div><h3>Inbox</h3><p>Tasks that have not been assigned to a project.</p><div class="project-card__meta"><span>'+inbox.length+' tasks</span><span>'+inboxPct+'% complete</span></div><div class="progress-track" role="progressbar" aria-label="Inbox completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+inboxPct+'"><span style="width:'+inboxPct+'%"></span></div><a class="project-card__link" href="../index.html#today">View tasks →</a></article>';
 grid.innerHTML=inboxHTML+projects.map(p=>{const m=metrics(p);return '<article class="project-card" data-project-id="'+esc(p.id)+'"><div class="project-card__top"><span class="project-card__icon" aria-hidden="true">◇</span><div><button type="button" class="project-card__action" data-project-edit="'+esc(p.id)+'" aria-label="Edit '+esc(p.name)+'">Edit</button> <button type="button" class="project-card__action" data-project-delete="'+esc(p.id)+'" aria-label="Delete '+esc(p.name)+'">×</button></div></div><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||"Project tasks and progress.")+'</p><div class="project-card__meta"><span>'+m.total+' tasks</span><span>'+m.percent+'% complete</span></div><div class="progress-track" role="progressbar" aria-label="'+esc(p.name)+' completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+m.percent+'"><span style="width:'+m.percent+'%"></span></div><a class="project-card__link" href="../index.html#today" data-project-open="'+esc(p.id)+'">View tasks →</a></article>';}).join("");
 if(empty)empty.classList.toggle("is-hidden",projects.length>0);
}
function openDialog(project=null){const dialog=document.querySelector("#project-dialog"),form=document.querySelector("#project-form");if(!dialog||!form)return;editingId=project?.id||null;document.querySelector("#project-dialog-title").textContent=project?"Edit project":"Create project";document.querySelector("#project-name").value=project?.name||"";const desc=document.querySelector("#project-description");if(desc)desc.value=project?.description||"";const submit=form.querySelector('[type="submit"]');if(submit)submit.textContent=project?"Save changes":"Create project";dialog.showModal();document.querySelector("#project-name").focus();}
export function bindProjects(){
 document.querySelector("#projects-create-button")?.addEventListener("click",()=>openDialog());
 document.querySelector("#projects-empty-create")?.addEventListener("click",()=>openDialog());
 document.querySelector("#project-filter")?.addEventListener("input",e=>{query=e.target.value.toLowerCase();renderProjects();});
 document.querySelector("#projects-search")?.addEventListener("input",e=>{query=e.target.value.toLowerCase();const f=document.querySelector("#project-filter");if(f)f.value=e.target.value;renderProjects();});
 document.querySelector("#projects-sort")?.addEventListener("change",e=>{sort=e.target.value;renderProjects();});
 document.querySelector("#projects-grid")?.addEventListener("click",async e=>{
  const edit=e.target.closest("[data-project-edit]");if(edit){const p=getState().projects.find(x=>x.id===edit.dataset.projectEdit);if(p)openDialog(p);return;}
  const del=e.target.closest("[data-project-delete]");if(del){const p=getState().projects.find(x=>x.id===del.dataset.projectDelete);if(!p||!confirm('Delete project "'+p.name+'"? Its tasks will move to Inbox.'))return;try{for(const task of getState().tasks.filter(t=>t.projectId===p.id))await updateTask(task.id,{projectId:""});await storage.deleteProject(p.id);setState({projects:getState().projects.filter(x=>x.id!==p.id)});}catch(err){alert(err.message||"Could not delete project.");}}
 });
 const dialog=document.querySelector("#project-dialog"),form=document.querySelector("#project-form");
 document.querySelectorAll("[data-close-dialog]").forEach(b=>b.addEventListener("click",()=>dialog?.close()));
 form?.addEventListener("submit",async e=>{e.preventDefault();const name=document.querySelector("#project-name").value.trim();const description=document.querySelector("#project-description")?.value.trim()||"";if(!name)return;try{const project={id:editingId||globalThis.crypto?.randomUUID?.()||"project-"+Date.now(),name,description,createdAt:editingId?(getState().projects.find(p=>p.id===editingId)?.createdAt||new Date().toISOString()):new Date().toISOString()};await storage.saveProject(project);setState({projects:editingId?getState().projects.map(p=>p.id===editingId?project:p):[...getState().projects,project]});dialog.close();form.reset();editingId=null;}catch(err){alert(err.message||"Project could not be saved.");}});
 subscribe(renderProjects);renderProjects();
}