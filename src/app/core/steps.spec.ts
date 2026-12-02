import { stepLabel, stepProgress } from './steps';

describe('How I work progress', () => {
  it('maps the active step to the fill', () => {
    expect([1, 2, 3, 4, 5].map((n) => stepProgress(n))).toEqual([
      '20%',
      '40%',
      '60%',
      '80%',
      '100%',
    ]);
    expect(stepProgress(0)).toBe('0%');
    expect(stepProgress(9)).toBe('100%');
  });

  it('formats the label', () => {
    expect(stepLabel(2, 5, 'LIGHTS UP AS YOU SCROLL')).toBe(
      'STEP 2 OF 5 · LIGHTS UP AS YOU SCROLL',
    );
  });
});
