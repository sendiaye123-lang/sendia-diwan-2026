import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCloudLink } from './cloudResolver';

test('empty cloud link resolves to native in-app publication', () => {
  const res = resolveCloudLink('', 'article');
  assert.equal(res.valid, true);
  assert.equal(res.provider, 'native');
  assert.equal(res.embedUrl, null);
});

test('Google Drive file link converts to preview embed and direct download', () => {
  const res = resolveCloudLink(
    'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing',
    'book',
  );
  assert.equal(res.valid, true);
  assert.equal(res.provider, 'google_drive');
  assert.equal(res.embedUrl, 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/preview');
  assert.equal(
    res.downloadUrl,
    'https://drive.google.com/uc?export=download&id=1AbCdEfGhIjKlMnOpQrStUvWxYz',
  );
  assert.equal(res.isEmbeddable, true);
});

test('Dropbox audio link converts dl=0 to raw=1 stream and dl=1 download', () => {
  const res = resolveCloudLink(
    'https://www.dropbox.com/s/xyz123/lecture-01.mp3?dl=0',
    'audio',
  );
  assert.equal(res.valid, true);
  assert.equal(res.provider, 'dropbox');
  assert.equal(res.isDirectAudio, true);
  assert.ok(res.streamUrl?.includes('raw=1'));
  assert.ok(res.downloadUrl?.includes('dl=1'));
});

test('Archive.org details link produces embed URL', () => {
  const res = resolveCloudLink('https://archive.org/details/arabic-poetry-readings', 'audio');
  assert.equal(res.valid, true);
  assert.equal(res.provider, 'archive_org');
  assert.equal(res.embedUrl, 'https://archive.org/embed/arabic-poetry-readings');
  assert.equal(res.isEmbeddable, true);
});

test('Direct MP3 link is recognized as directly playable audio', () => {
  const res = resolveCloudLink('https://cdn.example.com/audio/episode4.mp3', 'audio');
  assert.equal(res.valid, true);
  assert.equal(res.provider, 'direct_link');
  assert.equal(res.isDirectAudio, true);
  assert.equal(res.streamUrl, 'https://cdn.example.com/audio/episode4.mp3');
});

test('Malicious javascript: and malformed URLs are strictly rejected', () => {
  const jsRes = resolveCloudLink('javascript:alert(1)', 'book');
  assert.equal(jsRes.valid, false);
  assert.ok(jsRes.error);

  const badRes = resolveCloudLink('not a url at all', 'article');
  assert.equal(badRes.valid, false);
  assert.ok(badRes.error);
});
