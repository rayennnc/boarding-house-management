import { refusedPasswordReason } from './password-blocklist.js';

const OWNER = { name: 'Budi Santoso', email: 'anak.kost.rajin@example.com' };
const reason = (password: string, owner = OWNER) =>
  refusedPasswordReason(password, owner);

describe('refusedPasswordReason', () => {
  it.each(['passwordpassword', 'PasswordPassword', 'PASSWORDPASSWORD'])(
    'refuses the listed password %s in any letter case',
    (password) => {
      expect(reason(password)?.code).toBe('common_password');
    },
  );

  it('refuses a listed password typed in fullwidth letters', () => {
    expect(reason('ｐａｓｓｗｏｒｄｐａｓｓｗｏｒｄ')?.code).toBe(
      'common_password',
    );
  });

  it.each([
    ['the name with a year', 'BudiSantoso2026'],
    ['the name with punctuation', 'Budi.Santoso-2026!'],
    ['the email address', 'Anak.Kost.Rajin@Example.com'],
    ['the part before the @ with digits', 'anak_kost_rajin_99'],
    ['an app name', 'kost booking system'],
    ['an app name with a year', 'Kost-Booking-2026'],
    ['another app name', 'BoardingHouseManagement'],
  ])('refuses %s', (_label, password) => {
    expect(reason(password)?.code).toBe('context_word');
  });

  it.each([
    'budi santoso suka kopi pahit',
    'kost booking system hari minggu',
    'anak kost rajin makan mie',
  ])('accepts "%s", which only contains a name', (password) => {
    expect(reason(password)).toBeUndefined();
  });

  it('matches a name across composed and decomposed accents', () => {
    const owner = {
      name: 'José Andrés Peña'.normalize('NFC'),
      email: 'j@x.co',
    };

    expect(reason('josé andrés peña'.normalize('NFD'), owner)).toBeDefined();
  });

  it('does not treat every number as a name that is a number', () => {
    const owner = { name: '7', email: 'budi@example.com' };

    expect(reason('847362910584721', owner)).toBeUndefined();
  });
});
