# booker-web

Frontend для системы бронирования столов.

## Технологии

- React 18
- TypeScript
- Vite

## Разработка

```bash
# Установить зависимости
npm install

# Запустить dev сервер
npm run dev

# Собрать для продакшена
npm run build
```

## Сборка

После сборки (`npm run build`) файлы будут в `dist/`, которые затем используются в `booker-admin-gateway`.

## Интеграция с admin-gateway

В `booker-infra/docker-compose.yml` настроен volume для монтирования `dist/`:

```yaml
volumes:
  - ../booker-web/dist:/root/web/dist:ro
```

Или можно копировать `dist/` в Docker образ `admin-gateway` при сборке.
