# FISHKA — сайт клуба

React + Vite + TypeScript, данные в Firebase Firestore, хостинг на GitHub Pages.

## Баннер
Положите свою картинку в `public/banner.jpg` (рекомендуется 1600 × 300 px) — она показывается вверху сайта.
Девиз и его перевод — в `src/content.ts` (`MOTTO`, `MOTTO_RU`).

## Разделы «Зачеты»
Тексты регламентов и информации — `src/content.ts`. Новый подраздел = новый объект в массиве `sections`
и функции отображения в `VIEWS` (`src/pages/Zachety.tsx`).

- Клубный рейтинг: Регламент, Таблица, По месяцам, Итоги года
- Covidbike: Регламент, Таблица, Как считаются дни
- Значки: Регламент, Таблица, Информация

## Firebase (данные вносите в консоли)
Правила — `firestore.rules` (сайт только читает).

| Коллекция | Поля |
|---|---|
| `members` | `name` (string), `active` (boolean) |
| `monthlyResults` | `memberId`, `year`, `month` (1–12), `km`, `elevation` (необяз.), `points` (необяз., иначе = км) |
| `virusTransfers` | `date` (строка `2026-03-15`), `from` (id участника, пусто для первой выдачи), `to` (id участника) |
| `virusVaccines` | `memberId`, `date` (строка), `days` (число) |
| `badgeAwards` | `memberId`, `badge` (название), `date` (необяз.) |

`memberId`, `from`, `to` — это id документа из `members`.
Правила подсчёта Covidbike — в комментарии в начале `src/virus.ts`.

## Локальный запуск
```
cp .env.example .env.local   # ключи Firebase
npm install
npm run dev
```
Без ключей сайт показывает демо-данные.

## Публикация (GitHub Pages)
Settings → Pages → Source: **GitHub Actions**; в Settings → Secrets and variables → Actions → Variables
добавить `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
Файл `.github/workflows/deploy.yml` должен быть в репозитории (папка скрытая — создавайте вручную, если не загружается).
