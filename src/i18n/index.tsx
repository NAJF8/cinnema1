import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '../lib/format'

const dict = {
  ar: {
    brand: 'السينما العراقية',
    nav_movies: 'الأفلام',
    nav_tickets: 'تذاكري',
    nav_home: 'الرئيسية',
    lang_switch: 'English',
    skip: 'تخطَّ إلى المحتوى',
    demo_badge: 'نسخة تجريبية',
    hero_kicker: 'يُعرض الآن',
    hero_cta: 'احجز مقعدك',
    hero_secondary: 'تفاصيل الفيلم',
    now_showing: 'يُعرض الآن',
    coming_soon: 'قريبًا',
    see_all: 'كل الأفلام',
    min: 'د',
    rated: 'التصنيف',
    release: 'العرض',
    from_price: 'يبدأ من',
    showtimes_today: 'عروض متاحة',
    notify: 'قريبًا',
    cinema: 'السينما',
    date: 'التاريخ',
    showtime: 'وقت العرض',
    hall: 'القاعة',
    choose_cinema: 'اختر السينما',
    choose_date: 'اختر اليوم',
    choose_time: 'اختر وقت العرض',
    choose_seats: 'اختر المقاعد',
    today: 'اليوم',
    tomorrow: 'غدًا',
    no_showtimes: 'لا توجد عروض في هذا اليوم لهذه السينما.',
    time_passed: 'انتهى',
    seats_left: 'مقعد متاح',
    select_time_first: 'اختر وقت العرض للمتابعة',
    synopsis: 'القصة',
    director: 'إخراج',
    language: 'اللغة',
    // seats
    screen: 'الشاشة',
    entrance: 'المدخل',
    exit: 'مخرج',
    view_3d: 'ثلاثي الأبعاد',
    view_map: 'خريطة المقاعد',
    view_label: 'طريقة العرض',
    reset_view: 'إعادة الكاميرا',
    lights_on: 'الإضاءة',
    lights_off: 'إطفاء الإضاءة',
    seat_hint: 'اسحب لتنظر حولك',
    intro_title: 'اختر مقعدك بتجربة ثلاثية الأبعاد',
    intro_sub: 'شاهد الشاشة من مكانك قبل أن تحجز',
    mini_map: 'خريطة مصغّرة',
    seat_view: 'من المقعد',
    overview: 'منظور القاعة',
    gesture_hint: 'اسحب للتدوير · اقرص للتقريب · المس مقعدًا للاختيار',
    gesture_hint_desktop: 'اسحب للتدوير · عجلة الفأرة للتقريب · انقر على مقعد للاختيار',
    available: 'متاح',
    selected: 'محدد',
    reserved: 'محجوز',
    disabled: 'غير متاح',
    premium: 'مميّز',
    couple: 'ثنائي',
    standard: 'عادي',
    seat: 'مقعد',
    seat_standard: 'مقعد عادي',
    seat_premium: 'مقعد مميّز',
    seat_couple: 'مقعد ثنائي (لشخصين)',
    seats_selected_n: (n: number) => (n === 0 ? 'لم تختر مقاعد' : n === 1 ? 'مقعد واحد محدد' : n === 2 ? 'مقعدان محددان' : `${n} مقاعد محددة`),
    seats: 'المقاعد',
    total: 'المجموع',
    continue: 'متابعة',
    pick_seat_first: 'اختر مقعدًا للمتابعة',
    max_seats: (n: number) => `الحد الأقصى ${n} مقاعد في الحجز الواحد`,
    summary: 'ملخص الحجز',
    movie: 'الفيلم',
    show_summary: 'عرض الملخص',
    hide_summary: 'إخفاء',
    remove: 'إزالة',
    guests_n: (n: number) => (n === 2 ? 'شخصان' : `${n}`),
    seat_a11y: (id: string, kind: string, status: string, price: string) => `المقعد ${id}، ${kind}، ${status}، ${price}`,
    map_a11y: 'خريطة مقاعد القاعة. استخدم الأسهم للتنقل والمسافة للاختيار.',
    canvas_a11y: 'عرض ثلاثي الأبعاد للقاعة. للوصول الكامل بلوحة المفاتيح استخدم عرض خريطة المقاعد.',
    loading_hall: 'نجهّز القاعة…',
    row: 'الصف',
    fallback_notice: 'تم التحويل إلى خريطة المقاعد لأن جهازك لا يدعم العرض الثلاثي الأبعاد بسلاسة.',
    ctx_lost: 'توقف العرض ثلاثي الأبعاد، نعرض الخريطة بدلًا منه.',
    // checkout
    checkout: 'إتمام الحجز',
    your_details: 'بياناتك',
    full_name: 'الاسم الكامل',
    phone: 'رقم الهاتف',
    phone_hint: 'مثال: 07701234567',
    payment: 'طريقة الدفع',
    pay_cash: 'الدفع في السينما',
    pay_cash_d: 'ادفع نقدًا عند الاستلام قبل العرض بـ 30 دقيقة',
    pay_card: 'بطاقة مصرفية',
    pay_card_d: 'Visa / Mastercard',
    pay_zaincash: 'زين كاش',
    pay_zaincash_d: 'المحفظة الإلكترونية',
    pay_asiapay: 'آسيا باي',
    pay_asiapay_d: 'المحفظة الإلكترونية',
    demo_payment: 'وضع تجريبي: لا يتم أي دفع حقيقي ولا يُخصم أي مبلغ. هذه الحجوزات للعرض فقط.',
    confirm_booking: 'تأكيد الحجز',
    held_for: 'المقاعد محجوزة لك لمدة',
    hold_expired: 'انتهت مدة تثبيت المقاعد. اختر مقاعدك من جديد.',
    back_to_seats: 'العودة إلى المقاعد',
    err_name: 'اكتب اسمك',
    err_phone: 'أدخل رقم هاتف عراقي صحيح (07XXXXXXXXX)',
    conflict: (ids: string) => `عذرًا، تم حجز ${ids} للتو. اختر مقاعد أخرى.`,
    empty_checkout: 'لا توجد مقاعد محددة.',
    confirming: 'نثبّت مقاعدك',
    // ticket
    ticket_title: 'تذكرتك جاهزة',
    booking_id: 'رقم الحجز',
    qr_note: 'اعرض الرمز عند المدخل',
    demo_ticket: 'تذكرة تجريبية',
    home: 'العودة للرئيسية',
    my_tickets: 'تذاكري',
    no_tickets: 'لا توجد تذاكر بعد',
    no_tickets_d: 'احجز فيلمك الأول وستظهر تذكرتك هنا.',
    browse_movies: 'تصفّح الأفلام',
    // generic
    loading: 'جارٍ التحميل',
    error_generic: 'حدث خطأ غير متوقع',
    retry: 'إعادة المحاولة',
    not_found: 'الصفحة غير موجودة',
    not_found_d: 'ربما انتهى العرض. عُد إلى الرئيسية.',
    footer_demo: 'Iraqi Cinema منتج تجريبي. الأفلام والحجوزات والدفع بيانات وهمية للعرض فقط.',
    cinemas: 'دور العرض',
    cin_title: 'أين تشاهد؟',
    hall_class_regular: 'عادية',
    hall_class_vip: 'VIP',
    hall_class_gold: 'غولد كلاس',
    hall_class_atmos: 'دولبي أتموس',
    hall_class_max: 'ماكس',
    hall_class_imax: 'آي ماكس',
    hall_class_outdoor: 'سينما مفتوحة',
    score: 'التقييم',
    story_title: 'اختر مقعدك من داخل القاعة',
    story_body: 'لا قوائم أرقام. ندور في القاعة، نقترب من الشاشة، ونجلس حيث نحب.',
  },
  en: {
    brand: 'Iraqi Cinema',
    nav_movies: 'Movies',
    nav_tickets: 'My tickets',
    nav_home: 'Home',
    lang_switch: 'العربية',
    skip: 'Skip to content',
    demo_badge: 'Demo',
    hero_kicker: 'Now showing',
    hero_cta: 'Book your seat',
    hero_secondary: 'Details',
    now_showing: 'Now showing',
    coming_soon: 'Coming soon',
    see_all: 'All movies',
    min: 'min',
    rated: 'Rated',
    release: 'Release',
    from_price: 'From',
    showtimes_today: 'showtimes',
    notify: 'Coming soon',
    cinema: 'Cinema',
    date: 'Date',
    showtime: 'Showtime',
    hall: 'Hall',
    choose_cinema: 'Choose a cinema',
    choose_date: 'Choose a day',
    choose_time: 'Choose a showtime',
    choose_seats: 'Choose seats',
    today: 'Today',
    tomorrow: 'Tomorrow',
    no_showtimes: 'No showtimes on this day for this cinema.',
    time_passed: 'Ended',
    seats_left: 'seats left',
    select_time_first: 'Pick a showtime to continue',
    synopsis: 'Story',
    director: 'Director',
    language: 'Language',
    screen: 'SCREEN',
    entrance: 'Entrance',
    exit: 'Exit',
    view_3d: '3D View',
    view_map: 'Seat Map',
    view_label: 'View mode',
    reset_view: 'Reset camera',
    lights_on: 'Lights',
    lights_off: 'Lights off',
    seat_hint: 'Drag to look around',
    intro_title: 'Pick your seat in 3D',
    intro_sub: 'See the screen from your seat before you book',
    mini_map: 'Mini map',
    seat_view: 'From seat',
    overview: 'Hall overview',
    gesture_hint: 'Drag to rotate · pinch to zoom · tap a seat to select',
    gesture_hint_desktop: 'Drag to rotate · scroll to zoom · click a seat to select',
    available: 'Available',
    selected: 'Selected',
    reserved: 'Reserved',
    disabled: 'Unavailable',
    premium: 'Premium',
    couple: 'Couple',
    standard: 'Standard',
    seat: 'Seat',
    seat_standard: 'Standard Seat',
    seat_premium: 'Premium Seat',
    seat_couple: 'Couple Seat (2 guests)',
    seats_selected_n: (n: number) => (n === 0 ? 'No seats selected' : n === 1 ? '1 Seat Selected' : `${n} Seats Selected`),
    seats: 'Seats',
    total: 'Total',
    continue: 'Continue',
    pick_seat_first: 'Select a seat to continue',
    max_seats: (n: number) => `Up to ${n} seats per booking`,
    summary: 'Booking summary',
    movie: 'Movie',
    show_summary: 'Show summary',
    hide_summary: 'Hide',
    remove: 'Remove',
    guests_n: (n: number) => `${n} guests`,
    seat_a11y: (id: string, kind: string, status: string, price: string) => `Seat ${id}, ${kind}, ${status}, ${price}`,
    map_a11y: 'Hall seat map. Use arrow keys to move and space to select.',
    canvas_a11y: '3D view of the hall. For full keyboard access use the Seat Map view.',
    loading_hall: 'Preparing the hall…',
    row: 'Row',
    fallback_notice: "Showing the seat map because your device can't render 3D smoothly.",
    ctx_lost: '3D view stopped. Showing the seat map instead.',
    checkout: 'Checkout',
    your_details: 'Your details',
    full_name: 'Full name',
    phone: 'Phone number',
    phone_hint: 'e.g. 07701234567',
    payment: 'Payment method',
    pay_cash: 'Cash at Cinema',
    pay_cash_d: 'Pay at the counter 30 minutes before the show',
    pay_card: 'Card',
    pay_card_d: 'Visa / Mastercard',
    pay_zaincash: 'ZainCash',
    pay_zaincash_d: 'Mobile wallet',
    pay_asiapay: 'AsiaPay',
    pay_asiapay_d: 'Mobile wallet',
    demo_payment: 'Demo mode: no real payment is processed and nothing is charged. These bookings are for demonstration only.',
    confirm_booking: 'Confirm booking',
    held_for: 'Your seats are held for',
    hold_expired: 'Your seat hold expired. Please choose your seats again.',
    back_to_seats: 'Back to seats',
    err_name: 'Enter your name',
    err_phone: 'Enter a valid Iraqi phone number (07XXXXXXXXX)',
    conflict: (ids: string) => `Sorry, ${ids} was just taken. Please choose other seats.`,
    empty_checkout: 'No seats selected.',
    confirming: 'Securing your seats',
    ticket_title: 'Your ticket is ready',
    booking_id: 'Booking ID',
    qr_note: 'Show this code at the entrance',
    demo_ticket: 'Demo ticket',
    home: 'Back to home',
    my_tickets: 'My tickets',
    no_tickets: 'No tickets yet',
    no_tickets_d: 'Book your first movie and your ticket will appear here.',
    browse_movies: 'Browse movies',
    loading: 'Loading',
    error_generic: 'Something went wrong',
    retry: 'Try again',
    not_found: 'Page not found',
    not_found_d: 'The show may be over. Head back home.',
    footer_demo: 'Iraqi Cinema is a demo product. Movies, bookings and payments are fictional.',
    cinemas: 'Cinemas',
    cin_title: 'Where to watch',
    hall_class_regular: 'Regular',
    hall_class_vip: 'VIP',
    hall_class_gold: 'Gold Class',
    hall_class_atmos: 'Dolby Atmos',
    hall_class_max: 'MAX',
    hall_class_imax: 'I MAX',
    hall_class_outdoor: 'Outdoor',
    score: 'Score',
    story_title: 'Pick your seat from inside the room',
    story_body: 'No number lists. Turn around the hall, move toward the screen, and sit where you want.',
  },
} as const

type Dict = typeof dict.ar
export type Key = keyof Dict

interface I18n {
  lang: Lang
  dir: 'rtl' | 'ltr'
  setLang: (l: Lang) => void
  t: <K extends Key>(k: K, ...args: Dict[K] extends (...a: infer A) => unknown ? A : []) => string
}

const Ctx = createContext<I18n | null>(null)
const STORAGE = 'cinema-iraq.lang'

function initialLang(): Lang {
  try {
    const s = localStorage.getItem(STORAGE)
    if (s === 'ar' || s === 'en') return s
  } catch {
    /* ignore */
  }
  return 'ar'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    document.title = lang === 'ar' ? 'السينما العراقية — Iraqi Cinema' : 'Iraqi Cinema — السينما العراقية'
  }, [lang, dir])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(STORAGE, l)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo<I18n>(
    () => ({
      lang,
      dir,
      setLang,
      t: ((k: Key, ...args: unknown[]) => {
        const v = dict[lang][k] as unknown
        return typeof v === 'function' ? (v as (...a: unknown[]) => string)(...args) : (v as string)
      }) as I18n['t'],
    }),
    [lang, dir, setLang],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useI18n outside provider')
  return c
}
