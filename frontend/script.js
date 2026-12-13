
const API_URL = "https://student-task-manager-0orv.onrender.com/api/tasks";
const AUTH_URL = "https://student-task-manager-0orv.onrender.com/api/auth";

// HTML ELEMENTS
const loginSection = document.getElementById("loginSection");
const registerSection = document.getElementById("registerSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const loginMessage = document.getElementById("loginMessage");
const registerMessage = document.getElementById("registerMessage");
const welcomeMessage = document.getElementById("welcomeMessage");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");
const logoutButton = document.getElementById("logoutButton");

const taskInput = document.getElementById("taskInput");
const taskPriorityInput = document.getElementById("taskPriority");
const taskEndDate = document.getElementById("taskEndDate");
const addButton = document.getElementById("addButton");
const taskList = document.getElementById("taskList");

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeText = document.getElementById("themeText");

const taskSearch = document.getElementById("taskSearch");
const taskFilter = document.getElementById("taskFilter");

const sidebarUserName = document.getElementById("sidebarUserName");
const productivityValue = document.getElementById("productivityValue");

const notificationButton = document.getElementById("notificationButton");
const deadlineMessage = document.getElementById("deadlineMessage");

let tasks = [];

// TOKEN
function getToken() {
    return localStorage.getItem("token");
}

function getHeaders(json = false) {
    const headers = {
        Authorization: `Bearer ${getToken()}`
    };

    if (json) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
}

// DATE HELPERS
function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getTaskDeadline(task) {
    if (!task.endDate) return "";

    return String(task.endDate).slice(0, 10);
}

function formatDeadline(dateString) {
    if (!dateString) return "No deadline";

    const [year, month, day] = dateString.split("-");

    return `${day}-${month}-${year}`;
}

function getDeadlineStatus(task) {
    if (!task.endDate || task.completed) return "";

    const today = getTodayDate();
    const deadline = getTaskDeadline(task);

    if (deadline < today) return "Overdue";
    if (deadline === today) return "Due Today";

    const todayTime = Date.parse(`${today}T00:00:00Z`);
    const deadlineTime = Date.parse(`${deadline}T00:00:00Z`);

    const daysLeft = Math.round(
        (deadlineTime - todayTime) / (1000 * 60 * 60 * 24)
    );

    if (daysLeft === 1) return "Due Tomorrow";

    return `${daysLeft} days left`;
}

// THEME MANAGEMENT
function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);

    if (theme === "dark") {
        themeIcon.textContent = "☀️";
        themeText.textContent = "Light Mode";
    } else {
        themeIcon.textContent = "🌙";
        themeText.textContent = "Dark Mode";
    }
}

function initializeTheme() {
    const savedTheme = localStorage.getItem("theme") || "light";
    applyTheme(savedTheme);
}

themeToggle.addEventListener("click", function() {
    const currentTheme =
        document.documentElement.getAttribute("data-theme");

    applyTheme(currentTheme === "dark" ? "light" : "dark");
});

initializeTheme();

// SHOW PAGES
function showLoginPage() {
    loginSection.hidden = false;
    registerSection.hidden = true;
    dashboardSection.hidden = true;
}

function showRegisterPage() {
    loginSection.hidden = true;
    registerSection.hidden = false;
    dashboardSection.hidden = true;
}

function showDashboard(user) {
    loginSection.hidden = true;
    registerSection.hidden = true;
    dashboardSection.hidden = false;

    const name = user?.name || "Student";

    welcomeMessage.textContent = `Welcome, ${name}!`;
    sidebarUserName.textContent = name;
}

showRegister.addEventListener("click", showRegisterPage);
showLogin.addEventListener("click", showLoginPage);

