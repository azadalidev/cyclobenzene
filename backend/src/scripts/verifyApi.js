import assert from 'node:assert/strict';
import http from 'node:http';
import { connectDB, disconnectDB } from '../config/db.js';
import app from '../app.js';
import { seedInitialData } from './seedData.js';
import env from '../config/env.js';

process.env.USE_IN_MEMORY_DB = 'true';
process.env.NODE_ENV = 'test';

async function runTests() {
  await connectDB();
  await seedInitialData({ silent: true });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  async function req(path, { method = 'GET', body, token, headers = {} } = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body && !(body instanceof FormData) ? JSON.stringify(body) : body,
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // CSV or plain text
    }
    return { status: res.status, json, text };
  }

  try {
    // 1. Health check
    const health = await req('/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'healthy');
    console.log('✓ Health check passed');

    // 2. Public couriers
    const couriers = await req('/couriers?popular=true');
    assert.equal(couriers.status, 200);
    assert.ok(couriers.json.couriers.length >= 6);
    console.log(`✓ Public couriers loaded (${couriers.json.couriers.length} popular)`);

    // 3. Public multi-tracking (clearly labeled demonstration data)
    const tracked = await req('/track', {
      method: 'POST',
      body: { trackingNumbers: ['TRK-DEMO-1001', 'TRK-DEMO-2002', 'RR123456789GB'] },
    });
    assert.equal(tracked.status, 200);
    assert.equal(tracked.json.count, 3);
    assert.equal(tracked.json.results[0].isDemonstrationData, true);
    assert.equal(tracked.json.results[0].dataSource, 'demonstration');
    assert.ok(tracked.json.results[0].events.length >= 3);
    console.log('✓ Public multi-shipment tracking & demonstration labeling passed');

    // 4. Geo-matching (honest format rules: UPU S10 vs non-UPU)
    const upuGeo = await req('/geo/analyze', {
      method: 'POST',
      body: { trackingNumber: 'RR123456789GB', destinationCountryCode: 'AU' },
    });
    assert.equal(upuGeo.status, 200);
    assert.equal(upuGeo.json.analysis.origin.code, 'GB');
    assert.equal(upuGeo.json.analysis.corridorType, 'international');

    const upsGeo = await req('/geo/analyze', {
      method: 'POST',
      body: { trackingNumber: '1Z999AA10123456784' },
    });
    assert.equal(upsGeo.status, 200);
    assert.equal(upsGeo.json.analysis.origin, null); // Must NOT fabricate origin from UPS format
    assert.equal(upsGeo.json.analysis.formatDetection.primaryMatch.slug, 'ups');
    console.log('✓ Geo-matching honesty and UPU S10 corridor rules passed');

    // 5. User registration, login, profile, forgot/reset password
    const reg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Elena Rostova',
        email: 'elena@logistics-demo.test',
        password: 'StrongPassword123!',
        company: 'Northstar Freight',
        country: 'DE',
      },
    });
    assert.equal(reg.status, 201);
    const userToken = reg.json.token;
    assert.ok(userToken);

    const me = await req('/auth/me', { token: userToken });
    assert.equal(me.status, 200);
    assert.equal(me.json.user.email, 'elena@logistics-demo.test');

    const forgot = await req('/auth/forgot-password', {
      method: 'POST',
      body: { email: 'elena@logistics-demo.test' },
    });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.json.devResetToken);
    console.log('✓ Auth registration, JWT protection & forgot password passed');

    // 6. Authenticated tracking persists shipments & dashboard stats
    const userTrack = await req('/track', {
      method: 'POST',
      token: userToken,
      body: { trackingNumbers: ['TRK-DEMO-1001', 'TRK-DEMO-2002', 'TRK-DEMO-3003'] },
    });
    assert.equal(userTrack.status, 200);
    assert.ok(userTrack.json.results[0].shipmentId);

    const stats = await req('/shipments/stats', { token: userToken });
    assert.equal(stats.status, 200);
    assert.equal(stats.json.stats.total, 3);
    assert.equal(stats.json.stats.delivered, 1);
    assert.equal(stats.json.stats.delayed, 1);
    console.log('✓ Authenticated shipment persistence & dashboard stats passed');

    // 7. Bulk tracking manual + CSV export
    const bulk = await req('/bulk/manual', {
      method: 'POST',
      token: userToken,
      body: { trackingNumbers: 'TRK-DEMO-1001\nTRK-DEMO-2002\nRR123456789GB' },
    });
    assert.equal(bulk.status, 200);
    assert.equal(bulk.json.job.status, 'completed');
    assert.equal(bulk.json.job.successCount, 3);

    const csvRes = await req(`/bulk/${bulk.json.job._id}/export`, { token: userToken });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.text.includes('TRK-DEMO-1001'));
    console.log('✓ Bulk tracking & CSV export passed');

    // 8. Authorized shipment creation policy enforcement (never fabricates fake numbers)
    const createAttempt = await req('/shipments', {
      method: 'POST',
      token: userToken,
      body: {
        sender: { name: 'Sender Co', street1: '100 Main St', city: 'New York', country: 'US' },
        receiver: { name: 'Buyer GmbH', street1: 'Berliner Str 5', city: 'Berlin', country: 'DE' },
        parcel: { weight: 2.5, weightUnit: 'kg', length: 30, width: 20, height: 15, dimensionUnit: 'cm' },
        courierSlug: 'dhl-express',
      },
    });
    assert.equal(createAttempt.status, 422);
    assert.equal(createAttempt.json.code, 'AUTHORIZED_PROVIDER_REQUIRED');
    console.log('✓ Authorized shipment creation refuses to fabricate fake tracking numbers');

    // 9. Admin login, overview, encrypted API config, and logs
    const adminLogin = await req('/auth/login', {
      method: 'POST',
      body: { email: env.seedAdminEmail, password: env.seedAdminPassword },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.json.token;

    // Non-admin blocked from admin routes
    const blocked = await req('/admin/overview', { token: userToken });
    assert.equal(blocked.status, 403);

    const overview = await req('/admin/overview', { token: adminToken });
    assert.equal(overview.status, 200);
    assert.ok(overview.json.overview.totalUsers >= 2);
    assert.ok(overview.json.overview.totalShipments >= 3);

    const saveKey = await req('/admin/api-configs/aftership', {
      method: 'PUT',
      token: adminToken,
      body: { enabled: false, mode: 'sandbox', apiKey: 'test_secret_key_9876' },
    });
    assert.equal(saveKey.status, 200);
    assert.equal(saveKey.json.provider.maskedKey, '••••••••9876');
    assert.ok(!JSON.stringify(saveKey.json).includes('test_secret_key_9876'));

    const logs = await req('/admin/logs', { token: adminToken });
    assert.equal(logs.status, 200);
    assert.ok(logs.json.logs.length > 0);
    console.log('✓ Admin overview, RBAC, encrypted API config masking, and API logs passed');

    console.log('\nALL BACKEND VERIFICATION CHECKS PASSED!');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
