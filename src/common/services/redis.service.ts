import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

interface MemoryEntry {
  value: string;
  expiresAt?: number;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private isConnected = false;
  private readonly fallbackMap = new Map<string, MemoryEntry>();

  async onModuleInit() {
    const url = process.env.REDIS_URL;
    if (!url) {
      this.logger.warn('REDIS_URL not configured — using in-memory fallback (dev/test mode)');
      return;
    }

    try {
      this.client = new Redis(url, {
        maxRetriesPerRequest: 2,
        enableReadyCheck: true,
        lazyConnect: true,
        retryStrategy: (times) => Math.min(times * 250, 3000),
      });

      this.client.on('ready', () => {
        this.isConnected = true;
        this.logger.log(`Redis connected (${url})`);
      });
      this.client.on('error', (err) => {
        this.isConnected = false;
        this.logger.warn(`Redis connection warning: ${err.message}`);
      });

      await this.client.connect();
      this.isConnected = true;
    } catch (err: any) {
      this.isConnected = false;
      this.logger.warn(`Redis unavailable at startup (${err?.message || err}) — falling back gracefully`);
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
    }
  }

  get available(): boolean {
    return Boolean(this.client && this.isConnected);
  }

  async ping(): Promise<{ status: 'OK' | 'FALLBACK' | 'ERROR'; latencyMs: number }> {
    const start = Date.now();
    if (!this.client) {
      return { status: 'FALLBACK', latencyMs: 0 };
    }
    try {
      const pong = await this.client.ping();
      return { status: pong === 'PONG' ? 'OK' : 'ERROR', latencyMs: Date.now() - start };
    } catch {
      return { status: 'ERROR', latencyMs: Date.now() - start };
    }
  }

  private getMem(key: string): string | null {
    const entry = this.fallbackMap.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.fallbackMap.delete(key);
      return null;
    }
    return entry.value;
  }

  async get(key: string): Promise<string | null> {
    if (this.available && this.client) {
      try {
        return await this.client.get(key);
      } catch {
        // fallback below
      }
    }
    return this.getMem(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.available && this.client) {
      try {
        if (ttlSeconds && ttlSeconds > 0) {
          await this.client.set(key, value, 'EX', ttlSeconds);
        } else {
          await this.client.set(key, value);
        }
        return;
      } catch {
        // fallback below
      }
    }
    this.fallbackMap.set(key, {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
    });
  }

  async del(key: string): Promise<void> {
    if (this.available && this.client) {
      try {
        await this.client.del(key);
      } catch {
        // ignore
      }
    }
    this.fallbackMap.delete(key);
  }

  async acquireLock(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    if (this.available && this.client) {
      try {
        const res = await this.client.set(key, value, 'EX', ttlSeconds, 'NX');
        return res === 'OK';
      } catch {
        // fallback below
      }
    }
    if (this.getMem(key) !== null) return false;
    this.fallbackMap.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
    return true;
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    if (this.available && this.client) {
      try {
        const val = await this.client.incr(key);
        if (val === 1) {
          await this.client.expire(key, ttlSeconds);
        }
        return val;
      } catch {
        // fallback below
      }
    }
    const existing = Number(this.getMem(key) || '0') + 1;
    await this.set(key, String(existing), ttlSeconds);
    return existing;
  }

  async geoAdd(key: string, lng: number, lat: number, member: string): Promise<void> {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (lat < -85 || lat > 85 || lng < -180 || lng > 180) return;
    if (this.available && this.client) {
      try {
        await this.client.geoadd(key, lng, lat, member);
      } catch {
        // non-fatal
      }
    }
  }
}
