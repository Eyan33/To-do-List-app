import { storage } from "../core/storage.js";
import { setState, getState } from "../core/state.js";

function createId() {
  return globalThis.crypto?.randomUUID?.() || `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function loadTasks() {
  const tasks = await storage.getTasks();
  tasks.sort((a, b) => {
    if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
  setState({ tasks });
  return tasks;
}

export async function createTask(title, values = {}) {
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) throw new Error("Enter a task name before adding it.");

  const now = new Date().toISOString();
  const task = {
    id: createId(),
    title: cleanTitle,
    notes: "",
    dueDate: "",
    priority: "none",
    projectId: "",
    completed: false,
    subtasks: [],
    createdAt: now,
    updatedAt: now,
    ...values
  };

  await storage.saveTask(task);
  setState({ tasks: [...getState().tasks, task] });
  return task;
}

export async function updateTask(id, changes) {
  const existing = await storage.getTask(id);
  if (!existing) throw new Error("That task could not be found.");

  const updated = { ...existing, ...changes, id, updatedAt: new Date().toISOString() };
  await storage.saveTask(updated);
  setState({ tasks: getState().tasks.map(task => task.id === id ? updated : task) });
  return updated;
}

export async function toggleTask(id) {
  const task = await storage.getTask(id);
  if (!task) return null;
  return updateTask(id, { completed: !task.completed });
}

export async function removeTask(id) {
  await storage.deleteTask(id);
  const current = getState();
  setState({
    tasks: current.tasks.filter(task => task.id !== id),
    selectedTaskId: current.selectedTaskId === id ? null : current.selectedTaskId
  });
}
