const { MongoClient } = require("mongodb");
const fs = require("fs");
require("dotenv").config();

async function seed() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db("atelierDB");
        const lessons = JSON.parse(
            fs.readFileSync("lessons.json", "utf8")
        );

        await db.collection("Lessons").insertMany(lessons);

        console.log("10 lessons added successfully!");
    } finally {
        await client.close();
    }
}

seed().catch(console.error);