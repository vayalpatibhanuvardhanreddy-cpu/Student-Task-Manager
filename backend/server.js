
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cron = require("node-cron");

const Task = require("./models/Task");

const sendReminderEmail = require("./config/mailer");

const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/authMiddleware");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    console.log("REQUEST:", req.method, req.url);
    next();
});

app.get("/", (req, res) => {
    res.status(200).send(
        "Student Task Manager Backend is Running!"
    );
});

app.use("/api/auth", authRoutes);

// GET ALL TASKS
app.get("/api/tasks", authMiddleware, async (req, res) => {
    try {
        const tasks = await Task.find({
            user: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json(tasks);
    } catch (error) {
        console.error("GET TASK ERROR:", error);
        res.status(500).json({ message: error.message });
    }
});

// ADD TASK
app.post("/api/tasks", authMiddleware, async (req, res) => {
    try {
        const { task, priority, endDate } = req.body;

        if (!task || !task.trim()) {
            return res.status(400).json({
                message: "Task name is required"
            });
        }

        const newTask = new Task({
            task: task.trim(),
            priority: priority || "Medium",
            endDate: endDate || null,
            completed: false,
            user: req.user.id
        });

        const savedTask = await newTask.save();

        res.status(201).json(savedTask);
    } catch (error) {
        console.error("ADD TASK ERROR:", error);
        res.status(400).json({ message: error.message });
    }
});

// UPDATE TASK
app.put("/api/tasks/:id", authMiddleware, async (req, res) => {
    try {
        const { task, priority, endDate } = req.body;
        const updates = {};

        if (task !== undefined) {
            if (!task.trim()) {
                return res.status(400).json({
                    message: "Task name is required"
                });
            }

            updates.task = task.trim();
        }

        if (priority !== undefined) {
            updates.priority = priority;
        }

        if (endDate !== undefined) {
            updates.endDate = endDate || null;
            updates.reminderOneDaySent = false;
            updates.reminderDueDateSent = false;
        }

        const updatedTask = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json(updatedTask);
    } catch (error) {
        console.error("UPDATE TASK ERROR:", error);
        res.status(400).json({ message: error.message });
    }
});

// COMPLETE / UNDO TASK
app.patch("/api/tasks/:id", authMiddleware, async (req, res) => {
    try {
        if (typeof req.body.completed !== "boolean") {
            return res.status(400).json({
                message: "Completed must be true or false"
            });
        }

        const updatedTask = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            {
                completed: req.body.completed
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json(updatedTask);
    } catch (error) {
        console.error("COMPLETE TASK ERROR:", error);
        res.status(400).json({ message: error.message });
    }
});

// DELETE TASK
app.delete("/api/tasks/:id", authMiddleware, async (req, res) => {
    try {
        const deletedTask = await Task.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!deletedTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task deleted successfully"
        });
    } catch (error) {
        console.error("DELETE TASK ERROR:", error);
        res.status(400).json({ message: error.message });
    }
});

// DATE HELPERS
const getToday = () => {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
};

const getDateKey = (date) => {
    return new Date(date).toISOString().slice(0, 10);
};

const getPreviousDate = (dateKey) => {
    const date = new Date(`${dateKey}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() - 1);
    return date.toISOString().slice(0, 10);
};

// EMAIL REMINDER SCHEDULER
const checkTaskReminders = async () => {
    try {
        const today = getToday();

        const tasks = await Task.find({
            completed: false,
            endDate: { $ne: null }
        }).populate("user", "name email");

        for (const task of tasks) {
            try {
                if (!task.user || !task.user.email) {
                    continue;
                }

                const deadline = getDateKey(task.endDate);
                const oneDayBefore = getPreviousDate(deadline);

                // One day before deadline
                if (
                    today === oneDayBefore &&
                    !task.reminderOneDaySent
                ) {
                    await sendReminderEmail(
                        task.user.email,
                        "Task Reminder - Due Tomorrow",
                        `Hello ${task.user.name},

Your task "${task.task}" is due tomorrow (${deadline}).

Please complete it on time.

Student Task Manager`
                    );

                    task.reminderOneDaySent = true;
                    await task.save();

                    console.log("One-day reminder sent:", task.task);
                }

                // On deadline day
                if (
                    today === deadline &&
                    !task.reminderDueDateSent
                ) {
                    await sendReminderEmail(
                        task.user.email,
                        "Task Due Today",
                        `Hello ${task.user.name},

Your task "${task.task}" is due today (${deadline}).

Please complete it today.

Student Task Manager`
                    );

                    task.reminderDueDateSent = true;
                    await task.save();

                    console.log("Due-date reminder sent:", task.task);
                }
            } catch (error) {
                console.error(
                    "REMINDER EMAIL ERROR:",
                    task.task,
                    error.message
                );
            }
        }
    } catch (error) {
        console.error("REMINDER SCHEDULER ERROR:", error.message);
    }
};

// CONNECT MONGODB AND START SERVER
const startServer = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error(
                "MONGODB_URI environment variable is missing"
            );
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB Atlas Connected Successfully");

        cron.schedule(
            "0 9 * * *",
            checkTaskReminders,
            {
                timezone: "Asia/Kolkata"
            }
        );

        console.log("Email reminder scheduler started");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error(
            "MongoDB Connection Error:",
            error.message
        );
        process.exit(1);
    }
};

startServer();
