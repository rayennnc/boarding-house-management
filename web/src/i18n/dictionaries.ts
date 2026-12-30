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
    noAccount: 'Belum punya akun?',
    register: 'Daftar',
  },
  register: {
    title: 'Daftar',
    name: 'Nama',
    email: 'Email',
    password: 'Kata sandi',
    passwordHint:
      'Minimal 15 karakter. Coba beberapa kata yang tidak saling berhubungan.',
    show: 'Tampilkan',
    hide: 'Sembunyikan',
    submit: 'Daftar',
    submitting: 'Sedang mendaftar…',
    haveAccount: 'Sudah punya akun?',
    signIn: 'Masuk',
    emailTaken: 'Email ini sudah terdaftar.',
    tooManyAttempts: 'Terlalu banyak percobaan. Coba lagi nanti.',
    failed: 'Tidak bisa mendaftar. Coba lagi.',
    errors: {
      name: {
        too_short: 'Isi nama.',
        too_long: 'Nama maksimal 100 karakter.',
        control_characters: 'Nama tidak boleh berisi karakter kontrol.',
        no_visible_character: 'Nama harus berisi huruf atau angka.',
        other: 'Periksa kembali nama.',
      },
      email: {
        invalid_format: 'Masukkan alamat email yang valid.',
        too_long: 'Email maksimal 254 karakter.',
        other: 'Periksa kembali email.',
      },
      password: {
        too_short: 'Kata sandi minimal 15 karakter.',
        too_long: 'Kata sandi maksimal 128 karakter.',
        common_password:
          'Kata sandi ini terlalu umum. Coba beberapa kata yang tidak saling berhubungan.',
        context_word:
          'Kata sandi ini dibuat dari nama, email, atau nama aplikasi. Coba beberapa kata yang tidak saling berhubungan.',
        other: 'Periksa kembali kata sandi.',
      },
    },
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
    noAccount: 'No account yet?',
    register: 'Sign up',
  },
  register: {
    title: 'Sign up',
    name: 'Name',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 15 characters. Try a few unrelated words.',
    show: 'Show',
    hide: 'Hide',
    submit: 'Sign up',
    submitting: 'Signing up…',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
    emailTaken: 'This email is already registered.',
    tooManyAttempts: 'Too many attempts. Try again later.',
    failed: 'Could not sign up. Try again.',
    errors: {
      name: {
        too_short: 'Enter your name.',
        too_long: 'The name can be at most 100 characters.',
        control_characters: 'The name cannot contain control characters.',
        no_visible_character: 'The name needs a letter or a number.',
        other: 'Check your name.',
      },
      email: {
        invalid_format: 'Enter a valid email address.',
        too_long: 'The email can be at most 254 characters.',
        other: 'Check your email.',
      },
      password: {
        too_short: 'The password needs at least 15 characters.',
        too_long: 'The password can be at most 128 characters.',
        common_password:
          'This password is too common. Try a few unrelated words.',
        context_word:
          'This password is built from your name, email or the app name. Try a few unrelated words.',
        other: 'Check your password.',
      },
    },
  },
};

const dictionaries: Record<Locale, Dictionary> = { id, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
