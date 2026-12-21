import { getState, subscribe } from "../core/state.js";

const dateKey = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

function taskCard(task) {
  const due = new Date(`${task.dueDate}T00:00:00`);
  const dateLabel = due.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `<article class="upcoming-task">
    <label class="upcoming-task__check" aria-label="Task completion">
      <input type="checkbox" data-upcoming-complete="${escapeHTML(task.id)}" ${task.completed ? "checked" : ""}>
      <span aria-hidden="true"></span>
    </label>
    <div class="upcoming-task__content">
      <strong>${escapeHTML(task.title)}</strong>
      <span>${task.priority !== "none" ? `${escapeHTML(task.priority)} priority · ` : ""}${dateLabel}</span>
    </div>
  </article>`;
}

function renderGroup(id, tasks, emptyText) {
  const target = document.querySelector(id);
  if (!target) return;
  target.innerHTML = tasks.length ? tasks.map(taskCard).join("") : `<p class="upcoming-empty">${emptyText}</p>`;
}

export function renderUpcoming() {
  const tasks = getState().tasks.filter(task => !task.completed && task.dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const todayKey = dateKey(today);
  const tomorrowKey = dateKey(tomorrow);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const overdue = tasks.filter(task => task.dueDate < todayKey);
  const dueToday = tasks.filter(task => task.dueDate === todayKey);
  const dueTomorrow = tasks.filter(task => task.dueDate === tomorrowKey);
  const later = tasks.filter(task => task.dueDate > tomorrowKey);
  const nextWeek = tasks.filter(task => task.dueDate >= todayKey && task.dueDate <= dateKey(weekEnd));

  document.querySelector("#upcoming-overdue-count").textContent = String(overdue.length);
  document.querySelector("#upcoming-today-count").textContent = String(dueToday.length);
  document.querySelector("#upcoming-week-count").textContent = String(nextWeek.length);

  renderGroup("#upcoming-overdue-list", overdue, "No overdue tasks.");
  renderGroup("#upcoming-today-list", dueToday, "No tasks due today.");
  renderGroup("#upcoming-tomorrow-list", dueTomorrow, "Nothing scheduled for tomorrow.");
  renderGroup("#upcoming-later-list", later, "No later tasks scheduled.");
}

export function bindUpcoming() {
  subscribe(renderUpcoming);
  document.addEventListener("focus:tasks-loaded", renderUpcoming);
  document.querySelectorAll(".upcoming-task-list").forEach(list => {
    list.addEventListener("change", async event => {
      const input = event.target.closest("[data-upcoming-complete]");
      if (!input) return;
      const { toggleTask } = await import("../modules/tasks.js");
      await toggleTask(input.dataset.upcomingComplete);
    });
  });
  document.querySelector("#upcoming-search")?.addEventListener("input", event => {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll(".upcoming-task").forEach(card => {
      card.hidden = !card.textContent.toLowerCase().includes(query);
    });
  });
}
