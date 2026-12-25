import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Put,
} from '@nestjs/common';

import { Redis } from 'ioredis';
import { MenuService } from './menu.service.js';

// Connect to Redis
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');

@Controller('v1/restaurants/:rid/menu')
export class MenuController {
  constructor(private readonly menus: MenuService) {}

  @Get()
  async get(@Param('rid', ParseIntPipe) rid: number) {
    const key = `menu:${rid}`;
    const lockKey = `lock:${key}`;

    // 1. Check cache first
    const cached = await redis.get(key);
    if (cached) {
      return JSON.parse(cached);
    }

    // 2. Try to acquire the lock
    const lockToken = `${Date.now()}-${Math.random()}`;
    const lockAcquired = await redis.set(lockKey, lockToken, 'EX', 5, 'NX');

    if (lockAcquired) {
      try {
        // 3. Check cache again after acquiring the lock
        const cachedAgain = await redis.get(key);
        if (cachedAgain) {
          return JSON.parse(cachedAgain);
        }

        // Only the lock owner reaches the database
        console.log('cache miss', rid);

        const menu = await this.menus.loadMenuFromDb(rid);

        await redis.set(key, JSON.stringify(menu), 'EX', 5);

        return menu;
      } finally {
        // Release the lock only if we still own it
        await redis.eval(
          "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
          1,
          lockKey,
          lockToken,
        );
      }
    }

    // 4. Another request owns the lock. Wait for its cache refill.
    for (let i = 0; i < 40; i++) {
      await new Promise((resolve) => setTimeout(resolve, 50));

      const waitingCache = await redis.get(key);
      if (waitingCache) {
        return JSON.parse(waitingCache);
      }
    }

    // Fallback if the cache was not refilled in time
    return this.menus.loadMenuFromDb(rid);
  }

  @Put()
  async update(
    @Param('rid', ParseIntPipe) rid: number,
    @Body() body: { item: string; priceCents: number },
  ) {
    // 1. Update the menu data
    await this.menus.updatePrice(rid, body.item, body.priceCents);

    // 2. Delete the old cached menu
    await redis.del(`menu:${rid}`);

    return { ok: true };
  }
}
