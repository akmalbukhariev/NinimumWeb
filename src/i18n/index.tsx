import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import app from './app.json';

export type Lang = 'uz' | 'ru' | 'en';
export const LANGS: Lang[] = ['uz', 'ru', 'en'];

/** Texts only the website needs: [uz, ru, en]. Everything else comes from the Android app (app.json). */
const WEB: Record<string, [string, string, string]> = {
  catalog: ['Katalog', 'Каталог', 'Catalog'],
  all: ['Hammasi', 'Все', 'All'],
  allProducts: ['Barcha mahsulotlar', 'Все товары', 'All products'],
  searchPlaceholder: ['Mahsulot qidirish', 'Искать товары', 'Search products'],
  find: ['Qidirish', 'Найти', 'Search'],
  signIn: ['Kirish', 'Войти', 'Sign in'],
  favorites: ['Sevimlilar', 'Избранное', 'Favourites'],
  cart: ['Savatcha', 'Корзина', 'Cart'],
  orders: ['Buyurtmalar', 'Заказы', 'Orders'],
  profile: ['Profil', 'Профиль', 'Profile'],
  home: ['Bosh sahifa', 'Главная', 'Home'],
  deliveryCity: ['Shahrisabz', 'Шахрисабз', 'Shahrisabz'],
  deliveryNote: ['Shahrisabz bo‘ylab yetkazib berish', 'Доставка по Шахрисабзу', 'Delivery across Shahrisabz'],
  allCategories: ['Hammasini ko‘rish', 'Смотреть все', 'See all'],
  popular: ['Mahsulotlar', 'Товары', 'Products'],
  showMore: ['Yana ko‘rsatish', 'Показать ещё', 'Show more'],
  nothingFound: ['Hech narsa topilmadi', 'Ничего не найдено', 'Nothing found'],
  resultsFor: ['«{0}» bo‘yicha natijalar', 'Результаты по «{0}»', 'Results for “{0}”'],
  sort: ['Saralash', 'Сортировка', 'Sort'],
  sortDefault: ['Odatiy', 'По умолчанию', 'Default'],
  sortCheap: ['Avval arzonlari', 'Сначала дешёвые', 'Cheapest first'],
  sortExpensive: ['Avval qimmatlari', 'Сначала дорогие', 'Most expensive first'],
  sortNew: ['Yangilari', 'Новинки', 'Newest'],
  price: ['Narx', 'Цена', 'Price'],
  priceFrom: ['dan', 'от', 'from'],
  priceTo: ['gacha', 'до', 'to'],
  apply: ['Qo‘llash', 'Применить', 'Apply'],
  sum: ['so‘m', 'сум', 'UZS'],
  withTariff: ['Tarif bilan', 'С тарифом', 'With tariff'],
  withoutTariff: ['Tarifsiz', 'Без тарифа', 'Without tariff'],
  inStock: ['Omborda: {0} dona', 'В наличии: {0} шт', 'In stock: {0} pcs'],
  outOfStock: ['Tugagan', 'Нет в наличии', 'Out of stock'],
  colour: ['Rang', 'Цвет', 'Colour'],
  variant: ['Variant', 'Вариант', 'Variant'],
  addToCart: ['Savatchaga', 'В корзину', 'Add to cart'],
  inCart: ['Savatchada', 'В корзине', 'In cart'],
  buyNow: ['Hoziroq sotib olish', 'Купить сейчас', 'Buy now'],
  added: ['Savatchaga qo‘shildi', 'Добавлено в корзину', 'Added to cart'],
  goToCart: ['Savatchaga o‘tish', 'Перейти в корзину', 'Go to cart'],
  details: ['Mahsulot haqida', 'О товаре', 'About the product'],
  description: ['Tavsif', 'Описание', 'Description'],
  brand: ['Brend', 'Бренд', 'Brand'],
  weight: ['Og‘irligi', 'Вес', 'Weight'],
  ingredients: ['Tarkibi', 'Состав', 'Ingredients'],
  storage: ['Saqlash harorati', 'Температура хранения', 'Storage temperature'],
  shelfLife: ['Yaroqlilik muddati', 'Срок годности', 'Shelf life'],
  days: ['{0} kun', '{0} дн.', '{0} days'],
  ageRange: ['Yosh oralig‘i', 'Возраст', 'Age range'],
  reviews: ['Sharhlar', 'Отзывы', 'Reviews'],
  reviewsCount: ['{0} ta sharh', '{0} отзывов', '{0} reviews'],
  noReviews: ['Hozircha sharh yo‘q', 'Пока нет отзывов', 'No reviews yet'],
  questions: ['Savollar', 'Вопросы', 'Questions'],
  noQuestions: ['Hozircha savol yo‘q', 'Пока нет вопросов', 'No questions yet'],
  askQuestion: ['Savol berish', 'Задать вопрос', 'Ask a question'],
  answer: ['Javob', 'Ответ', 'Answer'],
  complaint: ['Shikoyat', 'Жалоба', 'Complaint'],
  send: ['Yuborish', 'Отправить', 'Send'],
  sent: ['Yuborildi', 'Отправлено', 'Sent'],
  similar: ['O‘xshash mahsulotlar', 'Похожие товары', 'Similar products'],
  reviewInApp: ['Sharhni Ninimum ilovasida qoldirishingiz mumkin.', 'Оставить отзыв можно в приложении Ninimum.', 'You can leave a review in the Ninimum app.'],
  cartEmpty: ['Savatchangiz bo‘sh', 'Ваша корзина пуста', 'Your cart is empty'],
  cartEmptyHint: ['Bosh sahifadagi mahsulotlarni ko‘ring yoki kerakli narsani qidiring.', 'Посмотрите товары на главной или найдите нужное через поиск.', 'Browse the home page or search for what you need.'],
  selectAll: ['Hammasini tanlash', 'Выбрать все', 'Select all'],
  deleteSelected: ['Tanlanganlarni o‘chirish', 'Удалить выбранные', 'Delete selected'],
  yourOrder: ['Buyurtmangiz', 'Ваш заказ', 'Your order'],
  itemsCount: ['Mahsulotlar ({0} dona)', 'Товары ({0} шт)', 'Products ({0} pcs)'],
  delivery: ['Yetkazib berish', 'Доставка', 'Delivery'],
  free: ['Bepul', 'Бесплатно', 'Free'],
  total: ['Jami', 'Итого', 'Total'],
  saving: ['Tejash', 'Экономия', 'You save'],
  checkout: ['Rasmiylashtirish', 'Оформить', 'Checkout'],
  selectProducts: ['Xarid qilish uchun mahsulotlarni belgilang', 'Отметьте товары для покупки', 'Tick the products you want to buy'],
  signInToBuy: ['Xarid qilish uchun tizimga kiring', 'Войдите, чтобы оформить заказ', 'Sign in to place an order'],
  signInToSee: ['Bu sahifani ko‘rish uchun tizimga kiring', 'Войдите, чтобы увидеть эту страницу', 'Sign in to see this page'],
  checkoutTitle: ['Buyurtmani rasmiylashtirish', 'Оформление заказа', 'Checkout'],
  deliveryAddress: ['Yetkazib berish manzili', 'Адрес доставки', 'Delivery address'],
  change: ['O‘zgartirish', 'Изменить', 'Change'],
  chooseOnMap: ['Xaritadan tanlash', 'Выбрать на карте', 'Choose on map'],
  courierFree: ['Kuryer orqali — bepul', 'Курьером — бесплатно', 'By courier — free'],
  paymentMethod: ['To‘lov usuli', 'Способ оплаты', 'Payment method'],
  paymePay: ['Payme orqali to‘lash', 'Оплатить через Payme', 'Pay with Payme'],
  paymeHint: ['Uzcard, Humo va boshqa kartalar. Karta ma’lumotlari Ninimum’da saqlanmaydi.', 'Uzcard, Humo и другие карты. Данные карты не хранятся в Ninimum.', 'Uzcard, Humo and other cards. Card details are not stored by Ninimum.'],
  placeOrder: ['To‘lovga o‘tish', 'Перейти к оплате', 'Go to payment'],
  placing: ['Tayyorlanmoqda…', 'Подготовка…', 'Preparing…'],
  checkoutEmpty: ['Rasmiylashtirish uchun mahsulot yo‘q', 'Нет товаров для оформления', 'Nothing to check out'],
  backToCart: ['Savatchaga qaytish', 'Вернуться в корзину', 'Back to cart'],
  stockCheckFailed: ['Mahsulot qoldig‘ini tekshirib bo‘lmadi. Qayta urinib ko‘ring.', 'Не удалось проверить наличие. Попробуйте ещё раз.', 'Could not check stock. Please try again.'],
  addressOutside: ['Hozircha faqat Shahrisabz shahri bo‘ylab yetkazamiz. Xaritada Shahrisabz ichidagi nuqtani tanlang.', 'Пока доставляем только по Шахрисабзу. Выберите точку внутри города.', 'We deliver only within Shahrisabz for now. Pick a point inside the city.'],
  mapTitle: ['Manzilni tanlang', 'Выберите адрес', 'Choose the address'],
  mapHint: ['Xaritani suring yoki bosing — pin yetkazish joyini ko‘rsatadi.', 'Двигайте карту или нажмите на неё — метка покажет место доставки.', 'Drag or tap the map — the pin marks the delivery point.'],
  mapSearch: ['Ko‘cha yoki mo‘ljal', 'Улица или ориентир', 'Street or landmark'],
  myLocation: ['Mening joylashuvim', 'Моё местоположение', 'My location'],
  useThisAddress: ['Shu manzilni tanlash', 'Выбрать этот адрес', 'Use this address'],
  addressLoading: ['Manzil aniqlanmoqda…', 'Определяем адрес…', 'Finding the address…'],
  addressExtra: ['Uy, xonadon, mo‘ljal (ixtiyoriy)', 'Дом, квартира, ориентир (необязательно)', 'House, flat, landmark (optional)'],
  cancel: ['Bekor qilish', 'Отмена', 'Cancel'],
  close: ['Yopish', 'Закрыть', 'Close'],
  back: ['Ortga', 'Назад', 'Back'],
  confirm: ['Tasdiqlash', 'Подтвердить', 'Confirm'],
  retry: ['Qayta urinish', 'Повторить', 'Try again'],
  loading: ['Yuklanmoqda…', 'Загрузка…', 'Loading…'],
  errorGeneric: ['Xatolik yuz berdi. Qayta urinib ko‘ring.', 'Произошла ошибка. Попробуйте ещё раз.', 'Something went wrong. Please try again.'],
  errorNetwork: ['Serverga ulanib bo‘lmadi. Internetni tekshiring.', 'Нет связи с сервером. Проверьте интернет.', 'Cannot reach the server. Check your internet.'],
  // Payment page
  paymentChecking: ['To‘lov tekshirilmoqda…', 'Проверяем оплату…', 'Checking the payment…'],
  paymentPaid: ['To‘lov qabul qilindi!', 'Оплата получена!', 'Payment received!'],
  paymentPaidText: ['Buyurtma {0} omborga yuborildi. Holatini «Buyurtmalar» bo‘limida kuzatishingiz mumkin.', 'Заказ {0} передан на склад. Статус можно смотреть в разделе «Заказы».', 'Order {0} has been sent to the warehouse. You can follow it in “Orders”.'],
  paymentWaiting: ['To‘lov hali tasdiqlanmadi', 'Оплата ещё не подтверждена', 'Payment not confirmed yet'],
  paymentWaitingText: ['Agar Payme’da to‘lagan bo‘lsangiz, bir necha soniyada tasdiqlanadi. To‘lamagan bo‘lsangiz, qayta to‘lashingiz mumkin.', 'Если вы оплатили в Payme, подтверждение придёт через несколько секунд. Если нет — можно оплатить снова.', 'If you paid in Payme, it will be confirmed in a few seconds. If not, you can pay again.'],
  paymentFailed: ['To‘lov amalga oshmadi', 'Оплата не прошла', 'Payment failed'],
  payAgain: ['Qayta to‘lash', 'Оплатить снова', 'Pay again'],
  cancelOrder: ['Buyurtmani bekor qilish', 'Отменить заказ', 'Cancel order'],
  toOrders: ['Buyurtmalarga o‘tish', 'К заказам', 'Go to orders'],
  toShopping: ['Xaridni davom ettirish', 'Продолжить покупки', 'Continue shopping'],
  reason1: ['To‘lov qabul qiluvchi tomonidan rad etildi.', 'Платёж отклонён получателем.', 'The payment was declined by the receiver.'],
  reason2: ['Karta yoki bank to‘lovni o‘tkazmadi. HUMO yoki UZCARD kartangizda yetarli mablag‘ borligini tekshiring.', 'Карта или банк не провели платёж. Проверьте баланс карты HUMO или UZCARD.', 'The card or bank did not pass the payment. Check your HUMO or UZCARD balance.'],
  reason3: ['To‘lovni amalga oshirishda xatolik yuz berdi.', 'Ошибка при проведении платежа.', 'An error occurred while processing the payment.'],
  reason4: ['To‘lov vaqti tugadi.', 'Время оплаты истекло.', 'The payment time ran out.'],
  reason5: ['To‘lov qaytarildi.', 'Платёж возвращён.', 'The payment was refunded.'],
  // Orders
  active: ['Faol', 'Активные', 'Active'],
  completed: ['Tugallangan', 'Завершённые', 'Completed'],
  noOrders: ['Buyurtmalar yo‘q', 'Заказов нет', 'No orders'],
  orderNo: ['Buyurtma {0}', 'Заказ {0}', 'Order {0}'],
  orderedAt: ['Sana', 'Дата', 'Date'],
  showProducts: ['Mahsulotlarni ko‘rish', 'Показать товары', 'Show products'],
  hideProducts: ['Yopish', 'Скрыть', 'Hide'],
  cancelReasonTitle: ['Buyurtmani bekor qilish', 'Отмена заказа', 'Cancel the order'],
  cancelReason: ['Bekor qilish sababi *', 'Причина отмены *', 'Reason *'],
  min10: ['Kamida 10 ta harf', 'Не менее 10 букв', 'At least 10 letters'],
  received: ['Mahsulotni oldim', 'Mahsulotni oldim', 'Mahsulotni oldim'],
  problem: ['Muammo bor', 'Muammo bor', 'Muammo bor'],
  problemTitle: ['Muammo haqida yozing', 'Опишите проблему', 'Describe the problem'],
  receivedAsk: ['Buyurtmani oldingizmi?', 'Вы получили заказ?', 'Did you receive the order?'],
  thanks: ['Rahmat!', 'Спасибо!', 'Thank you!'],
  removeFromHistory: ['Buyurtmalar tarixidan o‘chirish', 'Удалить из истории', 'Remove from history'],
  removeAsk: ['Bu buyurtma tarixdan o‘chirilsinmi?', 'Удалить этот заказ из истории?', 'Remove this order from history?'],
  taxiInfo: ['Taksi', 'Такси', 'Taxi'],
  partialRefund: ['Qaytariladigan summa: {0}', 'Сумма к возврату: {0}', 'Refund: {0}'],
  // Auth
  phone: ['Telefon raqami', 'Номер телефона', 'Phone number'],
  password: ['Parol', 'Пароль', 'Password'],
  passwordRepeat: ['Parolni takrorlang', 'Повторите пароль', 'Repeat the password'],
  passwordMin: ['Parol kamida 6 ta belgidan iborat bo‘lsin', 'Пароль — не менее 6 символов', 'Password must be at least 6 characters'],
  passwordsDiffer: ['Parollar mos emas', 'Пароли не совпадают', 'Passwords do not match'],
  forgot: ['Parolni unutdingizmi?', 'Забыли пароль?', 'Forgot password?'],
  noAccount: ['Hisobingiz yo‘qmi?', 'Нет аккаунта?', 'No account?'],
  register: ['Ro‘yxatdan o‘tish', 'Регистрация', 'Sign up'],
  haveAccount: ['Hisobingiz bormi?', 'Уже есть аккаунт?', 'Have an account?'],
  smsTitle: ['SMS kodni kiriting', 'Введите код из SMS', 'Enter the SMS code'],
  smsSentTo: ['Kod {0} raqamiga yuborildi', 'Код отправлен на {0}', 'The code was sent to {0}'],
  smsResend: ['Kodni qayta yuborish', 'Отправить код ещё раз', 'Send the code again'],
  smsOnce: ['Bu brauzerda keyingi safar SMS so‘ralmaydi.', 'В этом браузере SMS больше не понадобится.', 'This browser will not need an SMS next time.'],
  invalidPhone: ['Telefon raqamini to‘g‘ri kiriting', 'Введите правильный номер', 'Enter a valid phone number'],
  firstName: ['Ism *', 'Имя *', 'First name *'],
  lastName: ['Familiya', 'Фамилия', 'Last name'],
  address: ['Manzil *', 'Адрес *', 'Address *'],
  promoCode: ['Promo kod (ixtiyoriy)', 'Промокод (необязательно)', 'Promo code (optional)'],
  next: ['Davom etish', 'Далее', 'Continue'],
  welcomeMonth: ['Tabriklaymiz! Sizga {0} tarifi {1} gacha sovg‘a qilindi.', 'Поздравляем! Тариф {0} подарен вам до {1}.', 'Congratulations! You got the {0} tariff until {1}.'],
  tempPasswordSent: ['Vaqtinchalik parol SMS orqali yuborildi. U bilan kiring va keyin parolni o‘zgartiring.', 'Временный пароль отправлен по SMS. Войдите с ним и смените пароль.', 'A temporary password was sent by SMS. Sign in with it, then change the password.'],
  sendTempPassword: ['Vaqtinchalik parol olish', 'Получить временный пароль', 'Get a temporary password'],
  signOut: ['Chiqish', 'Выйти', 'Sign out'],
  signOutAsk: ['Hisobdan chiqmoqchimisiz?', 'Выйти из аккаунта?', 'Sign out?'],
  signedOutMsg: ['Seans tugadi. Qaytadan kiring.', 'Сеанс завершён. Войдите снова.', 'Session ended. Please sign in again.'],
  myOrders: ['Buyurtmalarim', 'Мои заказы', 'My orders'],
  changePassword: ['Parolni o‘zgartirish', 'Сменить пароль', 'Change password'],
  currentPassword: ['Joriy parol', 'Текущий пароль', 'Current password'],
  newPassword: ['Yangi parol', 'Новый пароль', 'New password'],
  saved: ['Saqlandi', 'Сохранено', 'Saved'],
  save: ['Saqlash', 'Сохранить', 'Save'],
  language: ['Til', 'Язык', 'Language'],
  myTariff: ['Tarifim', 'Мой тариф', 'My tariff'],
  tariffActiveUntil: ['{0} tarifi {1} gacha faol', 'Тариф {0} активен до {1}', '{0} tariff active until {1}'],
  noTariff: ['Faol tarif yo‘q', 'Нет активного тарифа', 'No active tariff'],
  inviteFriends: ['Do‘stlarni taklif qilish', 'Пригласить друзей', 'Invite friends'],
  inviteText: ['Promo kodingiz: {0}. {1} ta do‘st ro‘yxatdan o‘tsa — 1 oy bepul tarif.', 'Ваш промокод: {0}. Пригласите {1} друзей — месяц тарифа бесплатно.', 'Your promo code: {0}. Invite {1} friends — one month free.'],
  invited: ['Taklif qilinganlar: {0}', 'Приглашено: {0}', 'Invited: {0}'],
  copy: ['Nusxa olish', 'Копировать', 'Copy'],
  copied: ['Nusxa olindi', 'Скопировано', 'Copied'],
  deleteAccount: ['Akkauntni o‘chirish', 'Удалить аккаунт', 'Delete account'],
  appPromo: ['Ninimum ilovasi', 'Приложение Ninimum', 'Ninimum app'],
  appPromoText: ['Buyurtma holati haqida bildirishnomalar va sharhlar — ilovada.', 'Уведомления о заказах и отзывы — в приложении.', 'Order notifications and reviews are in the app.'],
  footerAbout: ['Shahrisabz shahridagi onlayn supermarket: oziq-ovqat va kundalik mahsulotlarni uyingizgacha yetkazamiz.', 'Онлайн-супермаркет в Шахрисабзе: продукты и товары на каждый день с доставкой до двери.', 'Online supermarket in Shahrisabz: groceries and everyday goods delivered to your door.'],
  privacy: ['Maxfiylik siyosati', 'Политика конфиденциальности', 'Privacy policy'],
  legalName: ['"SHOHRUH NARZULLAYEV" MChJ', 'ООО "SHOHRUH NARZULLAYEV"', '"SHOHRUH NARZULLAYEV" LLC'],
  legalAddress: ['Qashqadaryo vil., Shahrisabz sh., Beruniy ko‘chasi, 200-uy', 'Кашкадарьинская обл., г. Шахрисабз, ул. Беруни, 200', '200 Beruniy St, Shahrisabz, Kashkadarya region'],
  contacts: ['Aloqa', 'Контакты', 'Contacts'],
  forCustomers: ['Xaridorlarga', 'Покупателям', 'For customers'],
  notFound: ['Sahifa topilmadi', 'Страница не найдена', 'Page not found'],
  maintenance: ['Texnik ishlar olib borilmoqda', 'Идут технические работы', 'Maintenance in progress'],
  pieces: ['dona', 'шт', 'pcs'],
  rating: ['Reyting', 'Рейтинг', 'Rating'],
  freeDeliveryBadge: ['Bepul yetkazish', 'Бесплатная доставка', 'Free delivery'],
};

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (key: string, ...args: (string | number)[]) => string };
const LangContext = createContext<Ctx>(null as unknown as Ctx);