// REGISTER
registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {
        const response = await fetch(`${AUTH_URL}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        registerMessage.textContent =
            "Registration successful! Please login.";

        registerForm.reset();

        setTimeout(showLoginPage, 1000);

    } catch (error) {
        registerMessage.textContent = error.message;
    }
});

// LOGIN
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        const response = await fetch(`${AUTH_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        if (!data.token) {
            throw new Error("Login response lo token ledu.");
        }

        localStorage.setItem("token", data.token);

        if (data.user) {
            localStorage.setItem("user", JSON.stringify(data.user));
        }

        loginForm.reset();

        showDashboard(data.user || {});
        await loadTasks();

    } catch (error) {
        console.error("Login Error:", error);
        loginMessage.textContent = error.message;
    }
});

// LOGOUT
logoutButton.addEventListener("click", function() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    tasks = [];
    taskList.innerHTML = "";

    document.getElementById("totalTasks").textContent = "0";
    document.getElementById("completedTasks").textContent = "0";
    document.getElementById("pendingTasks").textContent = "0";

    productivityValue.textContent = "0%";

    if (taskSearch) taskSearch.value = "";
    if (taskFilter) taskFilter.value = "All";

    if (taskInput) taskInput.value = "";
    if (taskEndDate) taskEndDate.value = "";

    loginMessage.textContent = "";
    registerMessage.textContent = "";

    showLoginPage();
});

// BROWSER NOTIFICATION PERMISSION
if (notificationButton) {
    notificationButton.addEventListener("click", async function() {
        if (!("Notification" in window)) {
            alert("This browser does not support notifications.");
            return;
        }

        try {
            const permission = await Notification.requestPermission();

            if (permission === "granted") {
                notificationButton.textContent = "🔔 Notifications Enabled";
                alert("Browser notifications enabled successfully!");
                checkBrowserReminders();
            } else {
                alert("Notification permission was not granted.");
            }
        } catch (error) {
            alert("Unable to enable notifications.");
        }
    });

    if ("Notification" in window && Notification.permission === "granted") {
        notificationButton.textContent = "🔔 Notifications Enabled";
    }
}

// SEND BROWSER NOTIFICATION
function sendBrowserNotification(title, message) {
    if (
        !("Notification" in window) ||
        Notification.permission !== "granted"
    ) {
        return;
    }

    new Notification(title, {
        body: message
    });
}

// CHECK BROWSER REMINDERS
function checkBrowserReminders() {
    if (
        !getToken() ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
    ) {
        return;
    }

    const today = getTodayDate();

    tasks.forEach(function(task) {
        if (task.completed || !task.endDate) return;

        const deadline = getTaskDeadline(task);
        const notificationKey = `taskReminder_${task._id}_${today}`;

        if (localStorage.getItem(notificationKey)) return;

        let title = "";
        let message = "";

        if (deadline < today) {
            title = "⚠️ Overdue Task";
            message = `${task.task} is overdue! Please complete it.`;
        } else if (deadline === today) {
            title = "📅 Task Due Today";
            message = `${task.task} is due today.`;
        } else {
            const todayTime = Date.parse(`${today}T00:00:00Z`);
            const deadlineTime = Date.parse(`${deadline}T00:00:00Z`);

            const daysLeft = Math.round(
                (deadlineTime - todayTime) / (1000 * 60 * 60 * 24)
            );

            if (daysLeft === 1) {
                title = "⏰ Task Due Tomorrow";
                message = `${task.task} is due tomorrow.`;
            }
        }

        if (title) {
            sendBrowserNotification(title, message);
            localStorage.setItem(notificationKey, "sent");
        }
    });
}

