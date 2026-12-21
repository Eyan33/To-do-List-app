const listeners = new Set();

const state = {
  tasks: [],
  projects: [],
  filter: "all",
  search: "",
  selectedTaskId: null,
  initialized: false
};

export function getState() {
  return { ...state, tasks: [...state.tasks], projects: [...state.projects] };
}

export function setState(patch) {
  Object.assign(state, patch);
  const snapshot = getState();
  listeners.forEach(listener => listener(snapshot));
  return snapshot;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
