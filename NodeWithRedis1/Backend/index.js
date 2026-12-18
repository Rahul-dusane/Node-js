import express from "express"
import pg from "pg";
import { createClient } from "redis";

const app = express();
const { Pool } = pg;
app.use(express.json());

const PORT = process.env.PORT || 3000;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

const redis = createClient({
    url: process.env.REDIS_URL
});

redis.on("error", (err) => {
    console.error("Redis Error: ", err);
});

async function startServer() {
    try {
        await pool.query("SELECT 1");
        console.log("PostgreSQL Connected .");

        await redis.connect();
        console.log("Redis Connected .");

        app.get("/", (req, res) => {
            res.json({
                Message: "Node.js API Is Running Successfully.."
            });
        });

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server Running On Port ${PORT}`);
        });

    } catch (error) {
        console.log("Startup Failed: ", error);
        process.exit(1);
    }
}

startServer();