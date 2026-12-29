import type { Locale } from './config';

const id = {
  header: {
    languageLabel: 'Pilih bahasa',
    signIn: 'Masuk',
    signOut: 'Keluar',
  },
  home: {
    rooms: 'Daftar kamar',
    room: 'Kamar',
    moveIn: 'Tanggal masuk',
    search: 'Cari kamar kosong',
    showAll: 'Tampilkan semua kamar',
    freeFrom: 'Kamar kosong mulai',
    perMonth: 'per bulan',
    noRooms: 'Belum ada kamar.',
    noFreeRooms: 'Tidak ada kamar kosong mulai tanggal itu.',
    noProperty: 'Belum ada kost yang terdaftar.',
    unavailable: 'Daftar kamar tidak bisa dimuat. Coba lagi sebentar lagi.',
  },
  login: {
    title: 'Masuk',
    email: 'Email',
    password: 'Kata sandi',
    submit: 'Masuk',
    submitting: 'Sedang masuk…',
    wrongCredentials: 'Email atau kata sandi salah.',
    tooManyAttempts: 'Terlalu banyak percobaan. Coba lagi nanti.',
    failed: 'Tidak bisa masuk. Coba lagi.',
  },
};

export type Dictionary = typeof id;

// the type makes a missing or extra English text a build error
const en: Dictionary = {
  header: {
    languageLabel: 'Choose a language',
    signIn: 'Sign in',
    signOut: 'Sign out',
  },
  home: {
    rooms: 'Rooms',
    room: 'Room',
    moveIn: 'Move-in date',
    search: 'Find free rooms',
    showAll: 'Show all rooms',
    freeFrom: 'Rooms free from',
    perMonth: 'per month',
    noRooms: 'No rooms yet.',
    noFreeRooms: 'No rooms are free from that date.',
    noProperty: 'No boarding house is listed yet.',
    unavailable: 'Could not load the rooms. Try again in a moment.',
  },
  login: {
    title: 'Sign in',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in',
    submitting: 'Signing in…',
    wrongCredentials: 'Wrong email or password.',
    tooManyAttempts: 'Too many attempts. Try again later.',
    failed: 'Could not sign in. Try again.',
  },
};

const dictionaries: Record<Locale, Dictionary> = { id, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
