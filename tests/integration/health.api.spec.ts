import request from 'supertest';
import { createApp } from '../../src/app';

describe('Health Endpoints Integration Tests', () => {
  const app = createApp();

  it('GET /health should return 200 UP', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
    expect(res.body.meta.requestId).toBeDefined();
  });

  it('GET /health/live should return 200 ALIVE', async () => {
    const res = await request(app).get('/health/live');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ALIVE');
  });
});
