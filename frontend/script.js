
const API_URL = "https://student-task-manager-0orv.onrender.com/api/tasks";
const AUTH_URL = "https://student-task-manager-0orv.onrender.com/api/auth";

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
const addButton = document.getElementById("addButton");
const taskList = document.getElementById("taskList");

let tasks = [];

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

    welcomeMessage.textContent = user?.name
        ? `Welcome, ${user.name}!`
        : "Welcome!";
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

    loginMessage.textContent = "";
    registerMessage.textContent = "";

    showLoginPage();
});

// DISPLAY TASKS
function displayTasks() {
    taskList.innerHTML = "";

    const total = tasks.length;
    const completed = tasks.filter(task => task.completed === true).length;
    const pending = total - completed;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;

    tasks.forEach(function(task) {
        const li = document.createElement("li");

        const span = document.createElement("span");
        span.textContent = task.task;

        if (task.completed) {
            span.style.textDecoration = "line-through";
        }

        const details = document.createElement("p");
        const priority = task.priority || "Medium";

        details.textContent = `Priority: ${priority}`;

        const priorityColors = {
            High: "#dc2626",
            Medium: "#d97706",
            Low: "#16a34a"
        };

        details.style.color = priorityColors[priority] || "#d97706";

        li.appendChild(span);
        li.appendChild(details);

        // EDIT TASK
        const editButton = document.createElement("button");
        editButton.textContent = "Edit";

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

            try {
                const response = await fetch(`${API_URL}/${task._id}`, {
                    method: "PUT",
                    headers: getHeaders(true),
                    body: JSON.stringify({
                        task: newTask.trim(),
                        priority: selectedPriority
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

        // COMPLETE / UNDO
        const completeButton = document.createElement("button");
        completeButton.textContent = task.completed ? "Undo" : "Complete";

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

        // DELETE
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async function() {
            if (!confirm("Are you sure you want to delete this task?")) return;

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

        li.appendChild(editButton);
        li.appendChild(completeButton);
        li.appendChild(deleteButton);

        taskList.appendChild(li);
    });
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

    } catch (error) {
        console.error("Backend Error:", error);
        alert("Unable to load tasks. Check backend connection.");
    }
}

// ADD TASK
addButton.addEventListener("click", async function() {
    const task = taskInput.value.trim();
    const priority = taskPriorityInput.value;

    if (!task) {
        alert("Please enter a task!");
        taskInput.focus();
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: getHeaders(true),
            body: JSON.stringify({
                task: task,
                priority: priority
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Task addition failed");
        }

        taskInput.value = "";
        taskPriorityInput.value = "Medium";

        await loadTasks();

    } catch (error) {
        console.error("Add Task Error:", error);
        alert(error.message);
    }
});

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
