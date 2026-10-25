import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

process.env.AUTH0_DOMAIN ??= 'example.auth0.com';
process.env.AUTH0_AUDIENCE ??= 'https://example-api';

const { cleanIngredientList, buildCatalog, groupMatches, MAX_INGREDIENTS } = await import('../pantry.js');

const doc = (id, title, names, likeCount = 0) => ({
  _id: { toString: () => id },
  title,
  likeCount,
  ingredients: names.map((name) => ({ name }))
});

describe('cleanIngredientList', () => {
  test('trims, collapses spaces, dedupes ignoring case, keeps first spelling', () => {
    assert.deepEqual(cleanIngredientList(['  Eggs ', 'eggs', 'Spring   onions', '', null, 42, 'EGGS']), ['Eggs', 'Spring onions']);
  });
  test('caps name length and list size', () => {
    assert.equal(cleanIngredientList(['a'.repeat(100)])[0].length, 60);
    const many = Array.from({ length: MAX_INGREDIENTS + 10 }, (_, i) => `item ${i}`);
    assert.equal(cleanIngredientList(many).length, MAX_INGREDIENTS);
  });
  test('non-arrays are empty', () => {
    assert.deepEqual(cleanIngredientList(null), []);
    assert.deepEqual(cleanIngredientList('eggs'), []);
  });
});

describe('buildCatalog', () => {
  test('id, title and ingredient names only', () => {
    const out = buildCatalog([doc('a1', 'Omelette', ['Eggs', 'Butter'])]);
    assert.deepEqual(out, [{ id: 'a1', title: 'Omelette', ingredients: ['Eggs', 'Butter'] }]);
  });
});

describe('groupMatches', () => {
  const docs = [
    doc('a', 'Omelette', ['Eggs', 'Butter'], 3),
    doc('b', 'Carbonara', ['Spaghetti', 'Eggs', 'Guanciale', 'Pecorino'], 10),
    doc('c', 'Toast', ['Bread', 'Butter'], 1),
    doc('d', 'Beef stew', ['Beef', 'Carrot', 'Onion', 'Stock'], 7),
    doc('e', 'Pancakes', ['Flour', 'Eggs', 'Milk'], 5)
  ];
  const matches = [
    { recipeId: 'a', missing: [] },
    { recipeId: 'b', missing: ['Guanciale', 'Pecorino'] },
    { recipeId: 'c', missing: [] },
    { recipeId: 'd', missing: ['Beef', 'Carrot', 'Stock'] },
    { recipeId: 'e', missing: ['Milk'] },
    { recipeId: 'zzz', missing: [] },
    { recipeId: 'a', missing: ['Eggs'] }
  ];
  const groups = groupMatches(matches, docs);

  test('exact matches, best liked first', () => {
    assert.deepEqual(groups.exact.map((d) => d.title), ['Omelette', 'Toast']);
  });
  test('off by one carries the missing names', () => {
    assert.deepEqual(groups.missingOne.map((r) => [r.doc.title, r.missing]), [['Pancakes', ['Milk']]]);
  });
  test('off by two', () => {
    assert.deepEqual(groups.missingTwo.map((r) => [r.doc.title, r.missing]), [['Carbonara', ['Guanciale', 'Pecorino']]]);
  });
  test('three or more missing, unknown ids and repeats are dropped', () => {
    const titles = [...groups.exact.map((d) => d.title), ...groups.missingOne.map((r) => r.doc.title), ...groups.missingTwo.map((r) => r.doc.title)];
    assert.ok(!titles.includes('Beef stew'));
    assert.equal(titles.filter((t) => t === 'Omelette').length, 1);
  });
  test('garbage in, empty groups out', () => {
    assert.deepEqual(groupMatches(null, docs), { exact: [], missingOne: [], missingTwo: [] });
    assert.deepEqual(groupMatches([{ recipeId: 'a', missing: 'Eggs' }], docs).exact.map((d) => d.title), ['Omelette']);
  });
});
