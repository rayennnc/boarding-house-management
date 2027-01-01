import type { Locale } from './config';

const id = {
  header: {
    languageLabel: 'Pilih bahasa',
    signIn: 'Masuk',
    signOut: 'Keluar',
    myBookings: 'Pesananku',
  },
  home: {
    rooms: 'Daftar kamar',
    room: 'Kamar',
    perMonth: 'per bulan',
    available: 'Kosong',
    taken: 'Terisi',
    book: 'Pesan',
    noRooms: 'Belum ada kamar.',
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
  booking: {
    title: 'Pesan kamar',
    moveIn: 'Tanggal masuk',
    windowFrom: 'Bisa dipilih dari',
    windowUntil: 'sampai',
    holdNote: 'Kamar ditahan 24 jam setelah dipesan.',
    submit: 'Pesan kamar',
    submitting: 'Sedang memesan…',
    alreadyHolding:
      'Masih ada pesanan yang menunggu. Satu akun hanya bisa menahan satu kamar.',
    seeBookings: 'Lihat pesananku',
    backToRooms: 'Kembali ke daftar kamar',
    notTenant: 'Akun pemilik tidak bisa memesan kamar.',
    notAvailable: 'Kamar ini tidak bisa dipesan saat ini.',
    unavailable: 'Halaman pesan tidak bisa dimuat. Coba lagi sebentar lagi.',
    errors: {
      roomTaken: 'Kamar ini baru saja dipesan orang lain. Pilih kamar lain.',
      dateRefused:
        'Tanggal itu di luar rentang yang bisa dipesan. Muat ulang halaman, lalu pilih lagi.',
      roomGone: 'Kamar ini sudah tidak disewakan.',
      failed: 'Pesanan tidak bisa dibuat. Coba lagi.',
    },
  },
  bookings: {
    title: 'Pesananku',
    empty: 'Belum ada pesanan.',
    seeRooms: 'Lihat daftar kamar',
    moveIn: 'Tanggal masuk',
    monthly: 'Sewa per bulan',
    deposit: 'Deposit',
    until: 'sampai',
    notTenant: 'Akun pemilik tidak punya pesanan.',
    unavailable: 'Pesanan tidak bisa dimuat. Coba lagi sebentar lagi.',
    status: {
      pending: 'Ditahan',
      confirmed: 'Dikonfirmasi',
      active: 'Sedang dihuni',
      ended: 'Selesai',
      expired: 'Kedaluwarsa',
      cancelled: 'Dibatalkan',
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
    myBookings: 'My bookings',
  },
  home: {
    rooms: 'Rooms',
    room: 'Room',
    perMonth: 'per month',
    available: 'Available',
    taken: 'Taken',
    book: 'Book',
    noRooms: 'No rooms yet.',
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
  booking: {
    title: 'Book a room',
    moveIn: 'Move-in date',
    windowFrom: 'Choose a date from',
    windowUntil: 'to',
    holdNote: 'The room is held for 24 hours after you book.',
    submit: 'Book room',
    submitting: 'Booking…',
    alreadyHolding:
      'You already have a booking waiting. An account can hold one room at a time.',
    seeBookings: 'See my bookings',
    backToRooms: 'Back to the rooms',
    notTenant: 'An owner account cannot book rooms.',
    notAvailable: 'This room cannot be booked right now.',
    unavailable: 'Could not load the booking page. Try again in a moment.',
    errors: {
      roomTaken: 'Someone has just booked this room. Choose another one.',
      dateRefused:
        'That date is outside the days you can book. Reload the page and choose again.',
      roomGone: 'This room is no longer for rent.',
      failed: 'Could not make the booking. Try again.',
    },
  },
  bookings: {
    title: 'My bookings',
    empty: 'No bookings yet.',
    seeRooms: 'See the rooms',
    moveIn: 'Move-in date',
    monthly: 'Monthly rent',
    deposit: 'Deposit',
    until: 'until',
    notTenant: 'An owner account has no bookings.',
    unavailable: 'Could not load your bookings. Try again in a moment.',
    status: {
      pending: 'Held',
      confirmed: 'Confirmed',
      active: 'Moved in',
      ended: 'Ended',
      expired: 'Expired',
      cancelled: 'Cancelled',
    },
  },
};

const dictionaries: Record<Locale, Dictionary> = { id, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
