// AppContext.tsx
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import type {Cinema} from "../models/cinema.ts";
import {collection, getDocs} from "firebase/firestore";
import {db} from "../firebase.ts";

export type Lang = 'uk' | 'en' | 'ru'
export type Theme = 'light' | 'dark'

export interface GradientConfig {
    from: string
    to: string
}


export interface ThemeColors {
    accent: string
    surface: string
    surface2: string
    surface3: string
    border: string
    borderStrong: string
    fg: string
    fgMuted: string
    fgSubtle: string
    placeholder: string
    detailLabel?: string
    detailValue?: string
}

const DEFAULT_COLORS: Record<Theme, ThemeColors> = {
    light: {
        accent:      '#facc15',
        surface:     '#ffffff',
        surface2:    '#f1f3f8',
        surface3:    '#e8ecf4',
        border:      '#e5e7eb',
        borderStrong:'#d1d5db',
        fg:          '#0f1117',
        fgMuted:     '#6b7280',
        fgSubtle:    '#9ca3af',
        placeholder: '#9ca3af',
    },
    dark: {
        accent:      '#facc15',
        surface:     '#16181f',
        surface2:    '#1e2029',
        surface3:    '#252836',
        border:      '#262932',
        borderStrong:'#343745',
        fg:          '#f0f2f8',
        fgMuted:     '#8b93a8',
        fgSubtle:    '#4b5263',
        placeholder: '#4b5263',
    },
}

const DEFAULT_GRADIENTS: Record<Theme, GradientConfig> = {
    light: { from: '#f0f4ff', to: '#fdf0ff' },
    dark:  { from: '#0d0f14', to: '#12101a' },
}

interface AppCity { id: string; key: string; names: Record<string, string> }


