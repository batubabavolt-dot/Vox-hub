import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseYoutubeVideoId,
  trimDmMessagesToCap,
  shouldAutoDeleteRoom,
  generateFourDigitTag,
  parseFriendTagQuery,
  verifyAdminPin,
  calculateLocalStorageBytes,
  formatBytes,
  getIceServersConfig,
  buildShareUrl,
} from './onyxLogic';

test('parseYoutubeVideoId parses watch, short, embed, and raw video IDs', () => {
  assert.equal(parseYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseYoutubeVideoId('https://youtu.be/jNQXAC9IVRw?t=12'), 'jNQXAC9IVRw');
  assert.equal(parseYoutubeVideoId('https://www.youtube.com/shorts/abcdefghijk'), 'abcdefghijk');
  assert.equal(parseYoutubeVideoId('9bZkp7q19f0'), '9bZkp7q19f0');
  assert.equal(parseYoutubeVideoId('https://example.com/not-youtube'), null);
});

test('trimDmMessagesToCap keeps newest messages and returns oldest IDs for deletion', () => {
  const messages = Array.from({ length: 80 }, (_, idx) => ({
    id: `m_${idx + 1}`,
    createdAt: 1000 + idx,
  }));
  const { kept, prunedIds } = trimDmMessagesToCap(messages, 75);
  assert.equal(kept.length, 75);
  assert.equal(prunedIds.length, 5);
  assert.deepEqual(prunedIds, ['m_1', 'm_2', 'm_3', 'm_4', 'm_5']);
  assert.equal(kept[0].id, 'm_6');
  assert.equal(kept[74].id, 'm_80');
});

test('shouldAutoDeleteRoom returns true only when last user leaves', () => {
  assert.equal(shouldAutoDeleteRoom([]), true);
  assert.equal(shouldAutoDeleteRoom(['uid_1']), false);
});

test('generateFourDigitTag returns valid 4-digit string', () => {
  const tag1 = generateFourDigitTag('user-abc-123');
  const tag2 = generateFourDigitTag('user-abc-123');
  assert.match(tag1, /^\d{4}$/);
  assert.equal(tag1, tag2);
  assert.match(generateFourDigitTag(), /^\d{4}$/);
});

test('parseFriendTagQuery parses full username#tag, #tag, and bare 4-digit tags', () => {
  assert.deepEqual(parseFriendTagQuery('Batu#2008'), { username: 'Batu', tag: '2008' });
  assert.deepEqual(parseFriendTagQuery('#4821'), { username: undefined, tag: '4821' });
  assert.deepEqual(parseFriendTagQuery('4821'), { tag: '4821' });
  assert.deepEqual(parseFriendTagQuery('Kaan'), { username: 'Kaan' });
});

test('verifyAdminPin accepts 2008 and rejects invalid PINs', () => {
  assert.equal(verifyAdminPin('2008'), true);
  assert.equal(verifyAdminPin('1234'), false);
  assert.equal(verifyAdminPin('200'), false);
  assert.equal(verifyAdminPin('abcd'), false);
});

test('calculateLocalStorageBytes & formatBytes compute accurate sizes', () => {
  const bytes = calculateLocalStorageBytes({ 'onyx-theme': 'dark' });
  assert.equal(bytes, ('onyx-theme'.length + 'dark'.length) * 2);
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
});

test('getIceServersConfig includes Google STUN and optional Metered.ca TURN servers', () => {
  const stunOnly = getIceServersConfig();
  assert.equal(stunOnly.length, 3);
  const withTurn = getIceServersConfig('user1', 'pass1');
  assert.equal(withTurn.length, 6);
  assert.equal(withTurn[3].username, 'user1');
});

test('buildShareUrl builds production Vox Hub URLs', () => {
  assert.equal(buildShareUrl('/admin-x9k2'), 'https://vox-hub-wine.vercel.app/admin-x9k2');
  assert.equal(buildShareUrl('?room=abc'), 'https://vox-hub-wine.vercel.app/?room=abc');
});
