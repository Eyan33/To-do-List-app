import { openDatabase } from "./core/database.js";
import { getState, setState } from "./core/state.js";
import { storage } from "./core/storage.js";
import { createTask, loadTasks, removeTask, updateTask } from "./modules/tasks.js";
import { addSubtask, removeSubtask, toggleSubtask } from "./modules/subtasks.js";
import { bindTaskList, renderTaskList } from "./ui/task-list.js";
import { bindUpcoming } from "./ui/upcoming.js";

function showToast(message) {
  const region = document.querySelector("#toast-region");
  if (!region) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  region.append(toast);
  window.setTimeout(() => toast.remove(), 3200);
}

function applyTheme(theme) {
  const resolved = theme === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : theme;
  document.documentElement.dataset.theme = resolved;
  const button = document.querySelector("#theme-toggle");
  if (button) button.setAttribute("aria-label", resolved === "dark" ? "Switch to light theme" : "Switch to dark theme");
}

async function initializeTheme() {
  const savedTheme = await storage.getSetting("theme").catch(() => undefined);
  applyTheme(savedTheme || document.documentElement.dataset.theme || "dark");
  document.querySelector("#theme-toggle")?.addEventListener("click", async () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try { await storage.saveSetting("theme", next); } catch (error) { showToast("Theme could not be saved."); }
  });
}

function bindSidebar() {
  const sidebar = document.querySelector("#sidebar");
  const button = document.querySelector("#sidebar-toggle");
  button?.addEventListener("click", () => {
    const collapsed = sidebar?.classList.toggle("is-collapsed") ?? false;
    button.setAttribute("aria-expanded", String(!collapsed));
    storage.saveSetting("sidebarCollapsed", collapsed).catch(() => showToast("Sidebar preference could not be saved."));
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[character]);
}

function renderProjectOptions(selectedId = "") {
  const select = document.querySelector("#detail-project");
  if (!select) return;
  const projects = getState().projects;
  select.innerHTML = '<option value="">No project</option>' + projects.map(project =>
    `<option value="${escapeHTML(project.id)}">${escapeHTML(project.name)}</option>`
  ).join("");
  select.value = selectedId || "";
}

function renderSubtasks(task) {
  const list = document.querySelector("#subtask-list");
  const count = document.querySelector("#subtask-count");
  if (!list || !count) return;
  const items = task.subtasks || [];
  count.textContent = String(items.length);
  list.innerHTML = items.length ? items.map(item => `
    <div class="subtask-row">
      <label>
        <input type="checkbox" data-subtask-toggle="${escapeHTML(item.id)}" ${item.completed ? "checked" : ""}>
        <span class="${item.completed ? "is-completed" : ""}">${escapeHTML(item.title)}</span>
      </label>
      <button type="button" data-subtask-delete="${escapeHTML(item.id)}" aria-label="Delete subtask">×</button>
    </div>`).join("") : '<p class="upcoming-empty">No subtasks yet.</p>';
}

function showTaskDetails(task) {
  const empty = document.querySelector("#details-empty-state");
  const panel = document.querySelector("#task-details");
  if (!empty || !panel) return;
  setState({ selectedTaskId: task?.id || null });
  empty.hidden = Boolean(task);
  panel.classList.toggle("is-hidden", !task);
  if (!task) return;

  document.querySelector("#detail-title").value = task.title;
  renderProjectOptions(task.projectId);
  document.querySelector("#detail-priority").value = task.priority || "none";
  document.querySelector("#detail-due-date").value = task.dueDate || "";
  document.querySelector("#detail-notes").value = task.notes || "";
  renderSubtasks(task);
}

function bindTodayPage() {
  const form = document.querySelector("#quick-add-form");
  const input = document.querySelector("#quick-task-input");

  form?.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const task = await createTask(input.value);
      input.value = "";
      showTaskDetails(task);
      input.focus();
      showToast("Task added.");
    } catch (error) { showToast(error.message); }
  });

  document.querySelector("#add-task-button")?.addEventListener("click", () => input?.focus());
  document.querySelector("#empty-add-task-button")?.addEventListener("click", () => input?.focus());

  document.querySelector("#save-task-button")?.addEventListener("click", async () => {
    const id = getState().selectedTaskId;
    if (!id) return;
    try {
      const task = await updateTask(id, {
        title: document.querySelector("#detail-title").value,
        projectId: document.querySelector("#detail-project").value,
        priority: document.querySelector("#detail-priority").value,
        dueDate: document.querySelector("#detail-due-date").value,
        notes: document.querySelector("#detail-notes").value
      });
      showTaskDetails(task);
      showToast("Task updated.");
    } catch (error) { showToast(error.message); }
  });

  document.querySelector("#delete-task-button")?.addEventListener("click", async () => {
    const id = getState().selectedTaskId;
    if (!id || !window.confirm("Delete this task? This cannot be undone.")) return;
    try {
      await removeTask(id);
      showTaskDetails(null);
      showToast("Task deleted.");
    } catch (error) { showToast(error.message); }
  });

  document.querySelector("#close-details-button")?.addEventListener("click", () => showTaskDetails(null));
  document.addEventListener("focus:task-selected", event => {
    const task = getState().tasks.find(item => item.id === event.detail.id);
    showTaskDetails(task || null);
  });

  document.querySelector("#subtask-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const input = document.querySelector("#subtask-input");
    const id = getState().selectedTaskId;
    if (!id) return;
    try {
      await addSubtask(id, input.value);
      input.value = "";
      renderSubtasks(getState().tasks.find(task => task.id === id));
      showToast("Subtask added.");
    } catch (error) { showToast(error.message); }
  });

  document.querySelector("#subtask-list")?.addEventListener("change", async event => {
    const checkbox = event.target.closest("[data-subtask-toggle]");
    if (!checkbox) return;
    try {
      const id = getState().selectedTaskId;
      await toggleSubtask(id, checkbox.dataset.subtaskToggle);
      renderSubtasks(getState().tasks.find(task => task.id === id));
    } catch (error) { showToast(error.message); }
  });

  document.querySelector("#subtask-list")?.addEventListener("click", async event => {
    const button = event.target.closest("[data-subtask-delete]");
    if (!button) return;
    try {
      const id = getState().selectedTaskId;
      await removeSubtask(id, button.dataset.subtaskDelete);
      renderSubtasks(getState().tasks.find(task => task.id === id));
      showToast("Subtask deleted.");
    } catch (error) { showToast(error.message); }
  });

  document.querySelector("#global-search")?.addEventListener("input", event => setState({ search: event.target.value }));
  document.querySelector("#sort-tasks-button")?.addEventListener("click", async event => {
    const modes = ["due", "priority", "created"];
    const current = getState().sort || "due";
    const next = modes[(modes.indexOf(current) + 1) % modes.length];
    setState({ sort: next });
    event.currentTarget.title = `Sorted by ${next}. Click to change.`;
    event.currentTarget.setAttribute("aria-label", `Sort tasks; current order: ${next}`);
    try { await storage.saveSetting("taskSort", next); } catch (error) { showToast("Sort preference could not be saved."); }
    showToast(`Tasks sorted by ${next === "created" ? "creation date" : next}.`);
  });

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      document.querySelector("#global-search")?.focus();
    }
    if (event.key === "Escape" && getState().selectedTaskId) showTaskDetails(null);
  });
}

