
/* ==========================================
   STUDENT TASK MANAGER
   COMPLETE FIXED SCRIPT.JS
========================================== */

const API_URL = "https://student-task-manager-0orv.onrender.com/api/tasks";
const AUTH_URL = "https://student-task-manager-0orv.onrender.com/api/auth";

/* HTML ELEMENTS */
const loginSection = document.getElementById("loginSection");
const registerSection = document.getElementById("registerSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const registerName = document.getElementById("registerName");
const registerEmail = document.getElementById("registerEmail");
const registerPassword = document.getElementById("registerPassword");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const sidebarClose = document.getElementById("sidebarClose");
const menuToggle = document.getElementById("menuToggle");

const profileToggle = document.getElementById("profileToggle");
const profileDropdown = document.getElementById("profileDropdown");
const profileAvatar = document.getElementById("profileAvatar");

const accountName = document.getElementById("accountName");
const accountEmail = document.getElementById("accountEmail");
const sidebarUserName = document.getElementById("sidebarUserName");

const myAccountButton = document.getElementById("myAccountButton");
const logoutButton = document.getElementById("logoutButton");

const welcomeMessage = document.getElementById("welcomeMessage");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const pendingTasks = document.getElementById("pendingTasks");

const productivityValue =
    document.getElementById("productivityValue") ||
    document.getElementById("productivity");

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeText = document.getElementById("themeText");

const notificationButton = document.getElementById("notificationButton");

const taskInput = document.getElementById("taskInput");
const taskPriority = document.getElementById("taskPriority");
const taskEndDate = document.getElementById("taskEndDate");

const addButton = document.getElementById("addButton");
const taskSearch = document.getElementById("taskSearch");
const taskFilter = document.getElementById("taskFilter");
const taskList = document.getElementById("taskList");
const deadlineMessage = document.getElementById("deadlineMessage");

/* APPLICATION STATE */
let currentUser = null;
let authToken = localStorage.getItem("token");
let tasks = [];
let reminderInterval = null;

/* HELPER FUNCTIONS */
function getTaskId(task) {
    return task._id || task.id;
}

function getTaskName(task) {
    return task.task || task.title || "";
}

function getTaskDate(task) {
    return task.endDate || task.deadline || "";
}

function isTaskCompleted(task) {
    return task.completed === true || task.status === "completed";
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function getDateOnly(dateValue) {
    if (!dateValue) return null;

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return null;

    return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );
}

function formatDate(dateValue) {
    const date = getDateOnly(dateValue);

    if (!date) return "No deadline";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getToday() {
    const today = new Date();

    return new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );
}

function getDaysDifference(dateValue) {
    const targetDate = getDateOnly(dateValue);

    if (!targetDate) return null;

    return Math.round(
        (targetDate.getTime() - getToday().getTime()) /
        (1000 * 60 * 60 * 24)
    );
}

function getInitials(name) {
    if (!name) return "U";

    return name.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");
}

/* API REQUEST HELPER */
async function apiRequest(url, options = {}) {
    const headers = {
        ...(options.headers || {})
    };

    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }

    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message ||
            data.error ||
            `Request failed (${response.status})`
        );
    }

    return data;
}

/* PAGE NAVIGATION */
function showLoginPage() {
    loginSection.hidden = false;
    registerSection.hidden = true;
    dashboardSection.hidden = true;

    closeSidebar();
    closeProfileDropdown();
}

function showRegisterPage() {
    loginSection.hidden = true;
    registerSection.hidden = false;
    dashboardSection.hidden = true;

    closeSidebar();
    closeProfileDropdown();
}

function showDashboard() {
    loginSection.hidden = true;
    registerSection.hidden = true;
    dashboardSection.hidden = false;

    updateUserDetails();
}

/* USER DETAILS */
function updateUserDetails() {
    if (!currentUser) return;

    const name =
        currentUser.name ||
        currentUser.username ||
        "Student";

    const email = currentUser.email || "";

    if (accountName) accountName.textContent = name;
    if (accountEmail) accountEmail.textContent = email;
    if (sidebarUserName) sidebarUserName.textContent = name;
    if (profileAvatar) profileAvatar.textContent = getInitials(name);

    if (welcomeMessage) {
        welcomeMessage.textContent = `Welcome, ${name}!`;
    }
}

