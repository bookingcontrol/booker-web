# Booker Web Frontend

## Версии

- **v1** (текущая) - Простой HTML/JS фронтенд без фреймворков
  - Файл: `index.html`
  - Сборка: `npm run build` (копирует index.html в dist/)
  
- **v2** (в разработке) - React фронтенд
  - Файлы: `src-v2/`
  - Конфиг: `vite.config-v2.ts`
  - Для использования v2: переименуйте `vite.config-v2.ts` в `vite.config.ts` и `src-v2/` в `src/`

## Текущая версия: v1

Простой HTML фронтенд с встроенным JavaScript. Работает без авторизации.

## Сборка

```bash
npm run build
```

Собранные файлы будут в `dist/` и автоматически подхватываются admin-gateway.
