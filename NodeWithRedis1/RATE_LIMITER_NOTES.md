# Sliding Window Rate Limiter — Detailed Notes (`Redis ZSET + Lua`)

These notes explain every concept, Redis command, and production detail behind the **Sliding Window Rate Limiter** in `NodeWithRedis1`, using `rate-limit:products:192.168.1.10` as a concrete example.

---

## 1. What Rate Limiting Is & Why We Use It

Rate limiting restricts how many requests a single client (identified by IP, user ID, or API key) can make within a time window.

- **Protects infrastructure:** Prevents bots, scrapers, brute-force attacks, or buggy frontend `useEffect` loops from exhausting Node.js, PostgreSQL, or Redis.
- **Standard HTTP status:** Rejected requests return **`429 Too Many Requests`**.
- **`Retry-After` response header:** Tells the client *exactly how many seconds* to wait before retrying instead of guessing and hammering the API again.

**Project requirements:**
- Limit: **10 requests per IP**
- Window: **60 seconds (`60_000` ms)**
- 11th request within 60s → **`429 Too Many Requests`** + `Retry-After` header
- If Redis is down → **Fail Open** (allow requests through so the API stays up)

---

## 2. Fixed Window vs. Sliding Window Log (Why `ZSET` Instead of `INCR`)

### Fixed Window (`INCR` + `EXPIRE 60`) — The Boundary Burst Problem
If counters reset on fixed minute boundaries (`10:00:00–10:00:59`, `10:01:00–10:01:59`):
- Client sends **10 requests at `10:00:59`** → allowed.
- Window resets at `10:01:00`.
- Client sends **10 more requests at `10:01:00`** → allowed.
- **Result:** **20 requests in 2 seconds** (2× your intended limit).

### Sliding Window Log (Redis `ZSET`) — True Rolling Window
Instead of one counter per clock minute, we record each request's timestamp in a **Redis Sorted Set (`ZSET`)**.
- Whenever a request arrives at `now`, we inspect the rolling window **`[now - 60_000, now]`**.
- In the same burst example, at `10:01:00` all 10 requests from `10:00:59` are still inside the last 60 seconds, so request #11 is **rejected**.
- **Memory tradeoff:** Stores up to `limit` entries per active IP. Very cheap for `limit = 10`; for very high limits (e.g., `100,000` req/min per user), systems switch to a **Sliding Window Counter** or **Token Bucket** to reduce RAM usage.

---

## 3. Anatomy of the Redis Key: `rate-limit:products:192.168.1.10`

Each client IP gets its own `ZSET` key scoped to the protected endpoint group:

```text
Key:    rate-limit:products:192.168.1.10
Type:   Sorted Set (ZSET)
```

Every allowed request adds one entry `(score, member)` to that `ZSET`:

| Part | Value Example | Why |
| :--- | :--- | :--- |
| **Key** | `rate-limit:products:192.168.1.10` | Isolates counters per endpoint group (`products`) and per client IP (`192.168.1.10`). |
| **Score** | `1798442213450` (`Date.now()` in ms) | Keeps entries sorted chronologically so Redis can range-delete and range-query by time in $O(\log N + M)$. |
| **Member** | `"9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"` (`randomUUID()`) | **Unique per request.** If we used `String(now)` as the member, two concurrent requests in the *same millisecond* would overwrite each other in the `ZSET` and only count as 1 request! |

---

## 4. Every Redis Command Used (Step-by-Step)

Suppose client `192.168.1.10` sends a request at `now = 1000000` ms with `windowMs = 60000` ms (`windowStart = now - windowMs = 940000` ms) and `limit = 10`:

### Step 1: Clean up expired timestamps
```redis
ZREMRANGEBYSCORE rate-limit:products:192.168.1.10 -inf 940000
```
- Removes all entries whose score (timestamp) is `<= windowStart` (`-inf` up to `940000`).
- Only requests made within the last 60 seconds remain in the set.

### Step 2: Count requests inside the active window
```redis
ZCARD rate-limit:products:192.168.1.10
```
- Returns the **cardinality** (total number of members) currently in the sorted set in **$O(1)$** time.
- If `ZCARD` returns `< 10`, the request is allowed.
- If `ZCARD` returns `>= 10`, the request is blocked.