async function initializeProjects() {
  const projects = await storage.getProjects();
  setState({ projects });
  renderProjectOptions();
}

function bindProjectDialog() {
  const dialog = document.querySelector("#project-dialog");
  const form = document.querySelector("#project-form");
  if (!dialog || !form) return;

  document.querySelectorAll("[data-close-dialog]").forEach(button => button.addEventListener("click", () => dialog.close()));
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const nameInput = document.querySelector("#project-name");
    const name = nameInput.value.trim();
    if (!name) return;
    try {
      const project = { id: globalThis.crypto?.randomUUID?.() || `project-${Date.now()}`, name, createdAt: new Date().toISOString() };
      await storage.saveProject(project);
      setState({ projects: [...getState().projects, project] });
      renderProjectOptions(getState().selectedTaskId ? getState().tasks.find(task => task.id === getState().selectedTaskId)?.projectId : "");
      form.reset();
      dialog.close();
      showToast("Project created.");
    } catch (error) { showToast("Project could not be saved."); }
  });
}

async function initialize() {
  try {
    await openDatabase();
    await initializeTheme();
    bindSidebar();
    await initializeProjects();

    if (document.querySelector("#task-list")) {
      bindTaskList();
      bindTodayPage();
      bindProjectDialog();
      await loadTasks();
      renderTaskList();
      const savedSort = await storage.getSetting("taskSort");
      if (savedSort) setState({ sort: savedSort });
      const collapsed = await storage.getSetting("sidebarCollapsed");
      if (collapsed) {
        document.querySelector("#sidebar")?.classList.add("is-collapsed");
        document.querySelector("#sidebar-toggle")?.setAttribute("aria-expanded", "false");
      }
    } else {
      await loadTasks();
      if (document.querySelector("#upcoming-overdue-list")) bindUpcoming();
      document.dispatchEvent(new CustomEvent("focus:tasks-loaded"));
    }

    const status = document.querySelector("#storage-status");
    if (status) status.querySelector("span:last-child").textContent = "Offline storage ready";
    setState({ initialized: true });
  } catch (error) {
    console.error("Focus initialization failed:", error);
    const status = document.querySelector("#storage-status");
    if (status) status.querySelector("span:last-child").textContent = "Storage unavailable";
    showToast(error.message || "Could not start offline storage.");
  }
}

initialize();
