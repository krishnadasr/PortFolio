import { normalise, validateContact } from './contact-form';

const ok = {
  name: 'Asha Nair',
  email: 'you@company.com',
  type: 'website',
  budget: '',
  message: 'x'.repeat(20),
};

describe('validateContact (shared by form and server)', () => {
  it('accepts a valid message', () => expect(validateContact(ok)).toEqual({}));

  it.each([
    ['A', 'short'],
    ['As', undefined],
    ['x'.repeat(80), undefined],
    ['x'.repeat(81), 'long'],
    ['   ', 'required'],
  ])('name %j → %s', (name, err) => expect(validateContact({ ...ok, name }).name).toBe(err));

  it.each([
    ['a@b', 'format'],
    ['you@company.com', undefined],
    ['you@company', 'format'],
    ['you @company.com', 'format'],
    ['', 'required'],
  ])('email %j → %s', (email, err) => expect(validateContact({ ...ok, email }).email).toBe(err));

  it.each([
    [19, 'short'],
    [20, undefined],
    [2000, undefined],
    [2001, 'long'],
  ])('message of %i chars → %s', (n, err) =>
    expect(validateContact({ ...ok, message: 'x'.repeat(n) }).message).toBe(err),
  );

  it('requires a known type', () => {
    expect(validateContact({ ...ok, type: '' }).type).toBe('required');
    expect(validateContact({ ...ok, type: 'spaceship' }).type).toBe('format');
  });

  it('an empty form has 4 errors (budget is optional)', () => {
    expect(Object.keys(validateContact({}))).toEqual(['name', 'email', 'type', 'message']);
  });

  it('drops the budget for a full-time hire and limits its length otherwise', () => {
    expect(normalise({ ...ok, type: 'hire', budget: 'x' }).budget).toBe('');
    expect(validateContact({ ...ok, budget: 'x'.repeat(61) }).budget).toBe('long');
  });
});
