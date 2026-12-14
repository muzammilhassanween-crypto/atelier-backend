
const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");
require("dotenv").config();

// Create the Express application
const app = express();

// Allow requests from the frontend
app.use(cors());

// Allow the server to read JSON data
app.use(express.json());

const path = require("path");

// Serve lesson images
app.use("/images", express.static(path.join(__dirname, "images")));

// Handle missing images
app.use("/images", (req, res) => {
    res.status(404).json({
        message: "Image not found"
    });
});

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Test endpoint
app.get("/", (req, res) => {
    res.send("ATELIER Backend Server is Running!");
});

const client = new MongoClient(process.env.MONGODB_URI);

async function connectDB() {
    try {
        await client.connect();
        console.log("MongoDB Atlas Connected Successfully!");

        const db = client.db("atelierDB");
        app.locals.db = db;


console.log("Database:", db.databaseName);
console.log("Collections:", (await db.listCollections().toArray()).map(c => c.name));
console.log("Lesson count:", await db.collection("Lessons").countDocuments());
    } catch (error) 
    
    
    {
        console.error("MongoDB Connection Failed:", error.message);
        process.exit(1);
    }
}
// GET all lessons from MongoDB
app.get("/lessons", async (req, res) => {
    try {
        const db = app.locals.db;

        const lessons = await db
            .collection("Lessons")
            .find({})
            .toArray();

        res.json(lessons);

    } catch (error) {
        console.error("Error fetching lessons:", error);
        res.status(500).json({
            message: "Failed to fetch lessons"
        });
    }
});



app.post("/orders", async (req, res) => {
    try {
        const db = app.locals.db;
        const { name, phone, lessonIds } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof phone !== "string" ||
            !/^[0-9]+$/.test(phone) ||
            !Array.isArray(lessonIds) ||
            lessonIds.length === 0 ||
            !lessonIds.every(Number.isInteger)
        ) {
            return res.status(400).json({
                message: "Invalid order details"
            });
        }

        const order = {
            name: name.trim(),
            phone,
            lessonIds,
            numberOfSpaces: lessonIds.length
        };

        const result = await db.collection("orders").insertOne(order);

        res.status(201).json({
            message: "Order saved successfully",
            orderId: result.insertedId
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to save order"
        });
    }
});


app.put("/lessons/:id", async (req, res) => {
    try {
        const db = app.locals.db;
        const id = Number(req.params.id);
        const updates = req.body;

        if (!Number.isInteger(id) || id < 1 ||
            !updates || typeof updates !== "object" ||
            Array.isArray(updates) ||
            Object.keys(updates).length === 0 ||
            Object.keys(updates).some(key => key.startsWith("$") || key.includes("."))) {
            return res.status(400).json({
                message: "Invalid lesson ID or update data"
            });
        }

        if ("space" in updates &&
            (!Number.isInteger(updates.space) || updates.space < 0)) {
            return res.status(400).json({
                message: "Spaces must be a non-negative integer"
            });
        }

        const result = await db.collection("Lessons").updateOne(
            { id: id },
            { $set: updates }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Lesson not found"
            });
        }

        res.json({
            message: "Lesson updated successfully"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to update lesson"
        });
    }
});

// Set the server port
const PORT = process.env.PORT || 3000;

// Start the server


async function startServer() {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

startServer();