/* REGISTER */
if (showRegister) {
    showRegister.addEventListener("click", showRegisterPage);
}

if (showLogin) {
    showLogin.addEventListener("click", showLoginPage);
}

if (registerForm) {
    registerForm.addEventListener("submit", async event => {
        event.preventDefault();

        const name = registerName.value.trim();
        const email = registerEmail.value.trim();
        const password = registerPassword.value;

        if (!name || !email || !password) {
            alert("Please fill all fields.");
            return;
        }

        const submitButton = registerForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Creating Account...";
        }

        try {
            const data = await apiRequest(`${AUTH_URL}/register`, {
                method: "POST",
                body: JSON.stringify({ name, email, password })
            });

            alert(data.message || "Registration successful!");

            registerForm.reset();
            showLoginPage();
            loginEmail.value = email;

        } catch (error) {
            alert(error.message || "Registration failed.");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Create Account";
            }
        }
    });
}

/* LOGIN */
if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const email = loginEmail.value.trim();
        const password = loginPassword.value;

        if (!email || !password) {
            alert("Please enter email and password.");
            return;
        }

        const submitButton = loginForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Logging in...";
        }

        try {
            const data = await apiRequest(`${AUTH_URL}/login`, {
                method: "POST",
                body: JSON.stringify({ email, password })
            });

            const token =
                data.token ||
                data.accessToken ||
                data.user?.token;

            if (!token) {
                throw new Error("Login response did not contain a token.");
            }

            authToken = token;
            localStorage.setItem("token", authToken);

            currentUser = data.user || data;

            if (currentUser.token) {
                delete currentUser.token;
            }

            localStorage.setItem("user", JSON.stringify(currentUser));

            loginForm.reset();
            showDashboard();

            await loadTasks();
            startReminderSystem();

        } catch (error) {
            alert(error.message || "Login failed.");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Login to Dashboard";
            }
        }
    });
}

/* LOGOUT */
function logout() {
    authToken = null;
    currentUser = null;
    tasks = [];

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    stopReminderSystem();

    closeProfileDropdown();
    closeSidebar();
    showLoginPage();

    if (loginForm) loginForm.reset();
    if (taskList) taskList.innerHTML = "";
}

if (logoutButton) {
    logoutButton.addEventListener("click", logout);
}

/* PROFILE DROPDOWN */
function openProfileDropdown() {
    if (!profileDropdown) return;

    profileDropdown.hidden = false;

    const wrapper = profileToggle?.closest(
        ".profile-dropdown-wrapper"
    );

    if (wrapper) wrapper.classList.add("open");

    if (profileToggle) {
        profileToggle.setAttribute("aria-expanded", "true");
    }
}

function closeProfileDropdown() {
    if (!profileDropdown) return;

    profileDropdown.hidden = true;

    const wrapper = profileToggle?.closest(
        ".profile-dropdown-wrapper"
    );

    if (wrapper) wrapper.classList.remove("open");

    if (profileToggle) {
        profileToggle.setAttribute("aria-expanded", "false");
    }
}

function toggleProfileDropdown() {
    if (!profileDropdown) return;

    if (profileDropdown.hidden) {
        openProfileDropdown();
    } else {
        closeProfileDropdown();
    }
}

if (profileToggle) {
    profileToggle.addEventListener("click", event => {
        event.stopPropagation();
        toggleProfileDropdown();
    });
}

if (profileDropdown) {
    profileDropdown.addEventListener("click", event => {
        event.stopPropagation();
    });
}

document.addEventListener("click", event => {
    const wrapper = profileToggle?.closest(
        ".profile-dropdown-wrapper"
    );

    if (wrapper && !wrapper.contains(event.target)) {
        closeProfileDropdown();
    }
});

