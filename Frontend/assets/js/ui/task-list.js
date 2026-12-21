import { getState, setState, subscribe } from "../core/state.js";
import { toggleTask } from "../modules/tasks.js";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

function visibleTasks(state) {
  const search = state.search.trim().toLowerCase();
  const tasks = state.tasks.filter(task => {
    const matchesFilter = state.filter === "all" ||
      (state.filter === "open" && !task.completed) ||
      (state.filter === "completed" && task.completed);
    const matchesSearch = !search || [task.title, task.notes].some(value => String(value || "").toLowerCase().includes(search));
    return matchesFilter && matchesSearch;
  });

  const priority = { high: 0, medium: 1, low: 2, none: 3 };
  return tasks.sort((a, b) => {
    if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
    if (state.sort === "priority") return (priority[a.priority] ?? 3) - (priority[b.priority] ?? 3) || b.createdAt.localeCompare(a.createdAt);
    if (state.sort === "created") return b.createdAt.localeCompare(a.createdAt);
    if (state.sort === "due") {
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function taskMarkup(task, selectedId) {
  const dueLabel = task.dueDate
    ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : "";
  const subtaskCount = (task.subtasks || []).length;
  return `
    <article class="task-item ${task.completed ? "is-completed" : ""} ${task.id === selectedId ? "is-selected" : ""}" data-task-id="${escapeHTML(task.id)}">
      <label class="task-item__check" aria-label="Mark task ${escapeHTML(task.title)} ${task.completed ? "open" : "complete"}">
        <input type="checkbox" data-complete-task="${escapeHTML(task.id)}" ${task.completed ? "checked" : ""}>
        <span aria-hidden="true"></span>
      </label>
      <button class="task-item__main" type="button" data-select-task="${escapeHTML(task.id)}" aria-pressed="${task.id === selectedId}">
        <span class="task-item__title">${escapeHTML(task.title)}</span>
        <span class="task-item__meta">
          ${task.priority && task.priority !== "none" ? `<span class="task-priority task-priority--${escapeHTML(task.priority)}">${escapeHTML(task.priority)} priority</span>` : ""}
          ${dueLabel ? `<span>${dueLabel}</span>` : ""}
          ${subtaskCount ? `<span>${subtaskCount} subtasks</span>` : ""}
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

  list.querySelectorAll(".task-item, .task-list__empty").forEach(node => node.remove());
  if (empty) empty.hidden = state.tasks.length > 0 || Boolean(state.search) || state.filter !== "all";

  if (!tasks.length && (state.tasks.length || state.search || state.filter !== "all")) {
    const message = document.createElement("p");
    message.className = "task-list__empty";
    message.textContent = state.search ? "No tasks match your search." : "No tasks in this filter.";
    list.append(message);
  } else {
    list.insertAdjacentHTML("beforeend", tasks.map(task => taskMarkup(task, state.selectedTaskId)).join(""));
  }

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
    if (button) document.dispatchEvent(new CustomEvent("focus:task-selected", { detail: { id: button.dataset.selectTask } }));
  });

  document.querySelectorAll("[data-task-filter]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-task-filter]").forEach(item => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      setState({ filter: button.dataset.taskFilter });
    });
  });

  subscribe(renderTaskList);
}