// DISPLAY TASKS AND STATISTICS - PREMIUM DESIGN
function displayTasks() {
    taskList.innerHTML = "";

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed === true
    ).length;

    const pending = total - completed;

    const productivity = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;

    productivityValue.textContent = `${productivity}%`;

    const searchText = taskSearch
        ? taskSearch.value.trim().toLowerCase()
        : "";

    const filterValue = taskFilter
        ? taskFilter.value
        : "All";

    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.task
            .toLowerCase()
            .includes(searchText);

        const matchesFilter =
            filterValue === "All" ||
            (filterValue === "Completed" && task.completed) ||
            (filterValue === "Pending" && !task.completed);

        return matchesSearch && matchesFilter;
    });

    if (filteredTasks.length === 0) {
        const emptyMessage = document.createElement("li");

        emptyMessage.className = "empty-task-message";

        emptyMessage.textContent = total === 0
            ? "✨ No tasks yet. Add your first task!"
            : "🔍 No matching tasks found.";

        taskList.appendChild(emptyMessage);
        return;
    }

    filteredTasks.forEach(function(task) {
        const li = document.createElement("li");

        li.className = `task-card ${task.completed ? "task-completed" : ""}`;

        // TASK CONTENT
        const content = document.createElement("div");
        content.className = "task-card-main";

        const topRow = document.createElement("div");
        topRow.className = "task-card-top";

        const title = document.createElement("strong");
        title.className = "task-title";
        title.textContent = task.task;

        const priority = task.priority || "Medium";

        const priorityBadge = document.createElement("span");
        priorityBadge.className =
            `priority-badge priority-${priority.toLowerCase()}`;

        priorityBadge.textContent = `${priority} Priority`;

        topRow.appendChild(title);
        topRow.appendChild(priorityBadge);

        content.appendChild(topRow);

        // DEADLINE
        const deadlineRow = document.createElement("div");
        deadlineRow.className = "task-deadline";

        const deadlineText = document.createElement("span");
        deadlineText.className = "deadline-date";

        if (task.endDate) {
            const deadline = getTaskDeadline(task);
            const status = getDeadlineStatus(task);

            deadlineText.textContent = `📅 ${formatDeadline(deadline)}`;

            const statusBadge = document.createElement("span");
            statusBadge.className = "deadline-status";

            if (task.completed) {
                statusBadge.classList.add("status-completed");
                statusBadge.textContent = "✓ Completed";
            } else {
                statusBadge.textContent = status;

                if (status === "Overdue") {
                    statusBadge.classList.add("status-overdue");
                } else if (
                    status === "Due Today" ||
                    status === "Due Tomorrow"
                ) {
                    statusBadge.classList.add("status-warning");
                } else {
                    statusBadge.classList.add("status-normal");
                }
            }

            deadlineRow.appendChild(deadlineText);
            deadlineRow.appendChild(statusBadge);

        } else {
            deadlineText.textContent = "📅 No deadline";
            deadlineRow.appendChild(deadlineText);
        }

        content.appendChild(deadlineRow);
        li.appendChild(content);

        // ACTION BUTTONS
        const actions = document.createElement("div");
        actions.className = "task-actions";

        // EDIT BUTTON
        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.className = "task-btn btn-edit";
        editButton.textContent = "✏️ Edit";

        editButton.addEventListener("click", async function() {
            const newTask = prompt("Edit task:", task.task);

            if (newTask === null || newTask.trim() === "") return;

            const newPriority = prompt(
                "Enter priority: Low, Medium, or High",
                priority
            );

            if (newPriority === null) return;

            const selectedPriority = newPriority.trim();

            if (!["Low", "Medium", "High"].includes(selectedPriority)) {
                alert("Priority must be Low, Medium, or High.");
                return;
            }

            const currentDeadline = getTaskDeadline(task);

            const newDeadline = prompt(
                "Enter deadline (YYYY-MM-DD). Leave blank to remove deadline:",
                currentDeadline
            );

            if (newDeadline === null) return;

            const selectedDeadline = newDeadline.trim();

            if (
                selectedDeadline &&
                !/^\d{4}-\d{2}-\d{2}$/.test(selectedDeadline)
            ) {
                alert("Please enter the date in YYYY-MM-DD format.");
                return;
            }

            try {
                const response = await fetch(`${API_URL}/${task._id}`, {
                    method: "PUT",
                    headers: getHeaders(true),
                    body: JSON.stringify({
                        task: newTask.trim(),
                        priority: selectedPriority,
                        endDate: selectedDeadline || null
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Task update failed");
                }

                await loadTasks();
                alert("Task updated successfully!");

            } catch (error) {
                alert(error.message);
            }
        });

        // COMPLETE / UNDO BUTTON
        const completeButton = document.createElement("button");

        completeButton.type = "button";
        completeButton.className = "task-btn btn-complete";

        completeButton.textContent = task.completed
            ? "↩ Undo"
            : "✓ Complete";

        completeButton.addEventListener("click", async function() {
            try {
                const response = await fetch(`${API_URL}/${task._id}`, {
                    method: "PATCH",
                    headers: getHeaders(true),
                    body: JSON.stringify({
                        completed: !task.completed
                    })
                });

                if (!response.ok) {
                    throw new Error("Task status update failed");
                }

                await loadTasks();

            } catch (error) {
                alert(error.message);
            }
        });

        // DELETE BUTTON
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "task-btn btn-delete";
        deleteButton.textContent = "🗑 Delete";

        deleteButton.addEventListener("click", async function() {
            if (!confirm("Are you sure you want to delete this task?")) {
                return;
            }

            try {
                const response = await fetch(`${API_URL}/${task._id}`, {
                    method: "DELETE",
                    headers: getHeaders()
                });

                if (!response.ok) {
                    throw new Error("Task delete failed");
                }

                await loadTasks();
                alert("Task deleted successfully!");

            } catch (error) {
                alert(error.message);
            }
        });

        actions.appendChild(editButton);
        actions.appendChild(completeButton);
        actions.appendChild(deleteButton);

        li.appendChild(actions);

        taskList.appendChild(li);
    });
}

// SEARCH EVENTS
if (taskSearch) {
    taskSearch.addEventListener("input", displayTasks);
}

// FILTER EVENTS
if (taskFilter) {
    taskFilter.addEventListener("change", displayTasks);
}

// LOAD TASKS
async function loadTasks() {
    if (!getToken()) return;

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: getHeaders()
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");

            showLoginPage();
            alert("Session expired. Please login again.");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load tasks");
        }

        tasks = await response.json();

        console.log("Tasks received from backend:", tasks);

        displayTasks();
        checkBrowserReminders();

    } catch (error) {
        console.error("Backend Error:", error);
        alert("Unable to load tasks. Check backend connection.");
    }
}