if (myAccountButton) {
    myAccountButton.addEventListener("click", () => {
        closeProfileDropdown();

        const name =
            currentUser?.name ||
            currentUser?.username ||
            "Student";

        const email = currentUser?.email || "";

        alert(`MY ACCOUNT\n\nName: ${name}\nEmail: ${email}`);
    });
}

/* HAMBURGER SIDEBAR */
function openSidebar() {
    if (!sidebar) return;

    sidebar.classList.add("sidebar-open");

    if (sidebarOverlay) {
        sidebarOverlay.classList.add("overlay-visible");
    }

    if (menuToggle) {
        menuToggle.setAttribute("aria-expanded", "true");
    }
}

function closeSidebar() {
    if (!sidebar) return;

    sidebar.classList.remove("sidebar-open");

    if (sidebarOverlay) {
        sidebarOverlay.classList.remove("overlay-visible");
    }

    if (menuToggle) {
        menuToggle.setAttribute("aria-expanded", "false");
    }
}

function toggleSidebar() {
    if (!sidebar) return;

    sidebar.classList.contains("sidebar-open")
        ? closeSidebar()
        : openSidebar();
}

if (menuToggle) {
    menuToggle.addEventListener("click", toggleSidebar);
}

if (sidebarClose) {
    sidebarClose.addEventListener("click", closeSidebar);
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
}

document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
        closeSidebar();

        document.querySelectorAll(".nav-item").forEach(nav => {
            nav.classList.remove("active");
        });

        item.classList.add("active");
    });
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeSidebar();
        closeProfileDropdown();
    }
});

/* THEME MANAGEMENT */
function applyTheme(theme) {
    const darkMode = theme === "dark";

    document.documentElement.setAttribute(
        "data-theme",
        darkMode ? "dark" : "light"
    );

    document.body.classList.toggle("dark-mode", darkMode);

    if (themeIcon) {
        themeIcon.textContent = darkMode ? "☀️" : "🌙";
    }

    if (themeText) {
        themeText.textContent = darkMode ? "Light Mode" : "Dark Mode";
    }

    if (themeToggle) {
        themeToggle.setAttribute(
            "aria-label",
            darkMode ? "Switch to light mode" : "Switch to dark mode"
        );
    }

    localStorage.setItem("theme", theme);
}

applyTheme(localStorage.getItem("theme") || "light");

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        const currentTheme =
            document.documentElement.getAttribute("data-theme");

        applyTheme(currentTheme === "dark" ? "light" : "dark");
    });
}

/* LOAD TASKS */
async function loadTasks() {
    try {
        const data = await apiRequest(API_URL);

        if (Array.isArray(data)) {
            tasks = data;
        } else if (Array.isArray(data.tasks)) {
            tasks = data.tasks;
        } else {
            tasks = [];
        }

        renderTasks();
        updateStatistics();
        updateDeadlineMessage();

    } catch (error) {
        console.error("Task loading error:", error);

        if (taskList) {
            taskList.innerHTML = `
                <li>
                    <div class="empty-task-message">
                        Unable to load tasks. Please refresh and try again.
                    </div>
                </li>
            `;
        }
    }
}

/* ADD TASK */
async function addTask() {
    if (!taskInput) return;

    const taskName = taskInput.value.trim();
    const priority = taskPriority ? taskPriority.value : "Medium";
    const endDate = taskEndDate ? taskEndDate.value : "";

    if (!taskName) {
        alert("Please enter a task.");
        taskInput.focus();
        return;
    }

    if (endDate) {
        const selectedDate = getDateOnly(endDate);

        if (!selectedDate || selectedDate < getToday()) {
            alert("Please select today or a future date.");
            return;
        }
    }

    const payload = {
        task: taskName,
        priority,
        endDate: endDate || null,
        completed: false
    };

    if (addButton) {
        addButton.disabled = true;
        addButton.textContent = "Adding...";
    }

    try {
        await apiRequest(API_URL, {
            method: "POST",
            body: JSON.stringify(payload)
        });

        taskInput.value = "";

        if (taskEndDate) taskEndDate.value = "";
        if (taskPriority) taskPriority.value = "Medium";

        await loadTasks();

    } catch (error) {
        alert(error.message || "Unable to add task.");

    } finally {
        if (addButton) {
            addButton.disabled = false;
            addButton.textContent = "+ Add Task";
        }
    }
}

