/**
 * Firestore Security Rules Integration Tests
 *
 * Kurulum:
 *   npm i -D @firebase/rules-unit-testing firebase-tools
 * Çalıştırma:
 *   npx firebase emulators:exec --only firestore "npx vitest run tests/firestore-rules.test.ts"
 */
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

describe('Firestore Security Rules', () => {
  beforeAll(async () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: 'patisaglik-rules-test',
      firestore: { rules },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('denies unauthenticated read/write to users collection', async () => {
    const unauth = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(unauth, 'users/u1')));
    await assertFails(setDoc(doc(unauth, 'users/u1'), { role: 'pet_sahibi', email: 'a@b.com' }));
  });

  it('prevents self-escalation to admin or pro plan', async () => {
    const alice = testEnv.authenticatedContext('alice').firestore();
    await assertFails(setDoc(doc(alice, 'users/alice'), { role: 'admin', email: 'alice@test.com' }));
    await assertFails(
      setDoc(doc(alice, 'users/alice'), { role: 'pet_sahibi', email: 'alice@test.com', plan: 'pro' })
    );
    await assertSucceeds(
      setDoc(doc(alice, 'users/alice'), { role: 'pet_sahibi', email: 'alice@test.com', plan: 'free' })
    );
  });

  it('prevents users from resetting their own AI usage counter', async () => {
    const alice = testEnv.authenticatedContext('alice').firestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/alice/usage/2026-12-26'), {
        date: '2026-12-26',
        messageCount: 5,
      });
    });

    await assertSucceeds(getDoc(doc(alice, 'users/alice/usage/2026-12-26')));
    await assertFails(setDoc(doc(alice, 'users/alice/usage/2026-12-26'), { messageCount: 0 }));
    await assertFails(deleteDoc(doc(alice, 'users/alice/usage/2026-12-26')));
  });

  it('prevents pet owners from confirming their own appointments', async () => {
    const owner = testEnv.authenticatedContext('owner1').firestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'appointments/apt1'), {
        petOwnerId: 'owner1',
        clinicId: 'clinic1',
        status: 'pending',
      });
    });

    await assertFails(updateDoc(doc(owner, 'appointments/apt1'), { status: 'confirmed' }));
    await assertFails(updateDoc(doc(owner, 'appointments/apt1'), { clinicId: 'other' }));
    await assertSucceeds(updateDoc(doc(owner, 'appointments/apt1'), { status: 'cancelled' }));
  });

  it('prevents creating clinic_triage records for another clinic', async () => {
    const attacker = testEnv.authenticatedContext('attacker').firestore();
    await assertFails(setDoc(doc(attacker, 'clinic_triage/t1'), { clinicId: 'victim_clinic' }));
    await assertSucceeds(setDoc(doc(attacker, 'clinic_triage/t2'), { clinicId: 'attacker' }));
  });

  it('blocks client writes to payments and abuse_reports', async () => {
    const alice = testEnv.authenticatedContext('alice').firestore();
    await assertFails(setDoc(doc(alice, 'payments/p1'), { uid: 'alice', status: 'success' }));
    await assertFails(setDoc(doc(alice, 'abuse_reports/r1'), { uid: 'alice' }));
  });
});
