import express from "express"
import pg from "pg";
import { createClient } from "redis";
import { createCache } from "./cache.js";
import { createRateLimiter } from "./rateLimiter.js";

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

const cache = createCache(redis);

const rateLimiter = createRateLimiter(redis, 10, 60_000);

async function startServer() {
    try {
        await pool.query("SELECT 1");
        console.log("PostgreSQL Connected .");

        try {
            await redis.connect();
            console.log("Redis Connected .");
        } catch (error) {
            console.warn("Redis unavailable, running with PostgreSQL fallback:", error.message);
        }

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

app.get("/products", rateLimiter, async (req, res) => {
    try {
        const category = req.query.category || req.body?.category;

        //Each time data is been accessed by the DB only the cachekey will be generated based on the category .
        const cacheKey = `product:category:${category || 'all'}`;

        //Check that whether reqiured data exsist in the redis or not . 
        const checkProducts = await cache.get(cacheKey);

        //If data exsist in the redis then return the data .
        if (checkProducts) {
            return res.status(200).json({
                source: "cache",
                products: JSON.parse(checkProducts)
            });
        }

        //Database query to find the data .
        let query = `SELECT
                p.id,
                p.name,
                p.price,
                p.image,
                p.description,
                p.manufacturer,
                c.name AS category
            FROM products p
            LEFT JOIN product_categories c
                ON p.product_category_id = c.id`;

        const value = [];


        if (category) {
            query += ` WHERE LOWER(c.name) = LOWER($1)`;
            value.push(category);
        }

        //Query will be exsicuted if the data is not in the redis .
        const result = await pool.query(query, value);

        //After query exsicution the data will stored into the redis cache .
        await cache.set(
            cacheKey,
            JSON.stringify(result.rows), // Redis stores strings. PostgreSQL returns JavaScript objects in result.rows. We convert those objects into a string before storing them.
            60     // In 60s each data will get expire .
        );

        //Data wll be returned from the database .
        res.status(200).json({
            source: "Database",
            products: result.rows
        });

    } catch (error) {
        //Print and return error .
        console.log("Get Product Error: ", error);

        res.status(500).json({
            message: "Internal Server Error ."
        });
    }
});

app.get("/products/:id", rateLimiter, async (req, res) => {
    try {
        const uuid = req.params.id.toLowerCase();


        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

        if (!uuidRegex.test(uuid)) {
            return res.status(400).json({ message: "Invalid product ID format." });
        }

        const cacheKey = `product:${uuid}`;

        const cacheProducts = await cache.get(cacheKey);

        if (cacheProducts) {
            return res.status(200).json({
                source: "cache",
                product: JSON.parse(cacheProducts)
            });
        }

        let query = `SELECT
                p.id,
                p.name,
                p.price,
                p.image,
                p.description,
                p.manufacturer,
                c.name AS category
            FROM products p
            LEFT JOIN product_categories c
                ON p.product_category_id = c.id
                WHERE p.id = $1`;

        const result = await pool.query(query, [uuid]);

        if (result.rowCount === 0) {
            return res.status(404).json({
                source: "Database",
                message: "Product Not Found ."
            });
        }

        const product = result.rows[0];

        await cache.set(
            cacheKey,
            JSON.stringify(product),
            60
        );

        res.status(200).json({
            source: "Database",
            product
        });

    } catch (error) {
        //Print and return error .
        console.log("Get Product Error: ", error);

        res.status(500).json({
            message: "Internal Server Error ."
        });
    }
});

app.put("/products/:id", rateLimiter, async (req, res) => {
    try {
        const uuid = req.params.id.toLowerCase();

        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

        if (!uuidRegex.test(uuid)) {
            return res.status(400).json({
                message: "Invalid Product Id Format ."
            });
        }

        const allowedFields = [
            "name",
            "price",
            "image",
            "description",
            "manufacturer",
            "product_category_id"
        ];

        const update = [];
        const value = [];

        for (const field of allowedFields) {
            if (req.body?.[field] != undefined) {
                value.push(req.body[field]);
                update.push(`${field} = $${value.length}`);
            }
        }

        if (update.length === 0) {
            return res.status(400).json({
                message: "No Valid Fields Provided For Update ."
            });
        }

        value.push(uuid);

        const query = `
            UPDATE products
            SET ${update.join(", ")}
            WHERE id = $${value.length}
            RETURNING *
        `;

        const result = await pool.query(query, value);

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Product Not Found"
            });
        }

        const updatedProduct = result.rows[0];

        await cache.del(`product:${uuid}`);
        await cache.delByPattern("product:category:*");

        res.status(200).json({
            message: "Product updated successfully.",
            product: updatedProduct
        });

    } catch (error) {
        console.error("Update Product Error:", error);

        res.status(500).json({
            message: "Internal Server Error."
        });
    }
});


startServer();