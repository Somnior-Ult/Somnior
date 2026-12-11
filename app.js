const STORAGE_KEY = "somnior_tasks_v1";

function offsetDate(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDefaultTasks() {
  return [
    {
      id: "t1",
      title: "Venture Activity",
      dueDate: offsetDate(1),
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
      dueDate: offsetDate(5),
      done: false,
      steps: []
    },
    {
      id: "t3",
      title: "Data Struct Activity",
      dueDate: offsetDate(12),
      done: false,
      steps: []
    }
  ];
}

let tasks = loadTasks();
let activeFilter = "all";

const taskListEl = document.getElementById("taskList");
const taskCounterEl = document.getElementById("taskCounter");
const progressPercentEl = document.getElementById("progressPercent");
const progressFillEl = document.getElementById("progressFill");
const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskDueInput = document.getElementById("taskDue");
const autoUrgencyPreviewEl = document.getElementById("autoUrgencyPreview");
const resetDemoBtn = document.getElementById("resetDemoBtn");
const tabButtons = document.querySelectorAll(".tab-btn");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

// Set default date in form to tomorrow
const tomorrow = offsetDate(1);
if (taskDueInput) {
  taskDueInput.value = tomorrow;
  updateUrgencyPreview();
  taskDueInput.addEventListener("input", updateUrgencyPreview);
}

function computeUrgencyFromDueDate(isoDate) {
  if (!isoDate) return "medium";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(due.getTime())) return "medium";
  const diffDays = Math.ceil((due - today) / 86400000);
  if (diffDays <= 3) return "high";
  if (diffDays <= 7) return "medium";
  return "low";
}

function updateUrgencyPreview() {
  if (!autoUrgencyPreviewEl || !taskDueInput) return;
  const urgency = computeUrgencyFromDueDate(taskDueInput.value);
  const label = urgency.charAt(0).toUpperCase() + urgency.slice(1);
  const hint =
    urgency === "high"
      ? "≤ 3 days"
      : urgency === "medium"
        ? "4–7 days"
        : "8+ days";
  autoUrgencyPreviewEl.innerHTML = `<span class="badge badge-${urgency}">${label}</span><span class="urgency-hint">${hint}</span>`;
}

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
    if (!raw) return getDefaultTasks();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : getDefaultTasks();
  } catch {
    return getDefaultTasks();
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
  const enriched = tasks.map((t) => ({
    ...t,
    priority: computeUrgencyFromDueDate(t.dueDate)
  }));
  const sorted = enriched.sort((a, b) => {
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
    dueDate: taskDueInput.value || tomorrow,
    done: false,
    steps: []
  });

  saveTasks();
  renderTasks();
  taskTitleInput.value = "";
});

