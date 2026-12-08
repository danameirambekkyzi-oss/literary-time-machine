# LITERARY TIME MACHINE AI — «Литературная машина времени»

*Путешествие сквозь эпохи: история, литература и искусственный интеллект.*

Интерактивный цифровой литературный музей: эпохи, писатели, 5 оживших героев русской классики с презентациями и ИИ-чатами, викторина, лаборатория анализа текста, помощник студента, словарь, библиотека, календарь, переводчик и личный кабинет.

## Стек

| Часть | Технологии |
|---|---|
| Фронтенд | React 19, TypeScript, Vite, React Router, собственная дизайн-система (CSS, шрифты Playfair Display / Cormorant Garamond / Inter, локально) |
| Бэкенд | Node.js + Express 5 (`server/`), один процесс отдаёт API и фронтенд |
| ИИ | Google Gemini через официальный SDK `@google/genai` — **только на сервере** |
| Данные | Контент — TypeScript-модули (`shared/`, `src/data/`); пользователи — файловое хранилище `data/db.json` |

## Запуск

```bash
npm install
cp .env.example .env    # впишите GEMINI_API_KEY
npm run dev             # http://localhost:3000 (Express + Vite middleware)
```

Продакшен:

```bash
npm run build && npm start
```

Переменные окружения (`.env.example`): `GEMINI_API_KEY`, `GEMINI_MODEL` (по умолчанию `gemini-flash-latest`), `GEMINI_TTS_MODEL` (по умолчанию `gemini-3.8-flash-tts`), `PORT`, `DATA_DIR`.

### Google AI Studio Build
Проект — стандартное full-stack приложение Node.js. Ключ задаётся как секрет `GEMINI_API_KEY` в настройках приложения; сервер читает его из `process.env`. Ключ никогда не попадает в клиентский код: браузер обращается только к `/api/*`.

## Структура

```
server/          index.ts (маршруты API, раздача фронтенда), gemini.ts (Gemini SDK, TTS),
                 prompts.ts (инструкции личности героев, анализ, перевод), store.ts (пользователи)
shared/          characters.ts — 5 героев (Татьяна, Печорин, Базаров, Раскольников, Наташа): биография, характер, сценарий презентации, персона для ИИ
src/data/        eras, writers, quiz, dictionary, library, calendar
src/components/  Layout, Portrait, PresentationPlayer, ChatPanel, ui
src/pages/       все разделы сайта
public/media/    manifest.json + портреты, видео, аудио
```

## API

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/api/health` | Подключён ли ИИ |
| POST | `/api/chat/character` | Чат с героем `{characterId, messages}` |
| POST | `/api/assistant` | ИИ-помощник студента |
| POST | `/api/analyze` | Литературный анализ `{text, types[], mode}` |
| POST | `/api/translate` | Перевод ru/kk/en `{text, from, to, style}` |
| POST | `/api/tts` | Озвучка реплики презентации героя (WAV) |
| POST | `/api/auth/register` · `/login` · `/logout`, GET `/api/auth/me` | Аккаунты |
| PUT | `/api/profile/state` | Синхронизация прогресса |

Все ИИ-маршруты ограничены по частоте запросов, проверяют длину и формат ввода и возвращают понятные русские сообщения об ошибках.

## Подключение медиа (видео, портреты, озвучка)

См. [`docs/MEDIA.md`](docs/MEDIA.md). Кратко: положите файл в `public/media/...` и добавьте строку в `public/media/manifest.json` — сайт подхватит его без изменения кода.

## База данных

`server/store.ts` хранит пользователей в `data/db.json` (пароли — scrypt с солью, сессии — случайные токены). Это подходит для одного сервера. На Cloud Run диск временный, поэтому для продакшена замените реализацию функций `register / login / userByToken / saveState` на Firestore или PostgreSQL — интерфейс останется прежним. Без входа всё работает в гостевом режиме с сохранением в `localStorage`.

## Публикация в интернете (Render, бесплатно)

1. Код лежит в GitHub-репозитории.
2. На https://render.com войдите через GitHub → **New → Blueprint** → выберите репозиторий. Render прочитает `render.yaml` (сборка `npm run build`, запуск `npm start`).
3. Когда Render попросит значение `GEMINI_API_KEY`, вставьте ключ из https://aistudio.google.com/apikey. Ключ хранится только в Render и в репозиторий не попадает. Без ключа сайт работает, кроме ИИ-функций.
4. Через несколько минут сайт откроется по адресу вида `https://literaturnaya-mashina-vremeni.onrender.com`.

Бесплатный сервер засыпает через 15 минут без посетителей: перед показом откройте сайт заранее (первая загрузка — до минуты).
