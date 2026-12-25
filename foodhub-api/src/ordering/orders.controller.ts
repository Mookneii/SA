import {
  ArrayNotEmpty,
  IsIn,
  IsInt,
  IsString,
} from 'class-validator';
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { OrdersService } from './orders.service.js';

export class CreateOrderDto {
  @IsInt()
  restaurantId!: number;

  @ArrayNotEmpty()
  @IsString({ each: true })
  items!: string[];
}

export class UpdateOrderDto {
  @IsIn(['COOKING', 'DELIVERING', 'DELIVERED', 'CANCELLED'])
  status!: string;
}

@Controller('v1/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @HttpCode(201)
  async create(
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key') key: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.orders.place(dto.restaurantId, dto.items, key);
    if (result.replayed) res.status(200);
    return result.order;
  }

  @Get(':id')
  getOrder(@Param('id') id: string) {
    return this.orders.get(id);
  }

  @Patch(':id')
  updateOrder(@Param('id') id: string, @Body() dto: UpdateOrderDto) {
    return this.orders.changeStatus(id, dto.status);
  }
}
