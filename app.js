const STORAGE_KEY = "somnior_tasks_v1";

const DEFAULT_TASKS = [
  {
    id: "t1",
    title: "Venture Activity",
    priority: "high",
    dueDate: "2026-11-15",
    done: false,
    steps: [
      { id: "s1", text: "Review problem statement & survey data", done: true },
      { id: "s2", text: "Draft slides for financial projections", done: false },
      { id: "s3", text: "Rehearse pitch with team", done: false }
    ]
  },
  {
    id: "t2",
    title: "Study for Quiz",
    priority: "medium",
    dueDate: "2026-11-21",
    done: false,
    steps: []
  },
  {
    id: "t3",
    title: "Data Struct Activity",
    priority: "low",
    dueDate: "2026-11-25",
    done: false,
    steps: []
  }
];

let tasks = loadTasks();
let activeFilter = "all";

const taskListEl = document.getElementById("taskList");
const taskCounterEl = document.getElementById("taskCounter");
const progressPercentEl = document.getElementById("progressPercent");
const progressFillEl = document.getElementById("progressFill");
const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskPriorityInput = document.getElementById("taskPriority");
const taskDueInput = document.getElementById("taskDue");
const resetDemoBtn = document.getElementById("resetDemoBtn");
const tabButtons = document.querySelectorAll(".tab-btn");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

// Set default date in form to tomorrow
const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
if (taskDueInput) taskDueInput.value = tomorrow;

// Mobile nav toggle
if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_TASKS);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : structuredClone(DEFAULT_TASKS);
  } catch {
    return structuredClone(DEFAULT_TASKS);
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatDueDate(isoDate) {
  if (!isoDate) return "No due date";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function generateStepsForTask(title) {
  const clean = title.trim();
  return [
    { id: `${Date.now()}-1`, text: `Outline requirements for "${clean}"`, done: false },
    { id: `${Date.now()}-2`, text: `Complete first 25-min study block`, done: false },
    { id: `${Date.now()}-3`, text: `Review & submit before deadline`, done: false }
  ];
}

function getFilteredTasks() {
  const priorityRank = { high: 0, medium: 1, low: 2 };
  const sorted = [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    return priorityRank[a.priority] - priorityRank[b.priority];
  });

  if (activeFilter === "high") {
    return sorted.filter((t) => t.priority === "high" && !t.done);
  }
  if (activeFilter === "upcoming") {
    return sorted.filter((t) => !t.done);
  }
  if (activeFilter === "completed") {
    return sorted.filter((t) => t.done);
  }
  return sorted;
}

function updateProgress() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.done).length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  taskCounterEl.textContent = `${total} ${total === 1 ? "task" : "tasks"}`;
  progressPercentEl.textContent = `${pct}%`;
  progressFillEl.style.width = `${pct}%`;
}

function renderTasks() {
  updateProgress();
  const visible = getFilteredTasks();

  if (visible.length === 0) {
    taskListEl.innerHTML = `<div class="empty-state">No tasks in this view. Add one on the left!</div>`;
    return;
  }

  taskListEl.innerHTML = visible
    .map((task) => {
      const badgeClass = `badge-${task.priority}`;
      const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
      const stepsHtml =
        task.steps && task.steps.length > 0
          ? `<div class="subtask-list">
              ${task.steps
                .map(
                  (step) => `
                <label class="subtask-item ${step.done ? "done" : ""}">
                  <input type="checkbox" data-action="toggle-step" data-task-id="${task.id}" data-step-id="${step.id}" ${step.done ? "checked" : ""} />
                  <span>${escapeHtml(step.text)}</span>
                </label>`
                )
                .join("")}
            </div>`
          : "";

      return `
        <div class="task-card ${task.done ? "done" : ""}">
          <div class="task-main">
            <input class="task-check" type="checkbox" data-action="toggle-task" data-task-id="${task.id}" ${task.done ? "checked" : ""} />
            <div class="task-body">
              <div class="task-title">${escapeHtml(task.title)}</div>
              <div class="task-meta">
                <span class="badge ${badgeClass}">${priorityLabel}</span>
                <span>Due: ${formatDueDate(task.dueDate)}</span>
              </div>
              <div class="task-actions">
                ${
                  !task.steps || task.steps.length === 0
                    ? `<button type="button" class="mini-btn" data-action="break-steps" data-task-id="${task.id}">Break Into Steps</button>`
                    : ""
                }
                <button type="button" class="mini-btn mini-btn-danger" data-action="delete-task" data-task-id="${task.id}">Delete</button>
              </div>
              ${stepsHtml}
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Event Listeners
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = taskTitleInput.value.trim();
  if (!title) return;

  tasks.unshift({
    id: `t-${Date.now()}`,
    title,
    priority: taskPriorityInput.value,
    dueDate: taskDueInput.value || tomorrow,
    done: false,
    steps: []
  });

  saveTasks();
  renderTasks();
  taskTitleInput.value = "";
});

resetDemoBtn.addEventListener("click", () => {
  tasks = structuredClone(DEFAULT_TASKS);
  saveTasks();
  renderTasks();
});

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderTasks();
  });
});

taskListEl.addEventListener("click", (e) => {
  const target = e.target;
  const action = target.dataset.action;
  const taskId = target.dataset.taskId;
  if (!action || !taskId) return;

  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;

  if (action === "toggle-task") {
    task.done = target.checked;
  } else if (action === "break-steps") {
    task.steps = generateStepsForTask(task.title);
  } else if (action === "delete-task") {
    tasks = tasks.filter((t) => t.id !== taskId);
  } else if (action === "toggle-step") {
    const stepId = target.dataset.stepId;
    const step = task.steps.find((s) => s.id === stepId);
    if (step) step.done = target.checked;
  }

  saveTasks();
  renderTasks();
});

renderTasks();
