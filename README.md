# FISHKA — сайт клуба

React + Vite + TypeScript, данные в Firebase Firestore, хостинг на GitHub Pages.

## Баннер
Положите свою картинку в `public/banner.jpg` (рекомендуется 1600 × 300 px) — она показывается вверху сайта.
Девиз и его перевод — в `src/content.ts` (`MOTTO`, `MOTTO_RU`).

## Значки
Список значков и их описания — `src/badges.ts` (сейчас там примеры). Картинка значка — `public/badges/<название значка>.png`,
имя файла точно как название (например, `1000 км.png`). Нет картинки — показывается заглушка.
Вкладка «Выполнение» берёт фамилии из коллекции `badgeAwards`.

## Статистика клуба
Отдельная страница `/stats`: километры, набор высоты и число участников по месяцам, считается из `monthlyResults`.

## Мероприятия
Выезды и календарь гонок — `src/events.ts` (ссылка на группу клуба — поле `groupUrl`).

## Разделы «Зачеты»
Тексты регламентов и информации — `src/content.ts`. Новый подраздел = новый объект в массиве `sections`
и функции отображения в `VIEWS` (`src/pages/Zachety.tsx`).

- Клубный рейтинг: Таблица, По месяцам, Итоги года, Регламент
- Covidbike: Таблица, Регламент
- Значки: Информация, Выполнение, Регламент (регламент везде последней вкладкой)

## Firebase (данные вносите в консоли)
Правила — `firestore.rules` (сайт только читает).

| Коллекция | Поля |
|---|---|
| `members` | `name` (string), `active` (boolean) |
| `monthlyResults` | `memberId`, `year`, `month` (1–12), `km`, `elevation` (необяз.), `points` (необяз., иначе = км) |
| `virusTransfers` | `date` (строка `2026-03-15`), `from` (id участника, пусто для первой выдачи), `to` (id участника) |
| `virusVaccines` | `memberId`, `date` (строка), `days` (число) |
| `badgeAwards` | `memberId`, `badge` (название значка точно как в `src/badges.ts`), `date` (необяз.) |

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
