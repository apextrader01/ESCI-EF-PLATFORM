import Redis from 'ioredis';

class InMemoryCache {
  private store = new Map<string, { value: string; expiresAt?: number }>();

  async get(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, mode?: string, duration?: number): Promise<'OK'> {
    let expiresAt: number | undefined;
    if (mode === 'EX' && duration) {
      expiresAt = Date.now() + duration * 1000;
    } else if (mode === 'PX' && duration) {
      expiresAt = Date.now() + duration;
    }
    this.store.set(key, { value, expiresAt });
    return 'OK';
  }

  async setnx(key: string, value: string): Promise<number> {
    const existing = await this.get(key);
    if (existing !== null) return 0;
    this.store.set(key, { value });
    return 1;
  }

  async del(key: string): Promise<number> {
    const deleted = this.store.delete(key);
    return deleted ? 1 : 0;
  }
}

let redisClient: any;
let isRedisConnected = false;
const cacheStore = new InMemoryCache();

try {
  const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
  const client = new Redis(REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });

  client.on('connect', () => {
    isRedisConnected = true;
    console.log('⚡ Connected to Redis Pub/Sub & Session Cache');
  });

  client.on('error', () => {
    isRedisConnected = false;
  });

  redisClient = client;
} catch {
  redisClient = cacheStore;
}

export const sessionManager = {
  // Bind single device per user. If logged in elsewhere, previous device is replaced.
  async bindUserDevice(userId: string, deviceId: string, ttlSeconds: number = 60 * 60 * 24 * 7): Promise<void> {
    const key = `session:device:${userId}`;
    try {
      if (isRedisConnected) {
        await redisClient.set(key, deviceId, 'EX', ttlSeconds);
      } else {
        await cacheStore.set(key, deviceId, 'EX', ttlSeconds);
      }
    } catch {
      await cacheStore.set(key, deviceId, 'EX', ttlSeconds);
    }
  },

  async setUserActiveDevice(userId: string, deviceId: string, ttlSeconds: number = 60 * 60 * 24 * 7): Promise<void> {
    return this.bindUserDevice(userId, deviceId, ttlSeconds);
  },

  async validateUserDevice(userId: string, deviceId: string): Promise<boolean> {
    const key = `session:device:${userId}`;
    let boundDeviceId: string | null = null;
    try {
      if (isRedisConnected) {
        boundDeviceId = await redisClient.get(key);
      } else {
        boundDeviceId = await cacheStore.get(key);
      }
    } catch {
      boundDeviceId = await cacheStore.get(key);
    }
    // If no device bound yet, allow and auto-bind
    if (!boundDeviceId) return true;
    return boundDeviceId === deviceId;
  },

  async invalidateUserSession(userId: string): Promise<void> {
    const key = `session:device:${userId}`;
    try {
      if (isRedisConnected) {
        await redisClient.del(key);
      } else {
        await cacheStore.del(key);
      }
    } catch {
      await cacheStore.del(key);
    }
  }
};

export const redisLock = {
  async acquire(lockKey: string, ttlSeconds: number = 30): Promise<boolean> {
    try {
      if (isRedisConnected) {
        const res = await redisClient.set(lockKey, 'locked', 'EX', ttlSeconds, 'NX');
        return res === 'OK';
      }
      const current = await cacheStore.get(lockKey);
      if (current) return false;
      await cacheStore.set(lockKey, 'locked', 'EX', ttlSeconds);
      return true;
    } catch {
      const current = await cacheStore.get(lockKey);
      if (current) return false;
      await cacheStore.set(lockKey, 'locked', 'EX', ttlSeconds);
      return true;
    }
  },

  async release(lockKey: string): Promise<void> {
    try {
      if (isRedisConnected) {
        await redisClient.del(lockKey);
      } else {
        await cacheStore.del(lockKey);
      }
    } catch {
      await cacheStore.del(lockKey);
    }
  },

  async get(key: string): Promise<string | null> {
    try {
      if (isRedisConnected) return await redisClient.get(key);
      return await cacheStore.get(key);
    } catch {
      return await cacheStore.get(key);
    }
  },

  async set(key: string, val: string, ttlSeconds: number = 3600): Promise<void> {
    try {
      if (isRedisConnected) {
        await redisClient.set(key, val, 'EX', ttlSeconds);
      } else {
        await cacheStore.set(key, val, 'EX', ttlSeconds);
      }
    } catch {
      await cacheStore.set(key, val, 'EX', ttlSeconds);
    }
  }
};

export default redisClient;