// 1. Добавь в TRANSLATIONS недостающие ключи
const TRANSLATIONS: Record<Lang, Record<string, string>> = {
    uk: {
        search: 'Пошук фільмів...', searchNotFound: 'Нічого не знайдено',
        login: 'Увійти', admin: 'Адмін', chooseCinema: 'Обрати кінотеатр', menu: 'Меню',
        home: 'Головна',
        // WelcomePicker / CinemaPickerPanel
        cinemaPickerTitle: 'Кінотеатр',
        cinemaPickerSub:   'Оберіть місто та кінотеатр',
        cinemaPickerGo:    'Перейти до кінотеатру',
        cinemaNotFound:    'Кінотеатрів не знайдено',
        welcomeTitle:      'Оберіть кінотеатр',
        welcomeSub:        'Щоб бачити актуальні сеанси поруч',
        skip:              'Пропустити',
        confirm:           'Готово',
        // Home
        noCinemas:         'Кінотеатрів поки немає',
        cityAll:           'Всі міста',
        seedChooseCountry:  'Оберіть країну',
        seedSearchCountry:  'Пошук країни…',
        seedCitiesOf:       'Міста',
        seedChooseCities:   'Оберіть міста для сиду',
        seedMinCities:      'Оберіть хоча б одне місто',
        seedStartSeed:      'Запустити сид',
        seedCancel:         'Скасувати',
        seedSelectAll:      'Вибрати всі',
        seedDeselectAll:    'Зняти всі',
        seedLoading:        'Завантаження міст…',
        seedDone:           'Готово',
        seedClose:          'Закрити',
        // BurgerMenu
        navHome:            'Головна',
        navMovies:          'Фільми',
        navCinemas:         'Кінотеатри',
        navPromotions:      'Акції',
        navAbout:           'Про нас',
        navAdmin:           'Адмін',
        menuOpen:           'Відкрити меню',
        menuClose:          'Закрити меню',
        menuNav:            'Навігаційне меню',
        themeDark:        'Темна',
        themeLight:       'Світла',
        themeTabPresets:  'Теми',
        themeTabBg:       'Фон',
        themeTabAccent:   'Кольори',
        themeTabGradient: 'Градієнт',
        themeReset:       'Скинути',
        themeBgPresets:   'Пресети фону',
        themeBgFrom:      'Початок',
        themeBgTo:        'Кінець',
        themeAccentTitle: 'Акцент (кнопки, посилання)',
        themePanels:      'Панелі (картки фільмів)',
        themePanel:       'Панель',
        themeSurface:     'Підложка',
        themeText:        'Текст',
        themeTextMain:    'Основний',
        themeTextMuted:   'Приглушений',
        themeGradTarget:  'Застосувати до',
        themeGradBg:      'Фон',
        themeGradSurface: 'Панелі',
        themeGradCards:   'Картки',
        themeGradButtons: 'Кнопки',
        themeGradNavbar:  'Navbar',
        themeGradText:    'Текст',
        themeGradCustom:  'Елемент →',
        themeGradPresets: 'Пресети',
        themeGradBuilder: 'Конструктор (2 кольори)',
        themeGradDir:     'Напрямок',
        themeGradFrom:    'Від',
        themeGradTo:      'До',
        themeGradCustomCss: 'Свій CSS',
        themeGradPreview: 'Прев\'ю',
        themeGradApply:   'Застосувати',
        themeGradSelector:'CSS-селектор',
        themeGradNotFound:'Елементи не знайдено',
        themeGradInvalid: 'Невалідний селектор',
        themeGradFound:   'Знайдено',
        themeBorders:     'Бордери',
        themeBorder:      'Бордер',
        themeBorderStrong:'Бордер (акцент)',
        catStandard: 'Стандарт', catLux: 'Люкс', catSuperLux: 'Супер Люкс',
        catChillOut: 'Chill Out', catVip: 'VIP',
        seatLoading:      'Завантаження залу…',
        seatNotFound:     'Сеанс або зал не знайдено',
        seatBackToCinemas:'← До кінотеатрів',
        seatScreen:       'Екран',
        seatChoose:       'Натисніть на місце щоб обрати',
        seatSelected:     'Вибрано',
        seatBooked:       'Зайнято',
        seatContinue:     'Далі →',
        seatChooseFirst:  'Оберіть місця',
        seatHold:         'Місця утримуються 10 хвилин',
        seatCount:        'місць',
        // CartPageLayout / breadcrumbs
        cartStepSeats:    'Місця',
        cartStepSnacks:   'Перекуски',
        cartStepPayment:  'Оплата',
        cartBack:         '←',
        // CartLayout
        cartTitle:        'Кошик',
        cartOrderTitle: 'Ваше замовлення',
        cartTotal:      'Разом',
        cartHall:       'Зал',
        cartFormat:     'Формат',
        cartStart:      'Початок',
        cartEnd:        'Кінець',
        cartItems:      'позицій',
        cartNext:       'Далі',
        cartSkip:       'Пропустити →',
        breadMovies: 'Фільми', breadCinemas: 'Кінотеатри', breadCart: 'Кошик',
        breadPromotions: 'Акції', breadAbout: 'Про нас', breadAdmin: 'Адмін',
        cartSnacksTitle: 'Снеки та напої',
        checkoutCustomer:    'Дані покупця',
        checkoutName:        'Ім\'я',
        checkoutPhone:       'Телефон',
        checkoutPaymentMethod: 'Спосіб оплати',
        checkoutCard:        'Банківська карта',
        checkoutApplePaySub: 'Швидка оплата',
        checkoutPay:         'Перейти до оплати',
        checkoutSaving:      'Збереження...',
        checkoutFillAll:     'Заповніть усі поля',
        checkoutError:       'Помилка збереження замовлення',
        checkoutNotFound:    'Замовлення не знайдено',



    },
    en: {
        search: 'Search movies...', searchNotFound: 'Nothing found',
        login: 'Sign in', admin: 'admin', chooseCinema: 'Choose cinema', menu: 'Menu',
        home: 'Home',
        cinemaPickerTitle: 'Cinema',
        cinemaPickerSub:   'Choose city and cinema',
        cinemaPickerGo:    'Go to cinema',
        cinemaNotFound:    'No cinemas found',
        welcomeTitle:      'Choose a cinema',
        welcomeSub:        'To see sessions near you',
        skip:              'Skip',
        confirm:           'Done',
        noCinemas:         'No cinemas yet',
        cityAll:           'All cities',
        seedChooseCountry:  'Choose a country',
        seedSearchCountry:  'Search country…',
        seedCitiesOf:       'Cities',
        seedChooseCities:   'Choose cities to seed',
        seedMinCities:      'Choose at least one city',
        seedStartSeed:      'Start seed',
        seedCancel:         'Cancel',
        seedSelectAll:      'Select all',
        seedDeselectAll:    'Deselect all',
        seedLoading:        'Loading cities…',
        seedDone:           'Done',
        seedClose:          'Close',
        // BurgerMenu
        navHome:            'Home',
        navMovies:          'Movies',
        navCinemas:         'Cinemas',
        navPromotions:      'Promotions',
        navAbout:           'About',
        navAdmin:           'Admin',
        menuOpen:           'Open menu',
        menuClose:          'Close menu',
        menuNav:            'Navigation menu',
        themeDark:        'Dark',
        themeLight:       'Light',
        themeTabPresets:  'Themes',
        themeTabBg:       'Background',
        themeTabAccent:   'Colors',
        themeTabGradient: 'Gradient',
        themeReset:       'Reset',
        themeBgPresets:   'Background presets',
        themeBgFrom:      'Start',
        themeBgTo:        'End',
        themeAccentTitle: 'Accent (buttons, links)',
        themePanels:      'Panels (movie cards)',
        themePanel:       'Panel',
        themeSurface:     'Surface',
        themeText:        'Text',
        themeTextMain:    'TEXT',
        themeTextMuted:   'Muted',
        themeGradTarget:  'Apply to',
        themeGradBg:      'Background',
        themeGradSurface: 'Panels',
        themeGradCards:   'Cards',
        themeGradButtons: 'Buttons',
        themeGradNavbar:  'Navbar',
        themeGradText:    'Text',
        themeGradCustom:  'Element →',
        themeGradPresets: 'Presets',
        themeGradBuilder: 'Builder (2 colors)',
        themeGradDir:     'Direction',
        themeGradFrom:    'From',
        themeGradTo:      'To',
        themeGradCustomCss: 'Custom CSS',
        themeGradPreview: 'Preview',
        themeGradApply:   'Apply',
        themeGradSelector:'CSS selector',
        themeGradNotFound:'No elements found',
        themeGradInvalid: 'Invalid selector',
        themeGradFound:   'Found',
        themeBorders:     'Borders',
        themeBorder:      'Border',
        themeBorderStrong:'Border (strong)',
        catStandard: 'Standard', catLux: 'Lux', catSuperLux: 'Super Lux',
        catChillOut: 'Chill Out', catVip: 'VIP',
        seatLoading:      'Loading hall…',
        seatNotFound:     'Session or hall not found',
        seatBackToCinemas:'← Back to cinemas',
        seatScreen:       'Screen',
        seatChoose:       'Click a seat to select',
        seatSelected:     'Selected',
        seatBooked:       'Taken',
        seatContinue:     'Next →',
        seatChooseFirst:  'Choose seats',
        seatHold:         'Seats held for 10 minutes',
        seatCount:        'seats',
        cartStepSeats:    'Seats',
        cartStepSnacks:   'Snacks',
        cartStepPayment:  'Payment',
        cartBack:         '←',
        cartTitle:        'Cart',
        cartOrderTitle: 'Your order',
        cartTotal:      'Total',
        cartHall:       'Hall',
        cartFormat:     'Format',
        cartStart:      'Start',
        cartEnd:        'End',
        cartItems:      'items',
        cartNext:       'Next',
        cartSkip:       'Skip →',
        breadMovies: 'Movies', breadCinemas: 'Cinemas', breadCart: 'Cart',
        breadPromotions: 'Promotions', breadAbout: 'About', breadAdmin: 'Admin',
        cartSnacksTitle: 'Snacks & Drinks',
        checkoutCustomer:    'Customer details',
        checkoutName:        'Name',
        checkoutPhone:       'Phone',
        checkoutPaymentMethod: 'Payment method',
        checkoutCard:        'Bank card',
        checkoutApplePaySub: 'Quick payment',
        checkoutPay:         'Proceed to payment',
        checkoutSaving:      'Saving...',
        checkoutFillAll:     'Please fill all fields',
        checkoutError:       'Error saving order',
        checkoutNotFound:    'Order not found',
    },
    ru: {
        search: 'Поиск фильмов...', searchNotFound: 'Ничего не найдено',
        login: 'Войти', admin: 'Админ', chooseCinema: 'Выбрать кинотеатр', menu: 'Меню',
        home: 'Главная',
        cinemaPickerTitle: 'Кинотеатр',
        cinemaPickerSub:   'Выберите город и кинотеатр',
        cinemaPickerGo:    'Перейти к кинотеатру',
        cinemaNotFound:    'Кинотеатров не найдено',
        welcomeTitle:      'Выберите кинотеатр',
        welcomeSub:        'Чтобы видеть актуальные сеансы рядом',
        skip:              'Пропустить',
        confirm:           'Готово',
        noCinemas:         'Кинотеатров пока нет',
        cityAll:           'Все города',
        seedChooseCountry:  'Выберите страну',
        seedSearchCountry:  'Поиск страны…',
        seedCitiesOf:       'Города',
        seedChooseCities:   'Выберите города для сида',
        seedMinCities:      'Выберите хотя бы один город',
        seedStartSeed:      'Запустить сид',
        seedCancel:         'Отмена',
        seedSelectAll:      'Выбрать все',
        seedDeselectAll:    'Снять все',
        seedLoading:        'Загрузка городов…',
        seedDone:           'Готово',
        seedClose:          'Закрыть',
        // BurgerMenu
        navHome:            'Главная',
        navMovies:          'Фильмы',
        navCinemas:         'Кинотеатры',
        navPromotions:      'Акции',
        navAbout:           'О нас',
        navAdmin:           'Админ',
        menuOpen:           'Открыть меню',
        menuClose:          'Закрыть меню',
        menuNav:            'Навигационное меню',
        themeDark:        'Тёмная',
        themeLight:       'Светлая',
        themeTabPresets:  'Темы',
        themeTabBg:       'Фон',
        themeTabAccent:   'Цвета',
        themeTabGradient: 'Градиент',
        themeReset:       'Сброс',
        themeBgPresets:   'Пресеты фона',
        themeBgFrom:      'Начало',
        themeBgTo:        'Конец',
        themeAccentTitle: 'Акцент (кнопки, ссылки)',
        themePanels:      'Панели (карточки фильмов)',
        themePanel:       'Панель',
        themeSurface:     'Подложка',
        themeText:        'Текст',
        themeTextMain:    'Основной',
        themeTextMuted:   'Приглушённый',
        themeGradTarget:  'Применить к',
        themeGradBg:      'Фон',
        themeGradSurface: 'Панели',
        themeGradCards:   'Карточки',
        themeGradButtons: 'Кнопки',
        themeGradNavbar:  'Navbar',
        themeGradText:    'Текст',
        themeGradCustom:  'Элемент →',
        themeGradPresets: 'Пресеты',
        themeGradBuilder: 'Конструктор (2 цвета)',
        themeGradDir:     'Направление',
        themeGradFrom:    'От',
        themeGradTo:      'До',
        themeGradCustomCss: 'Свой CSS',
        themeGradPreview: 'Превью',
        themeGradApply:   'Применить',
        themeGradSelector:'CSS-селектор',
        themeGradNotFound:'Элементы не найдены',
        themeGradInvalid: 'Невалидный селектор',
        themeGradFound:   'Найдено',
        themeBorders:     'Границы',
        themeBorder:      'Граница',
        themeBorderStrong:'Граница (акцент)',
        catStandard: 'Стандарт', catLux: 'Люкс', catSuperLux: 'Супер Люкс',
        catChillOut: 'Chill Out', catVip: 'VIP',
        seatLoading:      'Загрузка зала…',
        seatNotFound:     'Сеанс или зал не найден',
        seatBackToCinemas:'← К кинотеатрам',
        seatScreen:       'Экран',
        seatChoose:       'Нажмите на место чтобы выбрать',
        seatSelected:     'Выбрано',
        seatBooked:       'Занято',
        seatContinue:     'Далее →',
        seatChooseFirst:  'Выберите места',
        seatHold:         'Места удерживаются 10 минут',
        seatCount:        'мест',
        cartStepSeats:    'Места',
        cartStepSnacks:   'Перекусы',
        cartStepPayment:  'Оплата',
        cartBack:         '←',
        cartTitle:        'Корзина',
        cartOrderTitle: 'Ваш заказ',
        cartTotal:      'Итого',
        cartHall:       'Зал',
        cartFormat:     'Формат',
        cartStart:      'Начало',
        cartEnd:        'Конец',
        cartItems:      'позиций',
        cartNext:       'Далее',
        cartSkip:       'Пропустить →',
        breadMovies: 'Фильмы', breadCinemas: 'Кинотеатры', breadCart: 'Корзина',
        breadPromotions: 'Акции', breadAbout: 'О нас', breadAdmin: 'Админ',
        cartSnacksTitle: 'Снеки и напитки',
        checkoutCustomer:    'Данные покупателя',
        checkoutName:        'Имя',
        checkoutPhone:       'Телефон',
        checkoutPaymentMethod: 'Способ оплаты',
        checkoutCard:        'Банковская карта',
        checkoutApplePaySub: 'Быстрая оплата',
        checkoutPay:         'Перейти к оплате',
        checkoutSaving:      'Сохранение...',
        checkoutFillAll:     'Заполните все поля',
        checkoutError:       'Ошибка сохранения заказа',
        checkoutNotFound:    'Заказ не найден',

    },
}

