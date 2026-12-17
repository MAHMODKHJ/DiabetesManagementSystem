import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../src/models/User';
import Medication from '../src/models/Medication';

test('user JSON never exposes password or reset token fields', () => {
  const user = new User({
    name: 'Patient', email: 'patient@example.com', password: 'Secret123',
    passwordResetToken: 'hashed-secret', passwordResetExpires: new Date(),
  });
  const json = user.toJSON() as Record<string, unknown>;
  assert.equal(json.password, undefined);
  assert.equal(json.passwordResetToken, undefined);
  assert.equal(json.passwordResetExpires, undefined);
  assert.equal(json.role, 'patient');
});

test('medication schema rejects unsupported frequencies and empty schedules', async () => {
  const medication = new Medication({
    userId: '507f1f77bcf86cd799439011', medicationName: 'Test', dosage: '1',
    frequency: 'hourly', intakeTimes: [], startDate: new Date(),
  });
  await assert.rejects(() => medication.validate());
});
