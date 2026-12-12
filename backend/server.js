
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const Task = require("./models/Task");
const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/authMiddleware");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Request Debugging
app.use((req, res, next) => {
    console.log("REQUEST:", req.method, req.url);
    next();
});

// Home Route
app.get("/", (req, res) => {
    res.status(200).send(
        "Student Task Manager Backend is Running!"
    );
});

// Authentication Routes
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
        const { task, priority } = req.body;

        if (!task || !task.trim()) {
            return res.status(400).json({
                message: "Task name is required"
            });
        }

        const newTask = new Task({
            task: task.trim(),
            priority: priority || "Medium",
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
        const { task, priority } = req.body;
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

// CONNECT MONGODB ATLAS AND START SERVER
const startServer = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error(
                "MONGODB_URI environment variable is missing"
            );
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB Atlas Connected Successfully");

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
