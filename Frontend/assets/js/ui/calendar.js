import { getState, subscribe } from "../core/state.js";
import { toggleTask } from "../modules/tasks.js";

let cursor = new Date();
let selectedDate = new Date();
let view = "month";
let weekStartsMonday = true;
let query = "";

const key = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
const fromKey = value => new Date(value + "T00:00:00");
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sameDay = (a,b) => key(a) === key(b);

function visibleTasks() {
  const q = query.trim().toLowerCase();
  return getState().tasks.filter(task => !q || [task.title,task.notes].some(v => String(v||"").toLowerCase().includes(q)));
}
function renderAgenda() {
  const date = key(selectedDate);
  const tasks = visibleTasks().filter(task => task.dueDate === date);
  const label = document.querySelector("#agenda-date");
  const list = document.querySelector("#calendar-agenda-list");
  if (label) label.textContent = selectedDate.toLocaleDateString(undefined,{weekday:"long",year:"numeric",month:"long",day:"numeric"});
  if (!list) return;
  list.innerHTML = tasks.length ? tasks.map(task => '<article class="dashboard-list__item"><label><input type="checkbox" data-calendar-complete="' + escapeHTML(task.id) + '" ' + (task.completed ? "checked" : "") + '><span class="' + (task.completed ? "is-completed" : "") + '">' + escapeHTML(task.title) + '</span></label><small>' + escapeHTML(task.priority || "none") + ' priority</small></article>').join("") : '<p class="dashboard-empty">No tasks due on this date.</p>';
}
function renderCalendar() {
  const grid = document.querySelector("#calendar-grid");
  const label = document.querySelector("#calendar-month-label");
  if (!grid) return;
  const tasks = visibleTasks();
  const year = cursor.getFullYear(), month = cursor.getMonth();
  if (label) label.textContent = cursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});
  const first = new Date(year,month,1);
  const offset = weekStartsMonday ? (first.getDay()+6)%7 : first.getDay();
  const start = new Date(year,month,1-offset);
  const count = view === "month" ? 42 : 7;
  const base = view === "week" ? new Date(selectedDate) : start;
  if (view === "week") base.setDate(base.getDate() - (weekStartsMonday ? (base.getDay()+6)%7 : base.getDay()));
  const startDate = view === "week" ? base : start;
  const html = [];
  for (let i=0;i<count;i++) {
    const date = new Date(startDate); date.setDate(startDate.getDate()+i);
    const dateKey = key(date);
    const dayTasks = tasks.filter(task => task.dueDate === dateKey);
    const outside = date.getMonth() !== month && view === "month";
    html.push('<button type="button" class="calendar-day' + (outside ? ' is-outside' : '') + (sameDay(date,selectedDate) ? ' is-selected' : '') + (sameDay(date,new Date()) ? ' is-today' : '') + '" data-calendar-date="' + dateKey + '" role="gridcell" aria-label="' + date.toLocaleDateString() + ', ' + dayTasks.length + ' tasks"><span class="calendar-day__number">' + date.getDate() + '</span><span class="calendar-day__tasks">' + dayTasks.slice(0,3).map(t => '<i class="calendar-day__dot' + (t.completed ? ' is-completed' : '') + '" title="' + escapeHTML(t.title) + '"></i>').join("") + (dayTasks.length>3 ? '<small>+'+(dayTasks.length-3)+'</small>' : '') + '</span></button>');
  }
  grid.innerHTML = html.join("");
  grid.classList.toggle("is-week-view",view === "week");
  renderAgenda();
}
export function bindCalendar(options = {}) {
  weekStartsMonday = options.weekStartsMonday !== false;
  document.querySelector("#calendar-previous")?.addEventListener("click",() => { if(view==="month") cursor.setMonth(cursor.getMonth()-1); else cursor.setDate(cursor.getDate()-7); renderCalendar(); });
  document.querySelector("#calendar-next")?.addEventListener("click",() => { if(view==="month") cursor.setMonth(cursor.getMonth()+1); else cursor.setDate(cursor.getDate()+7); renderCalendar(); });
  document.querySelector("#calendar-today-button")?.addEventListener("click",() => { cursor=new Date(); selectedDate=new Date(); renderCalendar(); });
  document.querySelectorAll("[data-calendar-view]").forEach(button => button.addEventListener("click",() => {
    view=button.dataset.calendarView;
    document.querySelectorAll("[data-calendar-view]").forEach(item => { const active=item===button; item.classList.toggle("is-active",active); item.setAttribute("aria-pressed",String(active)); });
    renderCalendar();
  }));
  document.querySelector("#calendar-grid")?.addEventListener("click",event => {
    const button=event.target.closest("[data-calendar-date]");
    if(!button) return;
    selectedDate=fromKey(button.dataset.calendarDate);
    if(view==="week") cursor=new Date(selectedDate);
    renderCalendar();
  });
  document.querySelector("#calendar-agenda-list")?.addEventListener("change",async event => {
    const input=event.target.closest("[data-calendar-complete]");
    if(input) await toggleTask(input.dataset.calendarComplete);
  });
  document.querySelector("#calendar-search")?.addEventListener("input",event => { query=event.target.value; renderCalendar(); });
  subscribe(renderCalendar);
  renderCalendar();
}