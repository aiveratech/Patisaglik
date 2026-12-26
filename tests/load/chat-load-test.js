import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * PatiSağlık AI - Yük Testi (k6)
 *
 * Çalıştırma:
 *   BASE_URL=http://localhost:3000 ID_TOKEN="<firebase_id_token>" k6 run tests/load/chat-load-test.js
 */
export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 25 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    'http_req_duration{endpoint:duty_pharmacies}': ['p(95)<500'],
    'http_req_duration{endpoint:chat}': ['p(95)<4000'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const ID_TOKEN = __ENV.ID_TOKEN || '';

export default function () {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${ID_TOKEN}`,
  };

  // 1. Önbellekli nöbetçi eczane sorgusu
  const pharmRes = http.get(
    `${BASE_URL}/api/duty-pharmacies?city=Sivas&district=Merkez`,
    { headers, tags: { endpoint: 'duty_pharmacies' } }
  );
  check(pharmRes, {
    'duty pharmacies status 200 or 429': (r) => r.status === 200 || r.status === 429,
  });

  // 2. AI sohbet ucu (rate-limit / kota kontrolü için 429 kabul edilir)
  const chatRes = http.post(
    `${BASE_URL}/api/chat`,
    JSON.stringify({
      message: 'Kedim bugün biraz halsiz, neye dikkat etmeliyim?',
      history: [],
      activeMode: 'pet_owner',
    }),
    { headers, tags: { endpoint: 'chat' } }
  );
  check(chatRes, {
    'chat status 200 or 429': (r) => r.status === 200 || r.status === 429,
  });

  sleep(1);
}