if (addButton) {
    addButton.addEventListener("click", addTask);
}

if (taskInput) {
    taskInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            addTask();
        }
    });
}

/* DEADLINE STATUS */
function getDeadlineHTML(task) {
    const deadline = getTaskDate(task);

    if (!deadline) return "";

    const days = getDaysDifference(deadline);

    let statusClass = "status-normal";
    let statusText = "";

    if (isTaskCompleted(task)) {
        statusClass = "status-completed";
        statusText = "Completed";
    } else if (days < 0) {
        statusClass = "status-overdue";
        statusText = "Overdue";
    } else if (days === 0) {
        statusClass = "status-warning";
        statusText = "Due Today";
    } else if (days === 1) {
        statusClass = "status-warning";
        statusText = "Due Tomorrow";
    } else {
        statusText = `${days} days left`;
    }

    return `
        <div class="task-deadline">
            <span>📅</span>
            <span class="deadline-date">${formatDate(deadline)}</span>
            <span class="deadline-status ${statusClass}">
                ${statusText}
            </span>
        </div>
    `;
}

/* RENDER TASKS */
function renderTasks() {
    if (!taskList) return;

    const searchText = taskSearch
        ? taskSearch.value.toLowerCase().trim()
        : "";

    const filterValue = taskFilter
        ? taskFilter.value.toLowerCase()
        : "all";

    const filteredTasks = tasks.filter(task => {
        const taskName = getTaskName(task).toLowerCase();

        const matchesSearch = taskName.includes(searchText);

        let matchesFilter = true;

        if (filterValue === "completed") {
            matchesFilter = isTaskCompleted(task);
        } else if (filterValue === "pending") {
            matchesFilter = !isTaskCompleted(task);
        } else if (["high", "medium", "low"].includes(filterValue)) {
            matchesFilter =
                String(task.priority).toLowerCase() === filterValue;
        }

        return matchesSearch && matchesFilter;
    });

    taskList.innerHTML = "";

    if (filteredTasks.length === 0) {
        const emptyItem = document.createElement("li");

        emptyItem.innerHTML = `
            <div class="empty-task-message">
                <div style="font-size:30px;margin-bottom:10px;">📝</div>
                <strong>No tasks found</strong>
                <p style="margin-top:6px;">
                    Add a new task or change your search.
                </p>
            </div>
        `;

        taskList.appendChild(emptyItem);
        return;
    }

    filteredTasks.forEach(task => {
        const taskItem = document.createElement("li");
        const completed = isTaskCompleted(task);

        const priority = String(
            task.priority || "Medium"
        ).toLowerCase();

        const safePriority = ["high", "medium", "low"].includes(priority)
            ? priority
            : "medium";

        const taskId = getTaskId(task);
        const title = escapeHTML(getTaskName(task) || "Untitled Task");

        const deadlineHTML = getTaskDate(task)
            ? getDeadlineHTML(task)
            : "";

        taskItem.innerHTML = `
            <div class="task-card">
                <div class="task-card-main">
                    <div class="task-card-top">

                        <h3 class="task-title ${
                            completed ? "task-completed" : ""
                        }">
                            ${title}
                        </h3>

                        <span class="priority-badge priority-${safePriority}">
                            ${safePriority.toUpperCase()} PRIORITY
                        </span>

                        ${deadlineHTML}
                    </div>

                    <div class="task-actions">

                        <button
                            type="button"
                            class="task-btn btn-edit"
                            data-action="edit"
                            data-id="${escapeHTML(taskId)}"
                            title="Edit task"
                        >✏️</button>

                        <button
                            type="button"
                            class="task-btn btn-complete"
                            data-action="complete"
                            data-id="${escapeHTML(taskId)}"
                            title="${completed ? "Mark pending" : "Complete task"}"
                        >${completed ? "↩️" : "✓"}</button>

                        <button
                            type="button"
                            class="task-btn btn-delete"
                            data-action="delete"
                            data-id="${escapeHTML(taskId)}"
                            title="Delete task"
                        >🗑️</button>

                    </div>
                </div>
            </div>
        `;

        taskList.appendChild(taskItem);
    });
}

