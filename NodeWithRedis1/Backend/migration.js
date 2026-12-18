import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

async function migrate(){
    try{
        console.log("Connecting to PostgreSQL...");

        await pool.query(`
            CREATE TABLE IF NOT EXISTS product_categories (
                id UUID PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                created_at VARCHAR(100),
                updated_at VARCHAR(100)
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS products (
                id UUID PRIMARY KEY,
                product_category_id UUID REFERENCES product_categories(id),
                name VARCHAR(255) NOT NULL,
                price DECIMAL(10, 2),
                image TEXT,
                description TEXT,
                manufacturer VARCHAR(255),
                created_at VARCHAR(100),
                updated_at VARCHAR(100)
            );
        `);

        console.log("Tables created/verified.");

        const response = await fetch("https://jsonfakery.com/products");

        if(!response.ok){
            throw new Error(`API request failed: ${response.status}`);
        }

        const data = await response.json();
        const products = Array.isArray(data) ? data : data.products;

        for (const product of products) {
            if (product.product_category) {
                await pool.query(
                    `INSERT INTO product_categories (id, name, created_at, updated_at)
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT (id) DO NOTHING`,
                    [
                        product.product_category.id,
                        product.product_category.name,
                        product.product_category.created_at,
                        product.product_category.updated_at
                    ]
                );
            }

            await pool.query(
                `INSERT INTO products (
                    id, product_category_id, name, price, image, description, manufacturer, created_at, updated_at
                 )
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                 ON CONFLICT (id) DO NOTHING`,
                [
                    product.id,
                    product.product_category_id,
                    product.name,
                    product.price,
                    product.image,
                    product.description,
                    product.manufacturer,
                    product.created_at,
                    product.updated_at
                ]
            );
        }

        console.log(`Migration completed. Processed ${products.length} products.`);
    }catch(error){
        console.log("Migration Failed: ", error);
        process.exitCode = 1;
    }finally{
        await pool.end();
    }
}

migrate();