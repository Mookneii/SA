import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module.js';

describe('FoodHub API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('lists restaurants through Catalog', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/restaurants?limit=1&offset=1')
      .expect(200);

    expect(response.body).toMatchObject({
      data: [{ id: 2, name: 'Lok Lak House', area: 'BKK1' }],
      limit: 1,
      offset: 1,
      total: 3,
    });
  });

  it('places, retrieves, and advances an order', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/orders')
      .send({ restaurantId: 1, items: ['Amok'] })
      .expect(201);

    expect(created.body).toMatchObject({
      restaurantId: 1,
      items: ['Amok'],
      status: 'PLACED',
    });

    await request(app.getHttpServer())
      .get(`/v1/orders/${created.body.id}`)
      .expect(200)
      .expect(({ body }) => expect(body.id).toBe(created.body.id));

    await request(app.getHttpServer())
      .patch(`/v1/orders/${created.body.id}`)
      .send({ status: 'COOKING' })
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('COOKING'));
  });

  it('replays an idempotent order request with HTTP 200', async () => {
    const payload = { restaurantId: 1, items: ['Amok'] };
    const first = await request(app.getHttpServer())
      .post('/v1/orders')
      .set('Idempotency-Key', 'order-123')
      .send(payload)
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/v1/orders')
      .set('Idempotency-Key', 'order-123')
      .send(payload)
      .expect(200);

    expect(second.body.id).toBe(first.body.id);
  });

  it('rejects unknown restaurants, missing orders, and invalid transitions', async () => {
    await request(app.getHttpServer())
      .post('/v1/orders')
      .send({ restaurantId: 999, items: ['Amok'] })
      .expect(404);

    await request(app.getHttpServer()).get('/v1/orders/missing').expect(404);

    const created = await request(app.getHttpServer())
      .post('/v1/orders')
      .send({ restaurantId: 1, items: ['Amok'] })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/v1/orders/${created.body.id}`)
      .send({ status: 'DELIVERED' })
      .expect(409);
  });
});
