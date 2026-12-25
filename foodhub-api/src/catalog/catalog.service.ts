import { Injectable } from '@nestjs/common';
import { CatalogRepository } from './catalog.repository.js';

@Injectable()
export class CatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

  listRestaurants(limit: number, offset: number) {
    const restaurants = this.catalog.listRestaurants();
    return {
      data: restaurants.slice(offset, offset + limit),
      limit,
      offset,
      total: restaurants.length,
    };
  }

  restaurantExists(id: number): boolean {
    return this.catalog.restaurantExists(id);
  }
}