resetDemoBtn.addEventListener("click", () => {
  tasks = getDefaultTasks();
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

// ==========================================
// Boundary-Aware Smooth Navigation & Active Link
// ==========================================
(() => {
  const navbar = document.querySelector(".navbar");
  const navAnchorLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]:not(.btn)'));
  const allHashLinks = Array.from(document.querySelectorAll('a[href^="#"]'));
  const trackedSections = navAnchorLinks
    .map((link) => {
      const id = link.getAttribute("href").slice(1);
      const el = document.getElementById(id);
      return el ? { id, el, link } : null;
    })
    .filter(Boolean);

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeAnimationId = null;
  let scrollSpyTicking = false;

  function getNavHeight() {
    return navbar ? navbar.getBoundingClientRect().height : 0;
  }

  function cancelScrollAnimation() {
    if (activeAnimationId !== null) {
      cancelAnimationFrame(activeAnimationId);
      activeAnimationId = null;
    }
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function getScrollTargetForSection(section) {
    if (!section || section.id === "top") return 0;

    const navHeight = getNavHeight();
    const viewportHeight = window.innerHeight;
    const docMaxScroll = Math.max(0, document.documentElement.scrollHeight - viewportHeight);

    const sectionRect = section.getBoundingClientRect();
    const sectionTop = window.scrollY + sectionRect.top;
    const sectionBottom = sectionTop + sectionRect.height;

    const usableHeight = Math.max(1, viewportHeight - navHeight);
    const headerEl =
      section.querySelector(".section-header") ||
      section.querySelector("h1, h2") ||
      section;
    const headerRect = headerEl.getBoundingClientRect();
    const headerTop = window.scrollY + headerRect.top;
    const headerCenter = headerTop + headerRect.height / 2;

    const usableViewportCenter = navHeight + usableHeight / 2;
    const idealScroll = headerCenter - usableViewportCenter;

    const minScroll = Math.max(0, sectionTop - navHeight);
    const maxScroll = Math.min(docMaxScroll, sectionBottom - viewportHeight);

    let targetScroll;
    if (maxScroll >= minScroll) {
      targetScroll = Math.max(minScroll, Math.min(maxScroll, idealScroll));
    } else {
      targetScroll = Math.min(docMaxScroll, minScroll);
    }

    return Math.round(targetScroll);
  }

  function scrollToTarget(targetY, onComplete) {
    cancelScrollAnimation();

    if (reducedMotionQuery.matches) {
      window.scrollTo(0, targetY);
      if (onComplete) onComplete();
      return;
    }

    const startY = window.scrollY;
    const distance = targetY - startY;

    if (Math.abs(distance) < 2) {
      window.scrollTo(0, targetY);
      if (onComplete) onComplete();
      return;
    }

    const duration = Math.min(800, Math.max(420, Math.abs(distance) * 0.45));
    let startTime = null;

    function step(timestamp) {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeInOutCubic(progress);

      window.scrollTo(0, Math.round(startY + distance * eased));

      if (progress < 1) {
        activeAnimationId = requestAnimationFrame(step);
      } else {
        activeAnimationId = null;
        if (onComplete) onComplete();
      }
    }

    activeAnimationId = requestAnimationFrame(step);
  }

  function setActiveLink(activeId) {
    navAnchorLinks.forEach((link) => {
      const id = link.getAttribute("href").slice(1);
      link.classList.toggle("active", id === activeId);
    });
  }

  function updateActiveSectionFromScroll() {
    scrollSpyTicking = false;
    const navHeight = getNavHeight();
    const probeY = window.scrollY + navHeight + (window.innerHeight - navHeight) * 0.35;

    let currentId = "";
    for (const item of trackedSections) {
      const rect = item.el.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const bottom = top + rect.height;
      if (probeY >= top && probeY < bottom) {
        currentId = item.id;
        break;
      }
    }

    if (!currentId && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      const last = trackedSections[trackedSections.length - 1];
      if (last) currentId = last.id;
    }

    setActiveLink(currentId);
  }

  function requestScrollSpyUpdate() {
    if (!scrollSpyTicking) {
      scrollSpyTicking = true;
      requestAnimationFrame(updateActiveSectionFromScroll);
    }
  }

  window.addEventListener("wheel", cancelScrollAnimation, { passive: true });
  window.addEventListener("touchstart", cancelScrollAnimation, { passive: true });
  window.addEventListener("keydown", (e) => {
    const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
    if (scrollKeys.includes(e.key)) {
      cancelScrollAnimation();
    }
  });

  allHashLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (!href || href === "#") return;
      const targetId = href.slice(1);
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      e.preventDefault();

      if (navLinks && navLinks.classList.contains("open")) {
        navLinks.classList.remove("open");
        if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      }

      if (navAnchorLinks.some((navLink) => navLink.getAttribute("href") === href)) {
        setActiveLink(targetId);
      }

      const targetY = getScrollTargetForSection(targetEl);
      scrollToTarget(targetY, () => {
        if (history.replaceState) {
          history.replaceState(null, "", href);
        }
        requestScrollSpyUpdate();
      });
    });
  });

  window.addEventListener("scroll", requestScrollSpyUpdate, { passive: true });
  window.addEventListener("resize", requestScrollSpyUpdate, { passive: true });

  if (window.location.hash) {
    const initialTarget = document.getElementById(window.location.hash.slice(1));
    if (initialTarget) {
      requestAnimationFrame(() => {
        window.scrollTo(0, getScrollTargetForSection(initialTarget));
        updateActiveSectionFromScroll();
      });
    }
  } else {
    updateActiveSectionFromScroll();
  }
})();
