import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { dayIn, daysUntil, weekdayOf } from '../src/lib/time.js';
import { TokenModel } from '../src/modules/queue/token.model.js';
import { buildReport, type HourCount } from '../src/modules/reports/report.js';
import { addDemoHistory } from '../src/modules/demo/demo-history.js';
import { useTestDb } from './helpers/db.js';
import { createClinic, signedIn } from './helpers/factory.js';

describe('buildReport', () => {
  // Sunday 27 December back to Monday 16 November 2026.
  const days = daysUntil('2026-12-27', 42);
  const count = (day: string, hour: number, called: number, wait: number): HourCount => ({
    day,
    hour,
    seen: called,
    called,
    waited: called * wait,
  });

  it('covers whole weeks, oldest first', () => {
    const { from, to, weeks } = buildReport([], days, 'week');
    expect([from, to]).toEqual(['2026-12-21', '2026-12-27']);
    expect(weeks.map((week) => week.from)).toEqual([
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
    ]);
  });

  it('counts a busy hour more than a quiet one', () => {
    const counts = [count('2026-12-21', 9, 1, 50), count('2026-12-21', 10, 9, 10)];
    const report = buildReport(counts, days, 'week');
    expect(report.weeks.at(-1)!.averageWait).toBe(14);
    expect(report.weeks[0]!.averageWait).toBeNull();
    expect(report.seen).toBe(10);
    expect(report.days[0]).toEqual({ day: '2026-12-21', seen: 10 });
  });

  it('puts the same weekday of several weeks together in a month', () => {
    const counts = [count('2026-12-14', 10, 5, 20), count('2026-12-21', 10, 5, 40)];
    expect(buildReport(counts, days, 'week').hours).toEqual([
      { weekday: 1, hour: 10, called: 5, averageWait: 40 },
    ]);
    expect(buildReport(counts, days, 'month').hours).toEqual([
      { weekday: 1, hour: 10, called: 10, averageWait: 30 },
    ]);
  });

  it('finds the longest wait and the rush around it', () => {
    const counts = [
      count('2026-12-21', 9, 5, 20),
      count('2026-12-21', 10, 8, 41),
      count('2026-12-21', 11, 8, 44),
      count('2026-12-21', 12, 6, 34),
      count('2026-12-21', 13, 3, 18),
      count('2026-12-22', 11, 8, 43),
      // One unlucky patient does not decide it.
      count('2026-12-23', 19, 1, 90),
    ];
    expect(buildReport(counts, days, 'week').longest).toEqual({
      weekday: 1,
      hour: 11,
      averageWait: 44,
      from: 10,
      to: 13,
    });
    expect(buildReport([count('2026-12-21', 9, 2, 20)], days, 'week').longest).toBeNull();
  });
});

describe('GET /api/reports', () => {
  useTestDb();
  const app = createApp();
  let north: Awaited<ReturnType<typeof createClinic>>;
  const today = dayIn('Asia/Kolkata');
  const at = (time: string) => new Date(`${today}T${time}:00+05:30`);

  beforeAll(async () => {
    north = await createClinic('north');
    const south = await createClinic('south');
    const base = { clinic: north.clinic._id, doctor: north.doctor._id, day: today, source: 'qr' };
    const other = { ...base, clinic: south.clinic._id, doctor: south.doctor._id };
    await TokenModel.insertMany([
      {
        ...base,
        number: 1,
        order: 1,
        status: 'done',
        patientName: 'Secret Name',
        phone: '9876543210',
        createdAt: at('00:10'),
        calledAt: at('00:40'),
        finishedAt: at('00:46'),
      },
      // Somebody forgot to press "Done", so this is not the length of a visit.
      {
        ...base,
        number: 2,
        order: 2,
        status: 'done',
        createdAt: at('00:20'),
        calledAt: at('00:46'),
        finishedAt: at('05:00'),
      },
      { ...base, number: 3, order: 3, status: 'cancelled', createdAt: at('00:30') },
      {
        ...other,
        number: 1,
        order: 1,
        status: 'done',
        createdAt: at('00:10'),
        calledAt: at('03:00'),
      },
    ]);
  });

  it('measures the clinic of the person, by the local hour of arrival', async () => {
    const desk = await signedIn(app, 'desk@north.example');
    const { body } = await desk.get('/api/reports').expect(200);
    expect(body.report).toMatchObject({
      to: today,
      seen: 2,
      hours: [{ weekday: weekdayOf(today), hour: 0, called: 2, averageWait: 28 }],
      visitTimes: [{ doctor: 'Doctor north', minutes: 6 }],
    });
    expect(body.report.days).toHaveLength(7);
    expect((await desk.get('/api/reports?period=month').expect(200)).body.report.days).toHaveLength(
      30,
    );
    await desk.get('/api/reports?period=year').expect(400);
  });

  it('exports one line per token, without the patient', async () => {
    await north.doctor.updateOne({ name: '=HYPERLINK("x"), Dr' });
    const admin = await signedIn(app, 'admin@north.example');
    const res = await admin.get('/api/reports/visits.csv').expect(200);

    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/waitroam-.*-to-.*\.csv/);
    const lines = res.text.replace('\uFEFF', '').trim().split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[1]).toBe(
      `${today},A-1,"'=HYPERLINK(""x""), Dr",QR code,No,00:10,00:40,00:46,30,6,Seen`,
    );
    expect(lines[3]).toMatch(/00:30,,,,,Cancelled$/);
    expect(res.text).not.toMatch(/Secret|98765/);
  });

  it('is for the desk and the admin only', async () => {
    await request(app).get('/api/reports').expect(401);
    const doctor = await signedIn(app, 'doctor@north.example');
    await doctor.get('/api/reports').expect(403);
    await doctor.get('/api/reports/visits.csv').expect(403);
  });

  it('gets demo history once, and never for today', async () => {
    const demo = await createClinic('demo');
    await addDemoHistory(demo.clinic, [demo.doctor]);
    const count = () => TokenModel.countDocuments({ clinic: demo.clinic._id });
    const first = await count();
    expect(first).toBeGreaterThan(500);
    await addDemoHistory(demo.clinic, [demo.doctor]);
    expect(await count()).toBe(first);
    expect(await TokenModel.exists({ clinic: demo.clinic._id, day: today })).toBeNull();

    const admin = await signedIn(app, 'admin@demo.example');
    const { report } = (await admin.get('/api/reports?period=month').expect(200)).body;
    expect(report.longest.averageWait).toBeGreaterThan(15);
    expect(report.weeks.every((week: { averageWait: number | null }) => week.averageWait)).toBe(
      true,
    );
  });
});
