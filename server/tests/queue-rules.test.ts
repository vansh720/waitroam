import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { addMinutes, dayIn } from '../src/lib/time.js';
import { buildQueue, returningPlace } from '../src/modules/queue/queue.js';
import type { Token } from '../src/modules/queue/token.model.js';

const now = new Date('2027-01-01T05:12:00Z');
const minutesAgo = (minutes: number) => addMinutes(now, -minutes);

function token(number: number, details: Partial<Token> = {}) {
  return {
    _id: new Types.ObjectId(),
    number,
    order: number,
    priority: false,
    status: 'waiting',
    createdAt: minutesAgo(60),
    ...details,
  } as Token;
}

const visit = (number: number, startedAgo: number, length: number) =>
  token(number, {
    status: 'done',
    calledAt: minutesAgo(startedAgo),
    finishedAt: minutesAgo(startedAgo - length),
  });

const numbers = (tokens: Token[]) => tokens.map(({ number }) => number);

describe('the order of the line', () => {
  it('puts priority patients first and keeps everyone else in order', () => {
    const queue = buildQueue([token(3), token(1), token(4, { priority: true }), token(2)], 6, now);

    expect(numbers(queue.waiting)).toEqual([4, 1, 2, 3]);
  });
});

describe('the day so far', () => {
  it('counts who was called, how long they waited and how long the visit has taken', () => {
    const serving = token(3, { status: 'serving', calledAt: minutesAgo(4) });
    const queue = buildQueue([visit(1, 40, 5), visit(2, 30, 5), serving, token(4)], 6, now);

    // They all joined 60 minutes ago, so they waited 20, 30 and 56 minutes.
    expect(queue).toMatchObject({ seen: 2, called: 3, minutesInside: 4 });
    expect(queue.averageWait).toBeCloseTo(106 / 3);
  });

  it('has no average before the first call', () => {
    expect(buildQueue([token(1)], 6, now)).toMatchObject({ called: 0, averageWait: null });
  });
});

describe('wait times', () => {
  it('counts the rest of the current visit and everyone ahead', () => {
    const serving = token(20, { status: 'serving', calledAt: minutesAgo(4) });
    const queue = buildQueue([serving, token(21), token(22)], 6, now);

    expect(queue.waitFor(0).waitMinutes).toBe(2);
    expect(queue.waitFor(6)).toEqual({
      ahead: 6,
      waitMinutes: 38,
      expectedAt: addMinutes(now, 38),
      isAlmost: false,
      freeUntil: addMinutes(now, 23),
    });
  });

  it('has no wait when the room and the line are empty', () => {
    expect(buildQueue([], 6, now).waitFor(0).waitMinutes).toBe(0);
  });

  it('never goes below one minute when a visit runs long', () => {
    const serving = token(1, { status: 'serving', calledAt: minutesAgo(25) });

    expect(buildQueue([serving], 6, now).waitFor(0).waitMinutes).toBe(1);
  });

  it('adds the rest of a break while the room is empty', () => {
    const backAt = addMinutes(now, 15);
    const queue = buildQueue([token(1), token(2)], 6, now, backAt);

    expect(queue.breakUntil).toEqual(backAt);
    expect(queue.waitFor(1).waitMinutes).toBe(21);
  });

  it('ignores a break that is over, or that overlaps with a visit', () => {
    expect(buildQueue([], 6, now, minutesAgo(1))).toMatchObject({ breakUntil: null });

    const serving = token(1, { status: 'serving', calledAt: now });
    const queue = buildQueue([serving], 6, now, addMinutes(now, 30));
    expect(queue.breakUntil).toBeNull();
    expect(queue.waitFor(0).waitMinutes).toBe(6);
  });

  it("uses the doctor's usual time until there are three visits", () => {
    const two = [visit(1, 50, 12), visit(2, 30, 12)];

    expect(buildQueue(two, 6, now).waitFor(1).waitMinutes).toBe(6);
    expect(buildQueue([...two, visit(3, 15, 12)], 6, now).waitFor(1).waitMinutes).toBe(12);
  });

  it('is not thrown off by one odd visit or a forgotten one', () => {
    const visits = [visit(1, 200, 90), visit(2, 90, 5), visit(3, 80, 5), visit(4, 70, 40)];

    expect(buildQueue([...visits, visit(5, 20, 5)], 8, now).waitFor(1).waitMinutes).toBe(5);
  });
});

describe('coming back after a missed turn', () => {
  const placeAmong = (waiting: Token[], lastNumber: number) => {
    const { ahead, order } = returningPlace(waiting, lastNumber);
    const queue = buildQueue([...waiting, token(1, { order })], 6, now);
    expect(numbers(queue.waiting).indexOf(1)).toBe(ahead);
    return numbers(queue.waiting);
  };

  it('goes behind the next two people', () => {
    expect(placeAmong([token(5), token(6), token(7), token(8)], 8)).toEqual([5, 6, 1, 7, 8]);
  });

  it.each([
    ['an empty line', [], [1]],
    ['one person', [token(5)], [5, 1]],
    ['two people', [token(5), token(6)], [5, 6, 1]],
  ])('works with %s', (_name, waiting, expected) => {
    expect(placeAmong(waiting, 6)).toEqual(expected);
  });

  it('stays behind priority patients', () => {
    const urgent = [7, 8, 9].map((number) => token(number, { priority: true }));

    expect(placeAmong([token(5), ...urgent], 9)).toEqual([7, 8, 9, 1, 5]);
    expect(placeAmong([token(5), token(6), urgent[0]!], 9)).toEqual([7, 5, 1, 6]);
  });

  it('stays ahead of a new token when placed at the end, even many times', () => {
    let line = [token(5)];
    for (let i = 0; i < 20; i++) {
      const { order } = returningPlace(line, 5);
      expect(order).toBeLessThan(6);
      line = [token(5), token(4, { order })];
    }
  });
});

describe('dayIn', () => {
  it("uses the clinic's date, not the server's", () => {
    const lateEvening = new Date('2027-01-01T19:00:00Z');

    expect(dayIn('Asia/Kolkata', lateEvening)).toBe('2027-01-02');
    expect(dayIn('America/New_York', lateEvening)).toBe('2027-01-01');
  });
});
