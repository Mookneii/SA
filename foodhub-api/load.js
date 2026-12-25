
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  stages: [
  { duration: '10s', target: 100 },
  { duration: '30s', target: 100 },
  { duration: '10s', target: 0 },
],
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

export default function () {
  const response = http.get(
    'http://localhost:3000/v1/restaurants/1/menu',
  );

  check(response, {
    'status 200': (r) => r.status === 200,
  });
}
