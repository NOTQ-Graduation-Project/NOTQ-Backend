import './helpers/test-env.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registerSchema, loginSchema } from '../src/auth/auth.schema.js';
import { createChildSchema, updateChildSchema } from '../src/children/children.schema.js';
import {
  questionnaireSchema,
  questionnaireUpdateSchema,
} from '../src/questionnaire/questionnaire.schema.js';

describe('auth schemas', () => {
  it('accepts valid registration data and normalizes email and username', () => {
    const result = registerSchema.safeParse({
      username: '  ParentUser  ',
      email: 'Parent@Example.COM',
      password: 'password123',
      confirmPassword: 'password123',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.username, 'ParentUser');
    assert.equal(result.data.email, 'parent@example.com');
  });

  it('rejects mismatched passwords during registration', () => {
    const result = registerSchema.safeParse({
      username: 'ParentUser',
      email: 'parent@example.com',
      password: 'password123',
      confirmPassword: 'differentPassword',
    });

    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((i) => i.message === 'Passwords do not match'));
  });

  it('rejects short username and short password', () => {
    const result = registerSchema.safeParse({
      username: 'ab',
      email: 'not-an-email',
      password: 'short',
      confirmPassword: 'short',
    });

    assert.equal(result.success, false);
    assert.ok(result.error.issues.length >= 3);
  });

  it('normalizes login email and rejects empty password', () => {
    const ok = loginSchema.safeParse({
      email: 'USER@Test.com',
      password: 'secret',
    });
    assert.equal(ok.success, true);
    assert.equal(ok.data.email, 'user@test.com');

    const bad = loginSchema.safeParse({
      email: 'user@test.com',
      password: '',
    });
    assert.equal(bad.success, false);
  });
});

describe('children schemas', () => {
  it('accepts valid child creation payload and trims display_name', () => {
    const result = createChildSchema.safeParse({
      display_name: '  Laila  ',
      age: 4,
      screen_time_enabled: false,
      daily_limit_minutes: 30,
      speaks_arabic: true,
    });

    assert.equal(result.success, true);
    assert.equal(result.data.display_name, 'Laila');
    assert.equal(result.data.age, 4);
  });

  it('rejects ages outside 3, 4, or 5', () => {
    for (const invalidAge of [2, 6, '4', null]) {
      const result = createChildSchema.safeParse({
        display_name: 'Omar',
        age: invalidAge,
      });
      assert.equal(result.success, false);
    }
  });

  it('rejects non-positive or non-integer daily_limit_minutes', () => {
    for (const limit of [0, -5, 12.5]) {
      const result = createChildSchema.safeParse({
        display_name: 'Omar',
        age: 3,
        daily_limit_minutes: limit,
      });
      assert.equal(result.success, false);
    }
  });

  it('allows partial updates via updateChildSchema', () => {
    const result = updateChildSchema.safeParse({
      daily_limit_minutes: null,
    });
    assert.equal(result.success, true);
    assert.equal(result.data.daily_limit_minutes, null);
  });
});

describe('questionnaire schemas', () => {
  const validFullPayload = {
    speaksArabic: true,
    expressionMethod: 'FULL_SENTENCES',
    initiatesConversation: 'OFTEN',
    hasSpeechDifficulties: true,
    difficultSounds: ['S', 'SH', 'OTHER'],
    otherDifficultSound: 'R',
    speechClarity: 'SOMETIMES_NEEDS_REPETITION',
    understandsSimpleInstructions: 'ALWAYS',
    followsSequentialInstructions: 'INDEPENDENTLY',
    distinguishesSounds: true,
    respondsToName: 'YES',
    speechTherapyHistory: 'NEVER_RECEIVED',
    hasHearingAssessment: false,
  };

  it('accepts a valid complete questionnaire payload', () => {
    const result = questionnaireSchema.safeParse(validFullPayload);
    assert.equal(result.success, true);
  });

  it('rejects unknown fields in strict questionnaire schemas', () => {
    const result = questionnaireUpdateSchema.safeParse({
      speaksArabic: true,
      isCompleted: true,
    });
    assert.equal(result.success, false);
  });

  it('rejects duplicate values in difficultSounds', () => {
    const result = questionnaireUpdateSchema.safeParse({
      difficultSounds: ['S', 'S'],
    });
    assert.equal(result.success, false);
    assert.ok(
      result.error.issues.some((i) => i.message === 'difficultSounds must not contain duplicate values'),
    );
  });

  it('rejects otherDifficultSound when OTHER is not in difficultSounds', () => {
    const result = questionnaireUpdateSchema.safeParse({
      difficultSounds: ['S', 'K'],
      otherDifficultSound: 'R',
    });
    assert.equal(result.success, false);
    assert.ok(
      result.error.issues.some((i) => i.message === 'otherDifficultSound requires OTHER in difficultSounds'),
    );
  });
});
