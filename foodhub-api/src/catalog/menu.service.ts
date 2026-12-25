
import { Injectable } from '@nestjs/common';

export interface MenuItem {
  item: string;
  priceCents: number;
}

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

@Injectable()
export class MenuService {
  // Pretend database: 30 dishes for each restaurant
  private readonly menus = new Map<number, MenuItem[]>(
    [1, 2, 3].map((rid) => [
      rid,
      Array.from({ length: 30 }, (_, i) => ({
        item: `dish-${i}`,
        priceCents: 300 + i * 50,
      })),
    ]),
  );

  async loadMenuFromDb(rid: number): Promise<MenuItem[]> {
    await sleep(200); // Simulate a slow database query
    return this.menus.get(rid) ?? [];
  }

  async updatePrice(
    rid: number,
    item: string,
    priceCents: number,
  ): Promise<void> {
    const dish = this.menus.get(rid)?.find((d) => d.item === item);

    if (dish) {
      dish.priceCents = priceCents;
    }
  }
}
