import { describe, expect, it } from 'vitest';
import { fileUrl, offlineFiles, offlineVersion } from './offline';

describe('offline files', () => {
  it('turns pages into their folder URL', () => {
    expect(fileUrl('index.html', '')).toBe('/');
    expect(fileUrl('ru/index.html', '')).toBe('/ru/');
    expect(fileUrl('ru/tasks/abc/index.html', '/tiltas')).toBe('/tiltas/ru/tasks/abc/');
    expect(fileUrl('_astro/x.1a2b.js', '')).toBe('/_astro/x.1a2b.js');
    expect(fileUrl('catalog.json', '/tiltas')).toBe('/tiltas/catalog.json');
  });
  it('keeps out the worker itself and hidden files', () => {
    expect(fileUrl('sw.js', '')).toBeNull();
    expect(fileUrl('.nojekyll', '')).toBeNull();
    expect(fileUrl('audio/abc.mp3', '')).toBeNull();
    expect(fileUrl('_astro/x.js.map', '')).toBeNull();
  });
  it('gives a sorted list and a version that follows the content', () => {
    const files = offlineFiles({ 'ru/index.html': 'b', 'en/index.html': 'a', 'sw.js': 'c' }, '');
    expect(Object.keys(files)).toEqual(['/en/', '/ru/']);
    expect(offlineVersion(files)).toBe(offlineVersion({ '/en/': 'a', '/ru/': 'b' }));
    expect(offlineVersion(files)).not.toBe(offlineVersion({ '/en/': 'a', '/ru/': 'x' }));
  });
});
