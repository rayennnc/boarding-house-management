import { collectOwnerInput } from './owner-input.js';

const PASSWORD = 'violet kettle sings at dawn';

/** a terminal that gives these answers in order and records what it shows */
function scripted(answers: string[]) {
  const shown: string[] = [];
  const next = (question: string) => {
    shown.push(question);
    const answer = answers.shift();
    if (answer === undefined) throw new Error(`no answer for: ${question}`);
    return Promise.resolve(answer);
  };
  const terminal = {
    ask: next,
    askHidden: (question: string) => next(`(hidden) ${question}`),
    say: (line: string) => void shown.push(line),
  };
  return { terminal, shown };
}

const answersEndingIn = (confirmation: string) => [
  'Sari',
  ' Sari@Example.com ',
  PASSWORD,
  PASSWORD,
  'Kost Melati',
  'Jalan Contoh 1',
  '2',
  confirmation,
];

describe('collectOwnerInput', () => {
  it('returns the cleaned input after a yes', async () => {
    const { terminal, shown } = scripted(answersEndingIn('yes'));

    await expect(collectOwnerInput(terminal)).resolves.toEqual({
      name: 'Sari',
      email: 'sari@example.com',
      password: PASSWORD,
      propertyName: 'Kost Melati',
      address: 'Jalan Contoh 1',
      timezone: 'Asia/Makassar',
    });
    expect(shown).toContain('Time zone:        WITA (Asia/Makassar)');
    expect(shown).toContain('(hidden) Password (hidden): ');
    expect(shown.join('\n')).not.toContain(PASSWORD);
  });

  it.each(['', 'y', 'no'])('returns nothing after "%s"', async (answer) => {
    const { terminal } = scripted(answersEndingIn(answer));

    await expect(collectOwnerInput(terminal)).resolves.toBeNull();
  });

  it('repeats a question until the answer is usable', async () => {
    // each row is what gets typed until that question is satisfied
    const { terminal, shown } = scripted(
      [
        ['', 'Sari'],
        ['not-an-email', 'sari@example.com'],
        ['too short', 'Kost Booking System'],
        [PASSWORD, 'something else entirely'],
        [PASSWORD, PASSWORD],
        [' ', 'Kost Melati'],
        ['x'.repeat(201), 'Jalan Contoh 1'],
        ['4', '1'],
        ['yes'],
      ].flat(),
    );

    await expect(collectOwnerInput(terminal)).resolves.toMatchObject({
      timezone: 'Asia/Jakarta',
    });
    expect(shown.filter((line) => line.startsWith('  ! '))).toEqual([
      '  ! Owner name: is required',
      expect.stringContaining('Owner email:'),
      expect.stringContaining('at least 15 characters'),
      expect.stringContaining('your name, email or the app name'),
      '  ! The two passwords do not match.',
      '  ! Property name: is required',
      expect.stringContaining('Property address:'),
      '  ! Type 1, 2 or 3.',
    ]);
  });
});