// ADD TASK
addButton.addEventListener("click", async function() {
    const task = taskInput.value.trim();
    const priority = taskPriorityInput.value;
    const endDate = taskEndDate ? taskEndDate.value : "";

    if (!task) {
        alert("Please enter a task!");
        taskInput.focus();
        return;
    }

    if (endDate && endDate < getTodayDate()) {
        alert("Please select today or a future deadline.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: getHeaders(true),
            body: JSON.stringify({
                task: task,
                priority: priority,
                endDate: endDate || null
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Task addition failed");
        }

        taskInput.value = "";
        taskPriorityInput.value = "Medium";

        if (taskEndDate) taskEndDate.value = "";

        if (deadlineMessage) {
            deadlineMessage.textContent = "";
        }

        await loadTasks();

    } catch (error) {
        console.error("Add Task Error:", error);
        alert(error.message);
    }
});

// SET MINIMUM DEADLINE DATE
if (taskEndDate) {
    taskEndDate.min = getTodayDate();
}

// CHECK LOGIN
function checkLogin() {
    const token = getToken();

    if (token) {
        let user = {};

        try {
            user = JSON.parse(localStorage.getItem("user")) || {};
        } catch (error) {
            user = {};
        }

        showDashboard(user);
        loadTasks();

    } else {
        showLoginPage();
    }
}

checkLogin();

// CHECK REMINDERS WHILE WEBSITE IS OPEN
setInterval(function() {
    if (getToken()) {
        checkBrowserReminders();
        displayTasks();
    }
}, 60000);
