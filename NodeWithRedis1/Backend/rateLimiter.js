import { randomUUID } from "node:crypto";

// Lua script for rateLimiting logic .
const slidingWindowScript = `
    local key = KEYS[1]

    local now = tonumber(ARGV[1])
    local windowStart = tonumber(ARGV[2])
    local limit = tonumber(ARGV[3])
    local member = ARGV[4]
    local windowMs = tonumber(ARGV[5])

    --Remove the request outside the sliding window
    redis.call("ZREMRANGEBYSCORE", key, "-inf", windowStart)

    --Count request inside the window
    local count = redis.call("ZCARD",key)

    --Reject the request if limit has reached 
    if count >= limit then
        local oldest = redis.call("ZRANGE", key, 0, 0, "WITHSCORES")
        local retryAfter = math.ceil((tonumber(oldest[2]) + windowMs - now) / 1000)

        return {0, math.max(1, retryAfter)}
    end

    --Record the new request
    redis.call("ZADD", key, now, member)

    --Automatically remove inactive client keys 
    redis.call("PEXPIRE", key, windowMs)

    return{1, 0}
`;

export function createRateLimiter(
    redisClient,
    limit = 10,
    windowMs = 60_000
){
    return async function rateLimiter(req, res, next){
        // Fail open when Redis is unavailable
        if(!redisClient.isReady){
            console.warn("Redis unavailable. Skipping rate limit.");
            return next();
        }

        try{
            const now = Date.now();
            const windowStart = now - windowMs;
            const key = `rate-limit:products:${req.ip}`;
            const member = randomUUID();

            //Exceute the complete sliding-window operation automically
            const result = await redisClient.eval(
                slidingWindowScript,
                {
                    keys: [key],
                    arguments: [
                        String(now),
                        String(windowStart),
                        String(limit),
                        member,
                        String(windowMs)
                    ]
                }
            );

            const [allowed, retryAfter] = result;

            //Request is allowed
            if(Number(allowed) === 1){
                return next();
            }

            //Request limit rexeeded
            res.set("Retry-After", String(retryAfter));

            return res.status(429).json({
                message: "Too many requests. Please try again later.",
                retryAfter: Number(retryAfter)
            });
        }catch(error){
            //Redis dailure should not block legitimate requests
            console.warn("Rate Limiter Redis Error: ", error.message);
            return next();
        }
    };
}