interface AppContextValue {
    lang: Lang; setLang: (l: Lang) => void
    theme: Theme; toggleTheme: () => void
    gradients: Record<Theme, GradientConfig>
    setGradient: (theme: Theme, config: GradientConfig) => void
    colors: Record<Theme, ThemeColors>
    setColor: (theme: Theme, colors: Partial<ThemeColors>) => void
    resetColors: (theme: Theme) => void
    t: (key: string) => string
    selectedCinemaId: string | null
    setSelectedCinemaId: (id: string | null) => void
    orderId: string | null
    setOrderId: (id: string | null) => void
    showWelcome: boolean
    setShowWelcome: (v: boolean) => void,
    cinemas: Cinema[]
    cinemasLoading: boolean
    tCity: (cityKey: string) => string
    applyPreset: (preset: ThemePreset) => void
    dataVersion: number
    refreshData: () => void
}


export interface ThemePreset {
    id: string
    label: string
    theme: Theme
    gradient: GradientConfig
    colors: ThemeColors
}

export const THEME_PRESETS: ThemePreset[] = [
    // ─── Новые светлые ────────────────────────────────────────────
    {
        id: 'light-paper',
        label: 'Бумага',
        theme: 'light',
        gradient: { from: '#f5f0e8', to: '#ede8df' },
        colors: {
            accent: '#b45309', surface: '#f5f0e8', surface2: '#ede8df',
            surface3: '#e0d9ce', border: '#d6cfc4', borderStrong: '#c4bbb0',
            fg: '#1c1814', fgMuted: '#78716c', fgSubtle: '#a8a29e',
            placeholder: '#a8a29e',
        },
    },
    {
        id: 'light-sage',
        label: 'Шалфей',
        theme: 'light',
        gradient: { from: '#eef2ee', to: '#e8ede8' },
        colors: {
            accent: '#16a34a', surface: '#eef2ee', surface2: '#e4ebe4',
            surface3: '#d8e4d8', border: '#c8d8c8', borderStrong: '#b0c8b0',
            fg: '#0f1a0f', fgMuted: '#4a6a4a', fgSubtle: '#7a9a7a',
            placeholder: '#7a9a7a',
        },
    },
    {
        id: 'light-rose',
        label: 'Роза',
        theme: 'light',
        gradient: { from: '#fdf2f4', to: '#f9e8ec' },
        colors: {
            accent: '#e11d48', surface: '#fdf2f4', surface2: '#f9e8ec',
            surface3: '#f3d8df', border: '#ecccd5', borderStrong: '#e0b8c5',
            fg: '#1a0a0e', fgMuted: '#8a4a58', fgSubtle: '#b87a8a',
            placeholder: '#b87a8a',
        },
    },
    {
        id: 'light-slate',
        label: 'Сланец',
        theme: 'light',
        gradient: { from: '#f0f2f5', to: '#e8ebf0' },
        colors: {
            accent: '#3b82f6', surface: '#f0f2f5', surface2: '#e8ebf0',
            surface3: '#dde2ea', border: '#d0d6e0', borderStrong: '#bcc5d4',
            fg: '#0f1520', fgMuted: '#4a5a70', fgSubtle: '#7a8a9a',
            placeholder: '#7a8a9a',
        },
    },

// ─── Новые тёмные ─────────────────────────────────────────────
    {
        id: 'dark-ocean',
        label: 'Океан',
        theme: 'dark',
        gradient: { from: '#060d18', to: '#0a1020' },
        colors: {
            accent: '#38bdf8', surface: '#060d18', surface2: '#0a1528',
            surface3: '#0f1e35', border: '#1a2d45', borderStrong: '#254060',
            fg: '#e0f0ff', fgMuted: '#6a90b0', fgSubtle: '#3a5570',
            placeholder: '#3a5570',
        },
    },
    {
        id: 'dark-forest',
        label: 'Лес',
        theme: 'dark',
        gradient: { from: '#060e08', to: '#091408' },
        colors: {
            accent: '#4ade80', surface: '#060e08', surface2: '#0a1a0c',
            surface3: '#0f2210', border: '#1a3520', borderStrong: '#255030',
            fg: '#e0ffe5', fgMuted: '#5a8a60', fgSubtle: '#3a5a40',
            placeholder: '#3a5a40',
        },
    }
]

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
    const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) ?? 'uk')


    const [theme, setTheme] = useState<Theme>(() => {
        const s = localStorage.getItem('theme')
        return s === 'light' || s === 'dark' ? s : 'dark'
    })

    const [gradients, setGradients] = useState<Record<Theme, GradientConfig>>(() => {
        try {
            const s = JSON.parse(localStorage.getItem('gradients') || 'null')
            return {
                light: { ...DEFAULT_GRADIENTS.light, ...(s?.light ?? {}) },
                dark:  { ...DEFAULT_GRADIENTS.dark,  ...(s?.dark  ?? {}) },
            }
        } catch {
            return DEFAULT_GRADIENTS
        }
    })

    const [colors, setColors] = useState<Record<Theme, ThemeColors>>(() => {
        try {
            const s = JSON.parse(localStorage.getItem('themeColors') || 'null')
            return {
                light: { ...DEFAULT_COLORS.light, ...(s?.light ?? {}) },
                dark:  { ...DEFAULT_COLORS.dark,  ...(s?.dark  ?? {}) },
            }
        } catch {
            return DEFAULT_COLORS
        }
    })


    const [dataVersion, setDataVersion] = useState(0)
    const refreshData = () => setDataVersion(v => v + 1)

    const [orderId, setOrderId] = useState<string | null>(null)

    const [selectedCinemaId, setSelectedCinemaIdRaw] = useState<string | null>(
        () => localStorage.getItem('selectedCinemaId')
    )

    const [showWelcome, setShowWelcome] = useState(  // ← добавь это
        () => !localStorage.getItem('selectedCinemaId')
    )
    const [appCities, setAppCities] = useState<AppCity[]>([])

    useEffect(() => {
        getDocs(collection(db, 'cities')).then(snap => {
            setAppCities(snap.docs.map(d => ({ id: d.id, ...d.data() } as AppCity)))
        })
    }, [dataVersion])

    useEffect(() => {
        setCinemasLoading(true)
        getDocs(collection(db, 'cinemas')).then(snap => {
            const list = snap.docs.map(d => ({
                id: d.id,
                name: (d.data() as any).name ?? '',
                city: (d.data() as any).city ?? '',
                cityKey: (d.data() as any).cityKey ?? '',
                address: (d.data() as any).address ?? '',
            }))
            setCinemas(list)

            // если выбранный кинотеатр удалён, сбрасываем выбор
            setSelectedCinemaIdRaw(prev => {
                if (prev && !list.some(c => c.id === prev)) {
                    setShowWelcome(true)
                    return null
                }
                return prev
            })
        }).finally(() => setCinemasLoading(false))
    }, [dataVersion])

    const tCity = (cityKey: string): string => {
        const city = appCities.find(c => c.key === cityKey)
        if (!city) return cityKey
        return city.names[lang] || city.names['uk'] || cityKey
    }

    const [cinemas, setCinemas] = useState<Cinema[]>([])
    const [cinemasLoading, setCinemasLoading] = useState(false)


    const applyPreset = (preset: ThemePreset) => {
        setTheme(preset.theme)
        setGradients(prev => ({ ...prev, [preset.theme]: preset.gradient }))
        setColors(prev => ({ ...prev, [preset.theme]: preset.colors }))

        document.getElementById('theme-override-text-gradient')?.remove()
        document.querySelectorAll('.text-gradient-target').forEach(el =>
            el.classList.remove('text-gradient-target')
        )

    }

    const setSelectedCinemaId = (id: string | null) => {
        setSelectedCinemaIdRaw(id)
    }

    useEffect(() => {
        if (selectedCinemaId) localStorage.setItem('selectedCinemaId', selectedCinemaId)
        else localStorage.removeItem('selectedCinemaId')
    }, [selectedCinemaId])

    useEffect(() => { localStorage.setItem('lang', lang) }, [lang])
    useEffect(() => { localStorage.setItem('theme', theme) }, [theme])
    useEffect(() => { localStorage.setItem('gradients', JSON.stringify(gradients)) }, [gradients])
    useEffect(() => { localStorage.setItem('themeColors', JSON.stringify(colors)) }, [colors])

    useEffect(() => {
        const root = document.documentElement
        root.classList.toggle('dark', theme === 'dark')
        root.classList.toggle('light', theme === 'light')
    }, [theme])

    // Применяем все переменные при смене темы или цветов
    useEffect(() => {
        const root = document.documentElement
        const g = gradients[theme]
        const c = colors[theme]
        root.style.removeProperty('--bg-gradient')
        root.style.setProperty('--bg-from', g.from)
        root.style.setProperty('--bg-to', g.to)
        root.style.setProperty('--accent', c.accent)
        // accent-fg: чёрный для светлых акцентов, белый для тёмных
        const hex = c.accent.replace('#', '')
        const r = parseInt(hex.slice(0,2),16), g2 = parseInt(hex.slice(2,4),16), b = parseInt(hex.slice(4,6),16)
        const luminance = (0.299*r + 0.587*g2 + 0.114*b) / 255
        root.style.setProperty('--accent-fg', luminance > 0.5 ? '#000000' : '#ffffff')
        root.style.setProperty('--accent-hover', c.accent)
        root.style.setProperty('--surface', c.surface)
        root.style.setProperty('--surface-2', c.surface2)
        root.style.setProperty('--surface-3', c.surface3)
        root.style.setProperty('--fg-subtle', c.fgSubtle)
        root.style.setProperty('--border', c.border)
        root.style.setProperty('--border-strong', c.borderStrong)
        root.style.setProperty('--fg', c.fg)
        root.style.setProperty('--fg-muted', c.fgMuted)
        root.style.setProperty('--placeholder', c.placeholder)
    }, [theme, gradients, colors])

    const setGradient = (t: Theme, config: GradientConfig) =>
        setGradients(prev => ({ ...prev, [t]: config }))


    const resetColors = (t: Theme) =>
        setColors(prev => ({ ...prev, [t]: DEFAULT_COLORS[t] }))

    const toggleTheme = () => {
        setTheme(prev => prev === 'dark' ? 'light' : 'dark')
    }

    const setColor = (t: Theme, partial: Partial<ThemeColors>) => {
        setColors(prev => ({ ...prev, [t]: { ...prev[t], ...partial } }))
    }

    const translate = (key: string) => TRANSLATIONS[lang][key] ?? key

    return (
        <AppContext.Provider value={{
            lang, setLang, theme, toggleTheme,
            gradients, setGradient,
            colors, setColor, resetColors,
            t: translate,
            selectedCinemaId, setSelectedCinemaId,
            orderId, setOrderId,
            showWelcome, setShowWelcome,
            cinemas, cinemasLoading,
            tCity,
            applyPreset,
            dataVersion, refreshData,
        }}>
            {children}
        </AppContext.Provider>
    )
}

export function useApp() {
    const ctx = useContext(AppContext)
    if (!ctx) throw new Error('useApp must be used inside AppProvider')
    return ctx
}