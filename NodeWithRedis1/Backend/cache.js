export function createCache(redisClient) {
    // GET: Retrieve cached data
    async function get(key) {
        if (!redisClient.isReady) {
            console.warn("Redis Unavaliable.Skipping GET .");
            return null;
        }

        try {
            return await redisClient.get(key);
        } catch (error) {
            console.warn("Redis GET Failed.", error.message);
            return null;
        }
    }

    // SET: Store data with expiration
    async function set(key, value, ttl = 60) {
        if (!redisClient.isReady) {
            console.warn("Redis Unavaliable.Skipping SET .");
            return false;
        }

        try {
            await redisClient.set(key, value, { EX: ttl });
            return true;
        } catch (error) {
            console.warn("Redis SET Failed: ", error.message);
            return false;
        }
    }

    // DEL: Delete one or more cache keys
    async function del(...keys) {
        
        const flatKeys = keys.flat();

        if (flatKeys.length === 0) {
            return true;
        }

        if (!redisClient.isReady) {
            console.warn("Redis Unavailable. Skipping DEL.");
            return false;
        }

        try {
            await redisClient.del(flatKeys);
            return true;
        } catch (error) {
            console.warn("Redis DEL Failed: ", error.message);
            return false;
        }
    }

    async function delByPattern(pattern){
        if(!redisClient.isReady){
            console.warn("Redis Unavailable. Skipping pattern DEL .");
            return false;
        }

        try{
            let cursor = 0;
            do{
                const result = await redisClient.scan(cursor, {
                    MATCH: pattern,
                    COUNT: 100
                });

                cursor = result.cursor;

                if(result.keys.length > 0){
                    await redisClient.del(result.keys);
                }
            }while(cursor !== 0);
            return true;
        }catch(error){
            console.warn("Redis SCAN/DEL Failed: ", error.message);
            return false;
        }
    }
    return {
        get,
        set,
        del,
        delByPattern
    };
}

