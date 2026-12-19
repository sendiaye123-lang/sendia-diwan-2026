import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWorkFromDraft,
  estimateReadingMinutes,
  filterAndSortWorks,
  formatDuration,
  generateSafeDocId,
  getSectionStats,
  normalizeArabic,
  parseTagsInput,
  splitWorksByReadingAndListening,
  validateWorkDraft,
} from './libraryUtils';
import { SEED_SHELVES, SEED_WORKS } from '../data/seedLibrary';
import { BLUEPRINT_LIMITS, type Shelf, type Work, type WorkDraft } from '../types/library';

const sampleShelves: Shelf[] = [
  {
    id: 'shelf-thought',
    title: 'مقالات وفكر',
    description: 'كتابات وتأملات',
    category: 'articles',
    order: 1,
    visibility: 'public',
    ownerId: 'owner-1',
  },
];

const sampleWorks: Work[] = [
  {
    id: 'w1',
    title: 'أوراق في العمارة والذاكرة',
    subtitle: 'فصول مختارة',
    description: 'قراءة في ذاكرة الأماكن العربية',
    type: 'book',
    shelfId: 'shelf-thought',
    authorName: 'عبدالله المنصور',
    coverUrl: '',
    cloudUrl: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view',
    cloudProvider: 'google_drive',
    content: 'نص تمهيدي للكتاب...',
    durationSec: 0,
    pageCount: 160,
    tags: ['عمارة', 'ذاكرة'],
    visibility: 'public',
    featured: true,
    ownerId: 'owner-1',
    createdAt: '2026-03-01T10:00:00Z',
  },
  {
    id: 'w2',
    title: 'بودكاست: فن الإنصات والقراءة',
    subtitle: 'الحلقة الأولى',
    description: 'حوار صوتي مسجل حول القراءة العميقة',
    type: 'audio',
    shelfId: 'shelf-thought',
    authorName: 'عبدالله المنصور',
    coverUrl: '',
    cloudUrl: 'https://archive.org/details/deep-reading-ar',
    cloudProvider: 'archive_org',
    content: '',
    durationSec: 2535,
    pageCount: 0,
    tags: ['قراءة', 'صوتيات'],
    visibility: 'public',
    featured: false,
    ownerId: 'owner-1',
    createdAt: '2026-03-10T10:00:00Z',
  },
];

test('normalizeArabic unifies alef, ta marbuta, and strips diacritics', () => {
  assert.equal(normalizeArabic('أَوْرَاقٌ فِي العِمَارَةِ'), 'اوراق في العماره');
  assert.equal(normalizeArabic('إسلامية آمنة'), 'اسلاميه امنه');
});

test('filterAndSortWorks filters by type, Arabic normalized query, and cloud status', () => {
  const audioOnly = filterAndSortWorks(sampleWorks, {
    type: 'audio',
    shelfId: 'all',
    query: '',
    cloudOnly: false,
    sort: 'featured',
  });
  assert.equal(audioOnly.length, 1);
  assert.equal(audioOnly[0].id, 'w2');

  // Query without hamza matches 'أوراق'
  const searchMatch = filterAndSortWorks(sampleWorks, {
    type: 'all',
    shelfId: 'all',
    query: 'اوراق العماره',
    cloudOnly: false,
    sort: 'featured',
  });
  assert.equal(searchMatch.length, 1);
  assert.equal(searchMatch[0].id, 'w1');
});

test('formatDuration handles minutes and hours cleanly', () => {
  assert.equal(formatDuration(2535), '42:15');
  assert.equal(formatDuration(3725), '1:02:05');
  assert.equal(formatDuration(0), '00:00');
});

test('validateWorkDraft blocks empty required fields and invalid URLs', () => {
  const emptyDraft: WorkDraft = {
    title: '',
    subtitle: '',
    description: '',
    type: 'article',
    shelfId: '',
    authorName: '',
    coverUrl: '',
    cloudUrl: 'javascript:alert(1)',
    content: '',
    durationMinutes: '',
    pageCount: '',
    tagsInput: '',
    visibility: 'public',
    featured: false,
  };
  const result = validateWorkDraft(emptyDraft, sampleShelves);
  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.authorName);
  assert.ok(result.errors.shelfId);
  assert.ok(result.errors.cloudUrl);
});

test('parseTagsInput deduplicates and enforces max 8 tags limit', () => {
  const tags = parseTagsInput('أدب، تاريخ، فكر، أدب، شعر، سفر، فن، لغة، فلسفة، علوم');
  assert.equal(tags.length, BLUEPRINT_LIMITS.WORK_MAX_TAGS);
  assert.equal(tags[0], 'أدب');
});

test('buildWorkFromDraft detects provider and respects blueprint bounds', () => {
  const draft: WorkDraft = {
    title: 'رسالة إلى صديق قارئ',
    subtitle: 'مقال قصير',
    description: 'تأملات حول مشاركة الكتب.',
    type: 'book',
    shelfId: 'shelf-thought',
    authorName: 'الكاتب',
    coverUrl: '',
    cloudUrl: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view',
    content: '',
    durationMinutes: '',
    pageCount: '120',
    tagsInput: 'كتب، قراءة',
    visibility: 'public',
    featured: true,
  };
  const work = buildWorkFromDraft(draft, 'uid-123');
  assert.equal(work.cloudProvider, 'google_drive');
  assert.equal(work.pageCount, 120);
  assert.match(work.id, BLUEPRINT_LIMITS.ID_PATTERN);
  assert.match(generateSafeDocId('book'), BLUEPRINT_LIMITS.ID_PATTERN);
  assert.ok(estimateReadingMinutes('', 120) > 0);
});

test('SEED_SHELVES defines all 7 requested sections and SEED_WORKS starts cleanly empty', () => {
  assert.equal(SEED_SHELVES.length, 7);
  const titles = SEED_SHELVES.map((s) => s.title);
  assert.deepEqual(titles, [
    'قسم القرآن',
    'الشيخ أحمد بمب خادم الرسول',
    'مقالات دينية ودنيوية',
    'اللغة',
    'العلوم الشرعية والدينية',
    'التاريخ والسيرة',
    'المتفرقة',
  ]);
  assert.equal(SEED_WORKS.length, 0);

  for (const shelf of SEED_SHELVES) {
    const stats = getSectionStats(shelf.id, SEED_WORKS);
    assert.equal(stats.writtenCount, 0);
    assert.equal(stats.audioCount, 0);
    assert.equal(stats.total, 0);
  }
});

test('splitWorksByReadingAndListening and getSectionStats separate books/articles from audio', () => {
  const split = splitWorksByReadingAndListening(sampleWorks);
  assert.equal(split.written.length, 1);
  assert.equal(split.audio.length, 1);
  assert.equal(split.audio[0].type, 'audio');
  assert.notEqual(split.written[0].type, 'audio');

  const stats = getSectionStats('shelf-thought', sampleWorks);
  assert.equal(stats.writtenCount, 1);
  assert.equal(stats.audioCount, 1);
  assert.equal(stats.total, 2);
});