function initial(): Lang {
  try {
    const s = localStorage.getItem('nm_lang');
    if (s === 'uz' || s === 'ru' || s === 'en') return s;
  } catch { /* ignore */ }
  const n = (navigator.language || '').slice(0, 2);
  return n === 'ru' ? 'ru' : 'uz';
}

const APP = app as Record<Lang, Record<string, string>>;

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('nm_lang', l); } catch { /* ignore */ }
    document.documentElement.lang = l;
  }, []);
  const t = useCallback((key: string, ...args: (string | number)[]) => {
    const w = WEB[key];
    let text = w ? w[LANGS.indexOf(lang)] : APP[lang][key] ?? APP.uz[key] ?? key;
    args.forEach((a, i) => { text = text.split(`{${i}}`).join(String(a)); });
    return text;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);

/** "12 000 so‘m". */
export function money(value: number | undefined, t: Ctx['t']) {
  return `${Math.round(value ?? 0).toLocaleString('ru-RU').replace(/ /g, ' ')} ${t('sum')}`;
}

/** Tashkent format dd.mm.yyyy hh:mm for server dates ("2026-11-30 14:05:00", ISO or already formatted). */
export function dateTime(value?: string) {
  if (!value) return '';
  if (/^\d{2}\.\d{2}\.\d{4}/.test(value)) return value.slice(0, 16);
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (m) return `${m[3]}.${m[2]}.${m[1]} ${m[4]}:${m[5]}`;
  const d = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return d ? `${d[3]}.${d[2]}.${d[1]}` : value;
}
