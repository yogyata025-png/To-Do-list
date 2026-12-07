const STORAGE_KEY = "todo-tasks";
let tasks = [];
let nextId = 1;
let currentFilter = "all";
let savedTasksAreInvalid = false;

function isValidTaskList(value) {
  return Array.isArray(value) &&
    value.every(task =>
      task !== null &&
      Number.isInteger(task.id) &&
      typeof task.text === "string" &&
      typeof task.done === "boolean" &&
      typeof task.priority === "string"
    ) &&
    new Set(value.map(task => task.id)).size === value.length;
}

function loadtasks() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved === null) {
    return [];
  }

  try {
    const parsed = JSON.parse(saved);

    if (!isValidTaskList(parsed)) {
      savedTasksAreInvalid = true;
      console.error("Saved tasks have an invalid format. The stored data was left unchanged.");
      return [];
    }

    return parsed;
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    savedTasksAreInvalid = true;
    console.error("Saved tasks contain invalid JSON. The stored data was left unchanged.", error);
    return [];
  }
}

function savetasks(updatedTasks) {
  if (savedTasksAreInvalid) {
    throw new Error("Tasks were not saved because the existing saved data is invalid. Fix or remove it from localStorage first.");
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTasks));
}

function addtask(text) {
  if (typeof text !== "string" || text.trim() === "") {
    return null;
  } else {
    const task = {
      id: nextId,
      text: text.trim(),
      done: false,
      priority: "medium"
    };
    const updatedTasks = [...tasks, task];

    savetasks(updatedTasks);
    tasks = updatedTasks;
    nextId += 1;
    render();
    return task;
  }
}

function viewtasks(filter = "all") {
  // filter() returns a new array containing only tasks for the selected view.
  if (filter === "all") {
    return tasks.filter(() => true);
  } else if (filter === "active") {
    return tasks.filter(task => !task.done);
  } else if (filter === "done") {
    return tasks.filter(task => task.done);
  } else {
    throw new Error('Filter must be "all", "active", or "done".');
  }
}

function toggletask(id) {
  // find() locates the task to update.
  const task = tasks.find(task => task.id === id);

  if (task) {
    const updatedTask = { ...task, done: !task.done };
    const updatedTasks = tasks.map(item => item.id === id ? updatedTask : item);

    savetasks(updatedTasks);
    tasks = updatedTasks;
    render();
    return updatedTask;
  } else {
    return false;
  }
}

function deletetask(id) {
  // filter() keeps every task except the one being deleted.
  const updatedTasks = tasks.filter(task => task.id !== id);

  if (updatedTasks.length < tasks.length) {
    savetasks(updatedTasks);
    tasks = updatedTasks;
    render();
    return true;
  } else {
    return false;
  }
}

function countremaioning() {
  // reduce() accumulates the number of tasks that are not done.
  return tasks.reduce((count, task) => {
    if (!task.done) {
      return count + 1;
    } else {
      return count;
    }
  }, 0);
}

function buildlist(filter = currentFilter) {
  // map() creates a list item element for each task in the selected view.
  return viewtasks(filter).map(task => {
    const item = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const description = document.createElement("span");
    const deleteButton = document.createElement("button");

    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => toggletask(task.id));
    description.textContent = `${task.text} (${task.priority})`;
    label.append(checkbox, description);

    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deletetask(task.id));

    item.append(label, deleteButton);
    return item;
  });
}

function render() {
  const list = document.getElementById("list");
  const count = document.getElementById("count");

  if (!list || !count) {
    throw new Error('The page must contain elements with id="list" and id="count".');
  }

  list.replaceChildren(...buildlist());
  count.textContent = `${countremaioning()} tasks remaining`;
}

tasks = loadtasks();
nextId = tasks.reduce((highestId, task) => Math.max(highestId, task.id), 0) + 1;
render();

const form = document.querySelector("form");
const taskInput = document.getElementById("task");

if (!form || !taskInput) {
  throw new Error("The page must contain a task form and an input with id=\"task\".");
}

form.addEventListener("submit", event => {
  event.preventDefault();

  if (addtask(taskInput.value) !== null) {
    taskInput.value = "";
  }
});

document.querySelectorAll('nav[aria-label="Filter tasks"] button').forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.textContent.trim().toLowerCase();
    render();
  });
});
