import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatVideoDuration,
  extractPipedVideoId,
  buildVideoEmbedUrl,
  parseDailymotionResponse,
  parseArchiveResponse,
  parsePipedSearchResponse,
  PLATFORMS_CONFIG,
} from './videoSearchLogic';

test('formatVideoDuration formats seconds, hours, live, and empty values', () => {
  assert.equal(formatVideoDuration(65), '01:05');
  assert.equal(formatVideoDuration(3665), '1:01:05');
  assert.equal(formatVideoDuration(-1), 'Canlı');
  assert.equal(formatVideoDuration(null), 'Süre yok');
});

test('extractPipedVideoId extracts 11-char IDs from Piped watch paths', () => {
  assert.equal(extractPipedVideoId('/watch?v=inmtIsvuLQ0'), 'inmtIsvuLQ0');
  assert.equal(extractPipedVideoId('/watch?v=invalid'), null);
});

test('buildVideoEmbedUrl builds correct iframe URLs for all 3 sources', () => {
  assert.equal(
    buildVideoEmbedUrl('youtube', 'dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
  );
  assert.equal(
    buildVideoEmbedUrl('dailymotion', 'x9hptfm'),
    'https://www.dailymotion.com/embed/video/x9hptfm'
  );
  assert.equal(
    buildVideoEmbedUrl('archive', 'charliechaplinthenewjanitor1914'),
    'https://archive.org/embed/charliechaplinthenewjanitor1914'
  );
});

test('parseDailymotionResponse maps list results cleanly', () => {
  const res = parseDailymotionResponse({
    list: [
      { id: 'x9hptfm', title: 'Space Flight', thumbnail_url: 'https://dm.example/t.jpg', duration: 185 },
    ],
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].source, 'dailymotion');
  assert.equal(res[0].durationLabel, '03:05');
});

test('parseArchiveResponse maps Internet Archive docs with img service thumbnails', () => {
  const res = parseArchiveResponse({
    response: {
      docs: [{ identifier: 'nosferatu_1922', title: 'Nosferatu (1922)' }],
    },
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].source, 'archive');
  assert.equal(res[0].thumbnailUrl, 'https://archive.org/services/img/nosferatu_1922');
});

test('parsePipedSearchResponse maps YouTube streams and skips non-streams', () => {
  const res = parsePipedSearchResponse({
    items: [
      { type: 'channel', url: '/channel/123', title: 'Ignore' },
      { type: 'stream', url: '/watch?v=inmtIsvuLQ0', title: 'Lofi Beats', duration: 120, uploaderName: 'Lofi' },
    ],
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].id, 'inmtIsvuLQ0');
  assert.equal(res[0].durationLabel, '02:00');
});

test('PLATFORMS_CONFIG includes active YouTube, Dailymotion, Archive and upcoming slots', () => {
  const activeIds = PLATFORMS_CONFIG.filter((p) => p.available).map((p) => p.id);
  const upcomingIds = PLATFORMS_CONFIG.filter((p) => !p.available).map((p) => p.id);
  assert.deepEqual(activeIds, ['youtube', 'dailymotion', 'archive']);
  assert.deepEqual(upcomingIds, ['cinexma', 'cinelite', 'vivarium', 'arrowtv']);
});

