# ivlev_front

`ivlev_front` - фронтенд веб-приложения для управления поставками и заказами.
Приложение предоставляет личный кабинет пользователя, расписание поставок, оформление заявок, историю/текущие заказы, а также административные разделы (заказы, поставки, сервисные пользователи, направления и цены).

## Что умеет проект

- регистрация, авторизация и восстановление пароля;
- загрузка данных профиля пользователя и компаний;
- просмотр расписания поставок и запись на поставку;
- калькулятор стоимости;
- работа с текущими заказами и историей заказов;
- управление профилем и смена пароля;
- админ-разделы:
  - управление заказами;
  - редактирование заказа;
  - управление поставками (типы, шаблоны, планируемые, текущие);
  - управление сервисными пользователями;
  - управление направлениями и ценами.

## Технологии

### Frontend

- React 18 + TypeScript
- React Router v6
- Vite (production build)
- Create React App scripts (dev/test)
- SCSS/CSS
- React Select, React Datepicker
- date-fns / moment

### Интеграции

- REST API через `fetch` и helper `apiFetch` (с `credentials: include`);
- проксирование API в dev-режиме на backend (`http://localhost:8080`);
- интеграция оплаты через PayKeeper (в формах заказа).

## Структура проекта

```text
ivlev_front/
├─ public/
│  ├─ index.html
│  └─ ...                         # статические публичные файлы
├─ src/
│  ├─ App.tsx                     # роутинг приложения
│  ├─ index.tsx                   # точка входа
│  ├─ config/
│  │  └─ urls.ts                  # базовые URL frontend/backend
│  ├─ context/
│  │  └─ AuthContext.tsx          # состояние авторизации и ролей
│  ├─ pages/
│  │  ├─ Schedule.tsx             # расписание поставок
│  │  ├─ PersonalAccount.tsx      # личный кабинет
│  │  ├─ CurrentOrders.tsx        # текущие заказы
│  │  ├─ AllOrders.tsx            # история заказов
│  │  └─ admin/                   # страницы админки
│  ├─ components/
│  │  ├─ layout/                  # layout, шапка, формы логина/регистрации
│  │  ├─ routes/                  # AuthRoute/AdminRoute/NotAuthRoute
│  │  ├─ schedule/                # компоненты записи на поставку
│  │  ├─ personal_page/           # компоненты личного кабинета
│  │  └─ admin/                   # UI админки
│  ├─ services/
│  │  ├─ OrderService.ts          # создание заказа
│  │  └─ CalculatorService.ts     # расчёт стоимости
│  ├─ utils/                      # утилиты, API helper, валидаторы
│  ├─ models/                     # доменные модели/DTO
│  ├─ types/                      # типы форм и админ-разделов
│  └─ styles/                     # стили приложения
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
├─ webpack.config.js
└─ README.md
```

## Быстрый старт

### 1. Требования

- Node.js 18+ (рекомендуется LTS)
- npm 9+
- запущенный backend API (по умолчанию `http://localhost:8080`)

### 2. Установка зависимостей

```bash
npm install
```

### 3. Запуск в разработке

```bash
npm start
```

Приложение запускается через `react-scripts` (CRA dev server).

### 4. Production-сборка

```bash
npm run build
```

Сборка выполняется через `tsc && vite build` в директорию `dist/`.

### 5. Тесты

```bash
npm test
```

## Конфигурация

Основные URL задаются в файле:

- `src/config/urls.ts`

Текущее поведение:

- API: `"/api"` (через proxy в dev-режиме);
- приложение (redirect/base app URL): `http://localhost:3000`.

Dev proxy на backend указан в `package.json`:

- `"proxy": "http://localhost:8080"`

## Роуты приложения

Публичные:

- `/`, `/schedule` - расписание поставок;
- `/registration`, `/login`, `/recover_password`;
- `/calculator`.

Требуют авторизации:

- `/personal_account`;
- `/current_orders`;
- `/orders_history`.

Админ-маршруты (доступ по ролям):

- `/admin_page`;
- `/admin/orders`, `/admin/orders/:id`;
- `/admin/workers`;
- `/admin/supplies`;
- `/admin/directions`.

## API и доменные модули

- авторизация/профиль: `src/context/AuthContext.tsx`, `src/components/layout/LoginForm.tsx`;
- оформление заказа: `src/services/OrderService.ts`, `src/components/schedule/ScheduleForm.tsx`;
- калькулятор: `src/services/CalculatorService.ts`, `src/pages/Calculator.tsx`;
- расписание поставок: `src/pages/Schedule.tsx`;
- личный кабинет и компании: `src/pages/PersonalAccount.tsx`, `src/components/personal_page/CompaniesWindow.tsx`;
- админка заказов: `src/pages/admin/AdminOrdersPage.tsx`, `src/pages/admin/AdminChangeOrderPage.tsx`;
- админка поставок: `src/pages/admin/AdminSuppliesPage.tsx`, `src/components/admin/supply/*`;
- обёртка API и обработка `403`: `src/utils/api.ts`.

## Дополнительно

- в проекте одновременно используются CRA-скрипты (`start`, `test`) и Vite для production build (`build`);
- если backend развёрнут не локально, обновите адреса в `src/config/urls.ts`;
- не храните секреты и токены в коммитах (используйте `.env` локально и секрет-хранилище в CI/CD).
