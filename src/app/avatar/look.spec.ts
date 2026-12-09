import { lookSide } from './look';

describe('avatar look', () => {
  it('lookSide turns toward the heading, straight within 40 px', () => {
    expect(lookSide(100, 900)).toBe(-1);
    expect(lookSide(900, 100)).toBe(1);
    expect(lookSide(520, 500)).toBe(0);
  });
});