### Step 3A (If Blocked, `count >= 10`): Calculate `Retry-After`
```redis
ZRANGE rate-limit:products:192.168.1.10 0 0 WITHSCORES
```
- Because a `ZSET` is sorted from lowest score (oldest timestamp) to highest score (newest timestamp), index `0 0` fetches the **oldest** request still inside the 60s window.
- In Redis Lua, `WITHSCORES` returns a 1-indexed array:
  - `oldest[1]` → member UUID
  - `oldest[2]` → score (oldest timestamp in ms)
- **Why the oldest timestamp?** That oldest request is the **first** one that will fall out of the 60-second window and free up a slot.
- **Formula:**
  ```lua
  local retryAfter = math.ceil((tonumber(oldest[2]) + windowMs - now) / 1000)
  return {0, math.max(1, retryAfter)}
  ```
  - `oldest[2] + windowMs` = exact ms timestamp when the oldest request expires.
  - Subtract `now` = ms left to wait.
  - Divide by `1000` and `math.ceil` = whole seconds to wait (`Retry-After` HTTP header expects integer seconds).
  - `math.max(1, retryAfter)` guarantees we never return `0` or a negative number due to rounding/timing.
- **Crucial rule:** Rejected requests are **NOT** added with `ZADD`. If rejected requests were recorded, a client retrying every second would keep extending their own block forever.

### Step 3B (If Allowed, `count < 10`): Record the request & set TTL
```redis
ZADD rate-limit:products:192.168.1.10 1000000 "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
PEXPIRE rate-limit:products:192.168.1.10 60000
```
- `ZADD` inserts the new request with score = `now` (ms) and member = `randomUUID()`.
- `PEXPIRE` sets a **millisecond TTL** (`60000` ms) on the entire key. If `192.168.1.10` goes idle for 60 seconds, Redis automatically deletes the key so inactive IPs never leak memory.

---

## 5. Timeline Walkthrough (Requests 1 to 11)

| Time | Action | `ZREMRANGEBYSCORE` removes | `ZCARD` before `ZADD` | Decision | `ZCARD` after |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `10:00:00` | Req #1 | nothing | `0` | Allowed (`ZADD`) | `1` |
| `10:00:10` | Req #2 | nothing | `1` | Allowed (`ZADD`) | `2` |
| ... | ... | ... | ... | ... | ... |
| `10:00:59` | Req #10 | nothing | `9` | Allowed (`ZADD`) | `10` |
| `10:01:00.000` | Req #11 | `< 10:00:00.000` (Req #1 at `10:00:00`? Wait: if Req #1 was at `10:00:00.500`, still inside!) | `10` | **Blocked (`429`)** | `10` (Req #11 not added) |
| `10:01:01` | Req #12 | Removes Req #1 (`<= 10:00:01`) | `9` | Allowed (`ZADD`) | `10` |

Notice how `10:01:00` behaves:
- If Req #1 happened at `10:00:00.000` and Req #11 arrives at `10:01:00.000`, `windowStart = 10:00:00.000`, and `ZREMRANGEBYSCORE key -inf 10:00:00.000` removes Req #1 (since score ranges are inclusive by default in Redis).
- If Req #1 happened at `10:00:00.200` and Req #11 arrives at `10:00:59.900`, Req #1 is still in the window → `ZCARD = 10` → `429` with `Retry-After: 1`.

---

## 6. Why We Use a Redis Lua Script (`redisClient.eval`)

### The Race Condition Problem Without Lua
Suppose `rate-limit:products:192.168.1.10` currently has `9` requests, and **5 concurrent requests** arrive from `192.168.1.10` at the same millisecond:
1. All 5 Node.js async handlers run `await redis.zCard(key)` → all 5 read `9`.
2. All 5 see `9 < 10` → all 5 run `await redis.zAdd(...)`.
3. Result: **14 requests allowed** instead of 10!

### How Lua Solves It
- Redis executes commands on a **single thread**.
- When you send a Lua script via `redisClient.eval(script, { keys, arguments })`, Redis runs the entire script **atomically from start to finish** without interleaving any other client's commands.
- **Extra benefit:** 1 network round-trip instead of 4 separate round-trips (`ZREMRANGEBYSCORE`, `ZCARD`, `ZADD`, `PEXPIRE`).
- Note: All values in `KEYS[...]` and `ARGV[...]` arrive in Lua as **strings**, which is why the script calls `tonumber(...)` on `now`, `windowStart`, `limit`, `windowMs`, and `oldest[2]`.