/* TASK LIST ACTIONS */
if (taskList) {
    taskList.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");

        if (!button || !taskList.contains(button)) return;

        const action = button.dataset.action;
        const taskId = button.dataset.id;

        const task = tasks.find(item =>
            String(getTaskId(item)) === String(taskId)
        );

        if (!task) {
            alert("Task not found. Please refresh the page.");
            return;
        }

        button.disabled = true;

        try {
            if (action === "edit") {
                await editTask(task);
            } else if (action === "complete") {
                await toggleTaskCompletion(task);
            } else if (action === "delete") {
                await deleteTask(task);
            }
        } finally {
            if (button.isConnected) button.disabled = false;
        }
    });
}

/* EDIT TASK */
async function editTask(task) {
    const updatedTitle = prompt(
        "Edit your task:",
        getTaskName(task)
    );

    if (updatedTitle === null) return;

    const taskName = updatedTitle.trim();

    if (!taskName) {
        alert("Task title cannot be empty.");
        return;
    }

    const updatedPriority = prompt(
        "Enter priority: High, Medium, or Low",
        task.priority || "Medium"
    );

    if (updatedPriority === null) return;

    const priorityInput = updatedPriority.trim().toLowerCase();

    const priorityMap = {
        high: "High",
        medium: "Medium",
        low: "Low"
    };

    if (!priorityMap[priorityInput]) {
        alert("Please enter High, Medium, or Low.");
        return;
    }

    const updatedDeadline = prompt(
        "Enter deadline (YYYY-MM-DD), or leave empty:",
        getTaskDate(task)
            ? String(getTaskDate(task)).slice(0, 10)
            : ""
    );

    if (updatedDeadline === null) return;

    const deadline = updatedDeadline.trim();

    if (deadline) {
        const parsedDate = getDateOnly(deadline);

        if (!parsedDate || parsedDate < getToday()) {
            alert("Please enter a valid date (today or future).");
            return;
        }
    }

    const payload = {
        task: taskName,
        priority: priorityMap[priorityInput],
        endDate: deadline || null
    };

    try {
        const updatedTask = await apiRequest(
            `${API_URL}/${encodeURIComponent(getTaskId(task))}`,
            {
                method: "PUT",
                body: JSON.stringify(payload)
            }
        );

        await loadTasks();

        if (updatedTask) {
            alert("Task updated successfully!");
        }

    } catch (error) {
        console.error("EDIT TASK ERROR:", error);
        alert(error.message || "Unable to update task.");
    }
}

/* COMPLETE / UNCOMPLETE TASK */
async function toggleTaskCompletion(task) {
    const newStatus = !isTaskCompleted(task);

    try {
        await apiRequest(
            `${API_URL}/${encodeURIComponent(getTaskId(task))}`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    completed: newStatus
                })
            }
        );

        await loadTasks();

        alert(
            newStatus
                ? "Task completed successfully!"
                : "Task moved back to pending!"
        );

    } catch (error) {
        console.error("COMPLETE TASK ERROR:", error);
        alert(error.message || "Unable to update task.");
    }
}

/* DELETE TASK */
async function deleteTask(task) {
    const confirmed = confirm(
        `Are you sure you want to delete "${getTaskName(task)}"?`
    );

    if (!confirmed) return;

    try {
        await apiRequest(
            `${API_URL}/${encodeURIComponent(getTaskId(task))}`,
            {
                method: "DELETE"
            }
        );

        await loadTasks();
        alert("Task deleted successfully!");

    } catch (error) {
        console.error("DELETE TASK ERROR:", error);
        alert(error.message || "Unable to delete task.");
    }
}

/* SEARCH AND FILTER */
if (taskSearch) {
    taskSearch.addEventListener("input", renderTasks);
}

