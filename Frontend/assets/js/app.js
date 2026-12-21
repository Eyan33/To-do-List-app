import { openDatabase } from "./core/database.js";
import { getState, setState } from "./core/state.js";
import { storage } from "./core/storage.js";
import { createTask, loadTasks, removeTask, updateTask } from "./modules/tasks.js";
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
  document.documentElement.dataset.theme = theme;
  const button = document.querySelector("#theme-toggle");
  if (button) button.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
}

async function initializeTheme() {
  const savedTheme = await storage.getSetting("theme").catch(() => undefined);
  const theme = savedTheme || document.documentElement.dataset.theme || "dark";
  applyTheme(theme);
  document.querySelector("#theme-toggle")?.addEventListener("click", async () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    await storage.saveSetting("theme", next);
  });
}

function bindSidebar() {
  const sidebar = document.querySelector("#sidebar");
  const button = document.querySelector("#sidebar-toggle");
  button?.addEventListener("click", () => {
    const collapsed = sidebar?.classList.toggle("is-collapsed") ?? false;
    button.setAttribute("aria-expanded", String(!collapsed));
    storage.saveSetting("sidebarCollapsed", collapsed).catch(console.error);
  });
}

function bindTodayPage() {
  const form = document.querySelector("#quick-add-form");
  const input = document.querySelector("#quick-task-input");
  form?.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await createTask(input.value);
      input.value = "";
      input.focus();
      showToast("Task added.");
    } catch (error) {
      showToast(error.message);
    }
  });

  document.querySelector("#empty-add-task-button")?.addEventListener("click", () => input?.focus());

  document.querySelector("#save-task-button")?.addEventListener("click", async () => {
    const id = getState().selectedTaskId;
    if (!id) return;
    try {
      await updateTask(id, {
        title: document.querySelector("#detail-title")?.value.trim(),
        projectId: document.querySelector("#detail-project")?.value || "",
        priority: document.querySelector("#detail-priority")?.value || "none",
        dueDate: document.querySelector("#detail-due-date")?.value || "",
        notes: document.querySelector("#detail-notes")?.value || ""
      });
      showToast("Task updated.");
    } catch (error) {
      showToast(error.message);
    }
  });

  document.querySelector("#delete-task-button")?.addEventListener("click", async () => {
    const id = getState().selectedTaskId;
    if (!id || !window.confirm("Delete this task?")) return;
    await removeTask(id);
    showToast("Task deleted.");
    showTaskDetails(null);
  });

  document.querySelector("#close-details-button")?.addEventListener("click", () => showTaskDetails(null));
  document.addEventListener("focus:task-selected", event => {
    const task = getState().tasks.find(item => item.id === event.detail.id);
    showTaskDetails(task || null);
  });

  document.querySelector("#global-search")?.addEventListener("input", event => setState({ search: event.target.value }));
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
  document.querySelector("#detail-project").value = task.projectId || "";
  document.querySelector("#detail-priority").value = task.priority || "none";
  document.querySelector("#detail-due-date").value = task.dueDate || "";
  document.querySelector("#detail-notes").value = task.notes || "";
  const subtasks = document.querySelector("#subtask-list");
  const items = task.subtasks || [];
  document.querySelector("#subtask-count").textContent = String(items.length);
  subtasks.innerHTML = items.length
    ? items.map(item => `<p>${String(item.title).replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[char])}</p>`).join("")
    : '<p class="upcoming-empty">No subtasks yet.</p>';
}

async function initialize() {
  try {
    await openDatabase();
    await initializeTheme();
    bindSidebar();

    if (document.querySelector("#task-list")) {
      bindTaskList();
      bindTodayPage();
      await loadTasks();
      renderTaskList();
      const collapsed = await storage.getSetting("sidebarCollapsed");
      if (collapsed) document.querySelector("#sidebar")?.classList.add("is-collapsed");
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
