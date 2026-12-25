import { describe, expect, it } from 'vitest';
import { excerpt } from './excerpt';

describe('the start of a task text', () => {
  it('leaves a short text as it is', () => {
    expect(excerpt('Kiek liko?', 10)).toBe('Kiek liko?');
  });
  it('cuts between words and says so', () => {
    expect(excerpt('Kiek obuolių liko?', 14)).toBe('Kiek obuolių …');
    expect(excerpt('Kiek obuolių liko?', 12)).toBe('Kiek obuolių …');
    expect(excerpt('Kiek, obuolių', 7)).toBe('Kiek …');
  });
});