if (taskFilter) {
    taskFilter.addEventListener("change", renderTasks);
}

/* DASHBOARD STATISTICS */
function updateStatistics() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => isTaskCompleted(task)
    ).length;

    const pending = total - completed;

    const productivity = total > 0
        ? Math.round((completed / total) * 100)
        : 0;

    if (totalTasks) totalTasks.textContent = total;
    if (completedTasks) completedTasks.textContent = completed;
    if (pendingTasks) pendingTasks.textContent = pending;

    if (productivityValue) {
        productivityValue.textContent = `${productivity}%`;
    }
}

/* BROWSER NOTIFICATIONS */
async function requestNotificationPermission() {
    if (!("Notification" in window)) {
        alert("Your browser does not support notifications.");
        return;
    }

    if (Notification.permission === "granted") {
        alert("Browser notifications are already enabled.");
        return;
    }

    if (Notification.permission === "denied") {
        alert("Notifications are blocked. Enable them in browser settings.");
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
        alert("Browser notifications enabled successfully!");
    } else {
        alert("Notification permission was not granted.");
    }
}

if (notificationButton) {
    notificationButton.addEventListener(
        "click",
        requestNotificationPermission
    );
}

/* DEADLINE REMINDER SYSTEM */
function sendDeadlineNotifications() {
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const todayKey = new Date().toISOString().slice(0, 10);

    tasks.forEach(task => {
        if (isTaskCompleted(task)) return;

        const deadline = getTaskDate(task);
        if (!deadline) return;

        const days = getDaysDifference(deadline);

        if (days > 1) return;

        const taskId = getTaskId(task);
        const reminderKey = `task-reminder-${taskId}-${todayKey}`;

        if (sessionStorage.getItem(reminderKey)) return;

        let message = "";

        if (days < 0) {
            message = "This task is overdue. Please complete it.";
        } else if (days === 0) {
            message = "This task is due today!";
        } else {
            message = "This task is due tomorrow.";
        }

        new Notification("Student Task Manager", {
            body: `${getTaskName(task)} - ${message}`
        });

        sessionStorage.setItem(reminderKey, "sent");
    });
}

function updateDeadlineMessage() {
    if (!deadlineMessage) return;

    const pendingWithDeadline = tasks.filter(task =>
        !isTaskCompleted(task) && getTaskDate(task)
    );

    const overdue = pendingWithDeadline.filter(task =>
        getDaysDifference(getTaskDate(task)) < 0
    ).length;

    const dueToday = pendingWithDeadline.filter(task =>
        getDaysDifference(getTaskDate(task)) === 0
    ).length;

    if (overdue > 0) {
        deadlineMessage.textContent =
            `${overdue} overdue task(s) need your attention.`;

        deadlineMessage.style.color = "#e45565";

    } else if (dueToday > 0) {
        deadlineMessage.textContent =
            `${dueToday} task(s) are due today.`;

        deadlineMessage.style.color = "#e9a23b";

    } else {
        deadlineMessage.textContent =
            "Stay organized and complete your tasks on time.";

        deadlineMessage.style.color = "";
    }
}

/* REMINDER INTERVAL */
function startReminderSystem() {
    stopReminderSystem();

    sendDeadlineNotifications();
    updateDeadlineMessage();

    reminderInterval = setInterval(() => {
        sendDeadlineNotifications();
        updateDeadlineMessage();
    }, 60000);
}

function stopReminderSystem() {
    if (reminderInterval) {
        clearInterval(reminderInterval);
        reminderInterval = null;
    }
}

/* INITIALIZE APPLICATION */
async function initializeApp() {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!savedToken || !savedUser) {
        showLoginPage();
        return;
    }

    try {
        currentUser = JSON.parse(savedUser);
        authToken = savedToken;

        showDashboard();

        await loadTasks();
        startReminderSystem();

    } catch (error) {
        console.error("Application initialization error:", error);
        logout();
    }
}

/* START APPLICATION */
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp);
} else {
    initializeApp();
}
