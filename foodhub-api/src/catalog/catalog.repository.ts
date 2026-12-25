import { Injectable } from '@nestjs/common';
import { RESTAURANTS, type Restaurant } from '../data.js';

@Injectable()
export class CatalogRepository {
  listRestaurants(): Restaurant[] {
    return RESTAURANTS;
  }

  restaurantExists(id: number): boolean {
    return RESTAURANTS.some((restaurant) => restaurant.id === id);
  }
}
