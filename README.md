# 🚀 Node.js Development Journey & Projects

Welcome to the **Node.js** master repository! This repo documents a step-by-step practical progression through backend web development — ranging from core Node.js fundamentals to enterprise ORMs, caching, database modeling, authentication, and containerized applications.

---

## 🛠️ Tech Stack & Tools

* **Runtime & Frameworks:** Node.js, Express.js, EJS, React, Vite, Tailwind CSS
* **Databases & ORMs:** MongoDB (Mongoose), PostgreSQL (`pg`), MySQL, Drizzle ORM
* **Caching, Rate Limiting & Queues:** Redis (Cache-Aside, Sorted Sets / Lua Sliding Window Rate Limiter, Queues, Hashsets, Session Expiration)
* **Security & Auth:** JWT, Bcrypt, Role-Based Access Control (RBAC), Cookies & Sessions
* **DevOps & Containers:** Docker, Docker Compose, Multi-Container Networking

---

## 📂 Repository Roadmap

### 1. 🟢 Core Fundamentals & Express
* **`01Basics_JS`** – Core JavaScript concepts for backend development.
* **`02FileSystemOperation`** – File system (`fs`) operations and file manipulation.
* **`03ExpressJSRoutingMiddelware`** – Express routing, request pipelines, and custom middleware.
* **`04FormHandlingSessionCookies`** – Form submission, session management, and cookies.

### 2. 🟡 Dynamic UI & Data Persistence
* **`05EJS_DynamicRouting`** – Server-side rendering with EJS templates and dynamic routes.
* **`06SimpleNotesMakingApp`** – Interactive notes-taking web application.
* **`07CRUD_MongoDB`** & **`08IUD_mongo_EJS`** – MongoDB integration using Mongoose for full CRUD workflows.

### 3. 🔴 Security, Authentication & Data Relations
* **`09BCRYPT_JWT`** – Secure password hashing with Bcrypt & stateless authentication using JWT.
* **`10Authentication_Aurthorization`** – Protected routes, user roles, and authorization logic.
* **`Authentication_Project`** – Express + EJS + MongoDB auth practice with Bcrypt password hashing and JWT cookies (`/create`, `/login`).
* **`11DataAssociation_mongoDB`** & **`12mini_DataAssociation`** – MongoDB schema relationships and data population.

### 4. ⚡ ORMs, Redis Caching & Real-World Apps
* **`13SCATCH`** – Full-stack e-commerce project with product uploads, user cart, and checkout.
* **`14Derizzle_ORM_MYSQL`** – Type-safe relational database management using **Drizzle ORM** & MySQL.
* **`15urlshortener`** – Full-stack URL Shortener service with click analytics.
* **`16nodeRedis`** – High-performance caching, background queues, and session timeouts with **Redis**.
* **`Drizzle_Admin_User_Auth`** – E-commerce backend featuring Admin/Seller roles & Drizzle ORM.
* **`todo-list-app`** – Modern web application fully containerized with **Docker**.

### 5. 🐳 Docker & Full-Stack Practice
* **`NodePractice`** – Containerized Express & EJS notes practice app covering file-system (`fs`) operations, cookies, and `Dockerfile` setup.
* **`MongoDBPractice`** – Containerized Express + Mongoose CRUD API connected to a MongoDB container over a Docker network.
* **`FullStackPractice`** – Three-container full-stack CRUD app combining:
  * **`Frontend/`** – React 19, Vite, Tailwind CSS, Axios, and React Context API (`UserContext`).
  * **`Backend/`** – Express 5 + Mongoose REST API (`/create`, `/read`, `/update`, `/delete/:id`) wired to MongoDB over Docker networking.
* **`NodeWithRedis1`** – Docker Compose stack (`postgres:16-alpine`, `redis:7-alpine`, `db-migrator`, and Express 5 `Backend/`) featuring automated product seeding (`migration.js`), Redis cache-aside reads (`/products`, `/products/:id`), cache invalidation (`PUT /products/:id`), fail-safe PostgreSQL fallback (`cache.js`), and an atomic Redis `ZSET` + Lua sliding window rate limiter (`rateLimiter.js`, `RATE_LIMITER_NOTES.md`).

### 📚 Notes & Assets
* **`Node Notes`** – OneNote study notebooks covering Node.js concepts.
* **`files`** – Sample static/practice files used across exercises.

---

## 💻 Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Rahul-dusane/Node-js.git
   cd Node-js
   ```

2. **Run any single-folder project:**
   ```bash
   cd <folder-name>
   npm install
   npm start
   ```

3. **Run `FullStackPractice` (Backend + Frontend):**
   ```bash
   # Terminal 1 - Backend
   cd FullStackPractice/Backend
   npm install
   npm run dev

   # Terminal 2 - Frontend
   cd FullStackPractice/Frontend
   npm install
   npm run dev
   ```

4. **Run `NodeWithRedis1` (Docker Compose with PostgreSQL & Redis):**
   ```bash
   cd NodeWithRedis1
   docker compose up --build -d
   ```

---

✨ *Happy Coding!*
