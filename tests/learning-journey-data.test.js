import './helpers/test-env.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Prisma } from '@prisma/client';
import { PLANETS } from '../prisma/learning-journey-data.js';

describe('Learning journey database structure', () => {
  it('defines exactly seven planets and 28 letters in the requested order', () => {
    const expected = [
      ['ا', 'ب', 'ت', 'ث'],
      ['ج', 'ح', 'خ', 'د'],
      ['ذ', 'ر', 'ز', 'س'],
      ['ش', 'ص', 'ض', 'ط'],
      ['ظ', 'ع', 'غ', 'ف'],
      ['ق', 'ك', 'ل', 'م'],
      ['ن', 'هـ', 'و', 'ي'],
    ];

    assert.equal(PLANETS.length, 7);
    assert.deepEqual(PLANETS.map(({ planet_no }) => planet_no), [1, 2, 3, 4, 5, 6, 7]);
    assert.equal(PLANETS.flatMap(({ letters }) => letters).length, 28);
    assert.deepEqual(PLANETS.map(({ letters }) => letters.map(({ character }) => character)), expected);
    assert.ok(PLANETS.every(({ letters }) =>
      letters.length === 4 && letters.every((letter, index) => letter.letter_order === index + 1)));
  });

  it('uses existing star progress and unique child-letter progress without redundant completion fields', () => {
    const models = Prisma.dmmf.datamodel.models;
    const letter = models.find(({ name }) => name === 'Letter');
    const progress = models.find(({ name }) => name === 'ChildLetterProgress');
    const planet = models.find(({ name }) => name === 'Planet');

    assert.ok(letter.fields.some(({ name, dbName }) => name === 'letter_order' && dbName === 'difficulty_order'));
    assert.ok(letter.uniqueFields.some((fields) => fields.join(',') === 'planet_id,character'));
    assert.ok(letter.uniqueFields.some((fields) => fields.join(',') === 'planet_id,letter_order'));
    assert.ok(planet.fields.some(({ name, isUnique }) => name === 'planet_no' && isUnique));
    assert.ok(progress.uniqueFields.some((fields) => fields.join(',') === 'child_id,letter_id'));
    assert.ok(progress.fields.some(({ name }) => name === 'star_awarded_at'));
    assert.ok(!progress.fields.some(({ name }) => name === 'is_completed' || name === 'completed_at'));
  });
});
