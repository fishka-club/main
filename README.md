# Заводные фишки — сайт клуба

React + Vite + TypeScript, данные в Firebase Firestore, хостинг на GitHub Pages.
Раздел «Зачеты»: Регламент, Рейтинг, Промежуточные итоги, Итоги года.

## 1. Firebase
1. console.firebase.google.com → создать проект → Build → Firestore Database (режим production).
2. Вкладка Rules → вставить содержимое `firestore.rules` → Publish.
3. Project settings → Your apps → Web (`</>`) → скопировать `apiKey`, `authDomain`, `projectId`, `appId`.

## 2. Данные (вносите в консоли Firebase)
Коллекция `members` — один документ на участника:
- `name` (string), `active` (boolean)

Коллекция `monthlyResults` — один документ на участника за месяц:
- `memberId` (string, id документа из `members`), `year` (number), `month` (number 1–12)
- `km` (number), `elevation` (number, необязательно)
- `points` (number, необязательно — если пусто, очки = км)

Годовые итоги не хранятся, всё считается из `monthlyResults`.

## 3. Запуск локально
```
cp .env.example .env.local   # вписать ключи Firebase
npm install
npm run dev
```
Без ключей сайт показывает демо-данные.

## 4. Публикация на GitHub Pages
1. Создать репозиторий, залить код в ветку `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. Settings → Secrets and variables → Actions → вкладка **Variables** → добавить
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
4. Каждый push в `main` собирает и публикует сайт.

Ключ веб-приложения Firebase не секретный: защита данных — это `firestore.rules` (только чтение).

## Что править
- Текст регламента — `src/regulation.ts`
- Формула очков — `points()` в `src/stats.ts`
- Меню и страницы — `src/App.tsx`
