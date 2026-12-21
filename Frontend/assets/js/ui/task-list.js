import { getState, subscribe } from "../core/state.js";
import { toggleTask } from "../modules/tasks.js";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

function visibleTasks(state) {
  return state.tasks.filter(task => {
    const matchesFilter = state.filter === "all" ||
      (state.filter === "open" && !task.completed) ||
      (state.filter === "completed" && task.completed);
    const matchesSearch = !state.search || task.title.toLowerCase().includes(state.search.toLowerCase());
    return matchesFilter && matchesSearch;
  });
}

function taskMarkup(task) {
  const dueLabel = task.dueDate
    ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : "";
  return `
    <article class="task-item ${task.completed ? "is-completed" : ""}" data-task-id="${escapeHTML(task.id)}">
      <label class="task-item__check" aria-label="Mark ${escapeHTML(task.title)} ${task.completed ? "open" : "complete"}">
        <input type="checkbox" data-complete-task="${escapeHTML(task.id)}" ${task.completed ? "checked" : ""}>
        <span aria-hidden="true"></span>
      </label>
      <button class="task-item__main" type="button" data-select-task="${escapeHTML(task.id)}">
        <span class="task-item__title">${escapeHTML(task.title)}</span>
        <span class="task-item__meta">
          ${task.priority && task.priority !== "none" ? `<span class="task-priority task-priority--${escapeHTML(task.priority)}">${escapeHTML(task.priority)} priority</span>` : ""}
          ${dueLabel ? `<span>${dueLabel}</span>` : ""}
        </span>
      </button>
    </article>`;
}

export function renderTaskList() {
  const list = document.querySelector("#task-list");
  if (!list) return;

  const state = getState();
  const tasks = visibleTasks(state);
  const empty = document.querySelector("#empty-state");
  if (empty) empty.hidden = state.tasks.length > 0;

  list.querySelectorAll(".task-item").forEach(node => node.remove());
  list.insertAdjacentHTML("beforeend", tasks.map(taskMarkup).join(""));

  const total = document.querySelector("#task-total");
  if (total) total.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
}

export function bindTaskList() {
  const list = document.querySelector("#task-list");
  if (!list) return;

  list.addEventListener("change", async event => {
    const checkbox = event.target.closest("[data-complete-task]");
    if (!checkbox) return;
    try {
      await toggleTask(checkbox.dataset.completeTask);
    } catch (error) {
      checkbox.checked = !checkbox.checked;
      console.error(error);
    }
  });

  list.addEventListener("click", event => {
    const button = event.target.closest("[data-select-task]");
    if (!button) return;
    document.dispatchEvent(new CustomEvent("focus:task-selected", { detail: { id: button.dataset.selectTask } }));
  });

  document.querySelectorAll("[data-task-filter]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-task-filter]").forEach(item => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      import("../core/state.js").then(({ setState }) => setState({ filter: button.dataset.taskFilter }));
    });
  });

  subscribe(renderTaskList);
}
