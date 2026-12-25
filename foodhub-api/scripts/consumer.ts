
import amqp from 'amqplib';

const queue = process.argv[2] ?? 'kitchen';

const conn = await amqp.connect(
  process.env.RABBIT_URL ?? 'amqp://localhost',
);

const ch = await conn.createChannel();

await ch.assertExchange('orders', 'fanout', {
  durable: true,
});

await ch.assertExchange('orders.dlx', 'fanout', {
  durable: true,
});

await ch.assertQueue(`${queue}.dlq`, {
  durable: true,
});

await ch.bindQueue(`${queue}.dlq`, 'orders.dlx', '');

await ch.assertQueue(queue, {
  durable: true,
  deadLetterExchange: 'orders.dlx',
});

await ch.bindQueue(queue, 'orders', '');

await ch.prefetch(1);

const processed = new Set<string>();


await ch.consume(queue, (msg) => {
  if (!msg) return;

  try {
    const event = JSON.parse(msg.content.toString());

    if (!event.eventId || !event.type) {
      throw new Error('Invalid event');
    }

    if (
      queue === 'kitchen' &&
      (!Array.isArray(event.items) || event.items.length === 0)
    ) {
      throw new Error('Order has no items');
    }

    if (processed.has(event.eventId)) {
      console.log('skip duplicate:', event.eventId);
      ch.ack(msg);
      return;
    }

    console.log(`[${queue}] processing ${event.type}`);

    // Simulate successful processing
    processed.add(event.eventId);

    ch.ack(msg);
  } catch (error) {
    console.error('Message rejected:', error);
    ch.nack(msg, false, false);
  }
});


console.log(`[${queue}] waiting for events...`);
