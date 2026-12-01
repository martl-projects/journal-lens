import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, fold } from '../src/board.js';

const board = JSON.stringify({ name: 'journal', title: 'Journal' });
const me = JSON.stringify({ did: 'did:m', name: 'martl' });
const items = [
  { id: 'a', kind: 'weave.post', body: { title: 'Soil test · 10 Nov 2026 · via claude', text: 'old' }, author: 'did:m', authorName: 'martl', time: '2026-11-10T09:00:00Z' },
  { id: 'b', kind: 'weave.post', body: { title: 'The week: slugs · 8 Nov 2026', text: 'w' }, author: 'did:m', authorName: 'martl', time: '2026-11-09T09:00:00Z' },
];
const state = fold(board, JSON.stringify(items));

test('an entry reads its day and "via" from its title', () => {
  const a = JSON.parse(state).entries.find((e) => e.id === 'a');
  assert.deepEqual([a.title, a.day, a.via], ['Soil test', '2026-11-10', 'claude']);
});

test('its writer changes it; the day, "via" and the week stay in the title', () => {
  assert.deepEqual(JSON.parse(act('edit', JSON.stringify({ post: 'a', title: 'Soil test 2', text: 'new' }), state, me)), [
    { kind: 'weave.post.edit', body: { target: 'a', text: 'new', title: 'Soil test 2 · 10 Nov 2026 · via claude' } },
  ]);
  assert.equal(JSON.parse(act('edit', JSON.stringify({ post: 'b', title: 'snails' }), state, me))[0].body.title, 'The week: snails · 8 Nov 2026');
});

test('nobody else can change it, and nothing changed signs nothing', () => {
  assert.throws(() => act('edit', JSON.stringify({ post: 'a', text: 'x' }), state, JSON.stringify({ did: 'did:x' })));
  assert.deepEqual(JSON.parse(act('edit', JSON.stringify({ post: 'a', text: 'old' }), state, me)), []);
});

test('writing an entry makes a post with the day in its title', () => {
  const [event] = JSON.parse(act('write', JSON.stringify({ title: 'Garlic goes in', text: 'in', day: '2026-11-04' }), state, me));
  assert.deepEqual(event, { kind: 'weave.post', body: { title: 'Garlic goes in · 4 Nov 2026', text: 'in' } });
});