---

## 7. Fail-Open vs. Fail-Closed (Redis Outage Behavior)

In `rateLimiter.js`:
```js
if (!redisClient.isReady) {
    console.warn("Redis unavailable. Skipping rate limit.");
    return next();
}
```
And inside `catch (error)`:
```js
console.warn("Rate Limiter Redis Error:", error.message);
return next();
```

- **Fail-Open (used here for `/products`):** If Redis is down or errors out, let traffic through to PostgreSQL (`next()`). Rate limiting is a protection layer—a Redis outage shouldn't break product browsing for legitimate shoppers.
- **Fail-Closed (alternative for sensitive routes):** On login, OTP, password reset, or payment endpoints, blocking requests (`503`) when Redis is down prevents attackers from bypassing brute-force protection during a cache outage.

---

## 8. Production Details

### 1. Distributed Consistency Across Multiple Node Instances
Because rate-limit state lives in **shared Redis** rather than a local JavaScript `Map()`, running 3 or 10 copies of `node-api` behind a load balancer still enforces **one combined limit of 10 requests / 60s per IP**.

### 2. Reverse Proxies & `trust proxy` (`req.ip`)
When Express sits behind Nginx, Cloudflare, or an AWS Load Balancer:
- Without `trust proxy`, `req.ip` is the **proxy's internal IP** (e.g., `172.18.0.1`). Every user shares one key (`rate-limit:products:172.18.0.1`), so one noisy user triggers `429` for everyone!
- Fix: configure `app.set("trust proxy", 1)` (the exact number of trusted proxies in front of Express) so `req.ip` reads the real client IP from `X-Forwarded-For`.
- Avoid `app.set("trust proxy", true)` in public production apps—an attacker can forge a fake `X-Forwarded-For: 1.2.3.4` header on every request to bypass the rate limiter.

### 3. Middleware Registration Order
Register `app.use("/products", rateLimiter)` **before** defining `/products`, `/products/:id`, and `PUT /products/:id`:
- Protects all three `/products*` endpoints (`GET` and `PUT`)—including cache hits—before any Redis cache lookup or PostgreSQL query runs.
- Leaves `/` (healthcheck) unthrottled.

---

## 9. `redis-cli` Debugging Commands for `rate-limit:products:192.168.1.10`

Connect to your Redis container:
```powershell
docker exec -it redis-cache redis-cli
```

Useful commands to inspect or reset a key:
```redis
# List all active rate-limit keys
SCAN 0 MATCH rate-limit:* COUNT 100

# Count requests currently in the window for 192.168.1.10
ZCARD rate-limit:products:192.168.1.10

# View all stored request UUIDs and their millisecond timestamps
ZRANGE rate-limit:products:192.168.1.10 0 -1 WITHSCORES

# Check remaining expiration time in milliseconds
PTTL rate-limit:products:192.168.1.10

# Manually clear the limit for testing
DEL rate-limit:products:192.168.1.10
```

---

## 10. Quick Interview Q&A Cheat Sheet

1. **Why `ZSET` instead of `INCR` + `EXPIRE`?**
   `INCR` + `EXPIRE` is a fixed window and allows a 2× traffic spike across window boundaries (`10:00:59` + `10:01:00`). A `ZSET` tracks individual timestamps for a true sliding window.
2. **Why `randomUUID()` as the `ZSET` member instead of `Date.now()`?**
   `ZSET` members must be unique. Two requests in the same millisecond have the same `Date.now()`, so using the timestamp as the member would overwrite the previous entry and undercount concurrent requests.
3. **Why use a Lua script?**
   To execute `ZREMRANGEBYSCORE`, `ZCARD`, `ZRANGE`/`ZADD`, and `PEXPIRE` atomically in one round-trip, eliminating race conditions under concurrent requests.
4. **Why `ZRANGE key 0 0 WITHSCORES` when rejected?**
   Index `0` holds the oldest timestamp in the window—the first entry that will expire—allowing exact calculation of `Retry-After` in seconds.
5. **Why not `ZADD` rejected requests?**
   Logging blocked requests would keep refilling the window and lock out a retrying user indefinitely.
6. **Why fail open here?**
   So a Redis failure degrades gracefully (PostgreSQL still serves `/products`) instead of taking down the entire API.
