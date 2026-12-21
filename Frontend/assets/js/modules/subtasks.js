import { getState } from "../core/state.js";
import { updateTask } from "./tasks.js";

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `subtask-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function addSubtask(taskId, title) {
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) throw new Error("Enter a subtask name.");
  const task = getState().tasks.find(item => item.id === taskId);
  if (!task) throw new Error("Select a task first.");
  const subtasks = [...(task.subtasks || []), { id: makeId(), title: cleanTitle, completed: false }];
  return updateTask(taskId, { subtasks });
}

export async function toggleSubtask(taskId, subtaskId) {
  const task = getState().tasks.find(item => item.id === taskId);
  if (!task) throw new Error("Task not found.");
  const subtasks = (task.subtasks || []).map(item => item.id === subtaskId ? { ...item, completed: !item.completed } : item);
  return updateTask(taskId, { subtasks });
}

export async function removeSubtask(taskId, subtaskId) {
  const task = getState().tasks.find(item => item.id === taskId);
  if (!task) throw new Error("Task not found.");
  return updateTask(taskId, { subtasks: (task.subtasks || []).filter(item => item.id !== subtaskId) });
}
