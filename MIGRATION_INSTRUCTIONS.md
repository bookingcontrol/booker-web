# Инструкции по миграции booker-web

## Что было сделано

1. ✅ Создан отдельный репозиторий `booker-web` для фронтенда
2. ✅ Обновлен `booker-infra/docker-compose.yml` для монтирования `dist/` из `booker-web`
3. ✅ Удалена директория `web/` из `booker-admin-gateway`
4. ✅ Обновлен `.gitignore` в `booker-admin-gateway`

## Следующие шаги

### 1. Собрать фронтенд (если нужно)

```bash
cd booker-web
npm install
npm run build
```

Это создаст `dist/` с собранными файлами.

### 2. Коммит и пуш в booker-web

```bash
cd booker-web
git add .
git commit -m "Initial commit: web frontend"
git remote add origin https://github.com/bookingcontrol/booker-web.git
git push -u origin main
```

### 3. Обновить booker-admin-gateway

```bash
cd booker-admin-gateway
git add .
git commit -m "Remove web directory - moved to booker-web repository"
git push
```

### 4. Обновить booker-infra

```bash
cd booker-infra
git add docker-compose.yml
git commit -m "Update docker-compose to use booker-web repository"
git push
```

## Разработка

### Локальная разработка фронтенда

```bash
cd booker-web
npm run dev
```

Это запустит Vite dev server на `http://localhost:5173` с прокси на `/api` → `http://localhost:18080`.

### Сборка для продакшена

```bash
cd booker-web
npm run build
```

После сборки файлы будут в `dist/`, которые автоматически монтируются в `admin-gateway` через volume в `docker-compose.yml`.

## Структура

```
booker/
├── booker-web/          # Фронтенд (отдельный репозиторий)
│   ├── src/            # Исходники
│   ├── dist/           # Собранные файлы (gitignored)
│   └── package.json
├── booker-admin-gateway/ # Backend (без web/)
└── booker-infra/        # Docker Compose (монтирует booker-web/dist)
```

