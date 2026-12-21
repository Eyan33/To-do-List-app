import { getAllRecords, getRecord, putRecord, deleteRecord } from "./database.js";

export const storage = {
  getTasks: () => getAllRecords("tasks"),
  getProjects: () => getAllRecords("projects"),
  getTask: id => getRecord("tasks", id),
  saveTask: task => putRecord("tasks", task),
  deleteTask: id => deleteRecord("tasks", id),
  saveProject: project => putRecord("projects", project),
  deleteProject: id => deleteRecord("projects", id),
  getSetting: async key => {
    const record = await getRecord("settings", key);
    return record ? record.value : undefined;
  },
  saveSetting: (key, value) => putRecord("settings", { key, value })
};
