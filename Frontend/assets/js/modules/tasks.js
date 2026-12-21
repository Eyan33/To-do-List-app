import { storage } from "../core/storage.js";
import { setState, getState } from "../core/state.js";

function createId() {
  return globalThis.crypto?.randomUUID?.() || `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function loadTasks() {
  const tasks = await storage.getTasks();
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
    notes: String(values.notes || ""),
    dueDate: String(values.dueDate || ""),
    priority: ["none", "low", "medium", "high"].includes(values.priority) ? values.priority : "none",
    projectId: String(values.projectId || ""),
    completed: false,
    subtasks: [],
    createdAt: now,
    updatedAt: now
  };

  await storage.saveTask(task);
  setState({ tasks: [...getState().tasks, task] });
  return task;
}

export async function updateTask(id, changes) {
  const existing = await storage.getTask(id);
  if (!existing) throw new Error("That task could not be found.");

  const allowed = {};
  if (changes.title !== undefined) {
    const title = String(changes.title).trim();
    if (!title) throw new Error("Task name cannot be empty.");
    allowed.title = title;
  }
  if (changes.notes !== undefined) allowed.notes = String(changes.notes);
  if (changes.dueDate !== undefined) allowed.dueDate = String(changes.dueDate);
  if (changes.projectId !== undefined) allowed.projectId = String(changes.projectId);
  if (changes.priority !== undefined) {
    if (!["none", "low", "medium", "high"].includes(changes.priority)) throw new Error("Choose a valid priority.");
    allowed.priority = changes.priority;
  }
  if (changes.completed !== undefined) allowed.completed = Boolean(changes.completed);
  if (changes.subtasks !== undefined) allowed.subtasks = Array.isArray(changes.subtasks) ? changes.subtasks : existing.subtasks;

  const updated = { ...existing, ...allowed, id, updatedAt: new Date().toISOString() };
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
