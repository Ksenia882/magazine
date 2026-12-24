# Модули

| Компонент | Сценарий | Интерфейс |
|---|---|---|
| [personal](personal/README.md) | UC-04 | create, list, update, remove |
| [team](team/README.md) | UC-05 | create, get, list |
| [files](files/README.md) | UC-10 | upload, list, read |

Каждый модуль получает соединение SQLite. [Сервер](../projects/src/app.mjs) передаёт в files карточку из team.get, проверяя членство при каждом запросе. Личные проекты изолированы. Для отдельной проверки откройте инструкцию компонента, для совместной — [план тестирования](../tests/README.md).
