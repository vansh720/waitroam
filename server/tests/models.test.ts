import type { Types } from 'mongoose';
import { beforeAll, describe, expect, it } from 'vitest';
import { DoctorModel } from '../src/modules/doctors/doctor.model.js';
import { StaffModel } from '../src/modules/staff/staff.model.js';
import { TokenModel, type TokenSource } from '../src/modules/tokens/token.model.js';
import { useTestDb } from './helpers/db.js';
import { createClinic } from './helpers/factory.js';

useTestDb();

const duplicate = { code: 11000 };
let base: { clinic: Types.ObjectId; doctor: Types.ObjectId; day: string; source: TokenSource };

beforeAll(async () => {
  const { clinic, doctor } = await createClinic('north');
  base = { clinic: clinic._id, doctor: doctor._id, day: '2027-01-01', source: 'qr' };
});

describe('tokens', () => {
  it('cannot repeat a number for one doctor on one day', async () => {
    await TokenModel.create({ ...base, number: 1, order: 1 });

    await expect(TokenModel.create({ ...base, number: 1, order: 1 })).rejects.toMatchObject(
      duplicate,
    );
    await expect(
      TokenModel.create({ ...base, day: '2027-01-02', number: 1, order: 1 }),
    ).resolves.toBeDefined();
  });

  it('allows one patient in the room at a time', async () => {
    await TokenModel.create({ ...base, number: 2, order: 2, status: 'serving' });

    await expect(
      TokenModel.create({ ...base, number: 3, order: 3, status: 'serving' }),
    ).rejects.toMatchObject(duplicate);
  });

  it('gives every token its own private link', async () => {
    const [a, b] = await Promise.all([
      TokenModel.create({ ...base, number: 10, order: 10 }),
      TokenModel.create({ ...base, number: 11, order: 11 }),
    ]);

    expect(a.publicId).toHaveLength(16);
    expect(a.publicId).not.toBe(b.publicId);
  });
});

describe('doctors and staff', () => {
  it('keeps token letters unique inside a clinic', async () => {
    await expect(
      DoctorModel.create({
        clinic: base.clinic,
        name: 'Second',
        speciality: 'Skin',
        room: 'Room 2',
        prefix: 'a',
      }),
    ).rejects.toMatchObject(duplicate);
  });

  it('needs a queue for a doctor login', async () => {
    await expect(
      StaffModel.create({
        clinic: base.clinic,
        name: 'No queue',
        email: 'x@north.example',
        passwordHash: 'x',
        role: 'doctor',
      }),
    ).rejects.toThrow(/doctor/);
  });
});
