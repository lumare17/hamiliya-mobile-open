# Hamiliya Mobile Open

An Expo and React Native app for browsing learning materials, taking notes and keeping favorites on the device. The interface is in Russian. The open edition is based on the 0.0.22 mobile client. It has its own app identifiers and sample content.

## Что можно попробовать

- На главной откройте вопрос дня, добавьте его в закладки и найдите в профиле.
- В «Знаниях» найдите материал, пройдите часть демонстрационного курса и сохраните заметку. Прогресс и заметки хранятся на устройстве.
- В музыкальном каталоге отметьте композиции сердечком. В этой версии доступны названия и избранное, без аудиозаписей.
- Выберите фон для телефона в разделе проектов. Для примеров используются абстрактные рисунки.

Открытая версия основана на клиенте 0.0.22. Издательские страницы книг, фотографии, фирменные знаки и аудиофайлы в неё не входят. Сведения о тарифах, товарах и материалах взяты из примеров 2026 года и могут устареть. В приложении нет оплаты, входа в рабочий аккаунт Академии или синхронизации с ним. Ссылки на внешние сайты, видео и миниатюры YouTube требуют сети. Для знакомства используйте тестовые данные.

## Запуск

Понадобятся Node.js 24 и pnpm 11.25.0. Из корневой папки проекта выполните

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm web
```

Для мобильной разработки используйте `pnpm start` с совместимым клиентом Expo. Команды `pnpm ios` и `pnpm android` требуют соответствующей локальной среды разработки.

## Проверки

```sh
pnpm typecheck
pnpm test
pnpm verify:security
pnpm release:check
pnpm export:all
pnpm verify:export
```

Проверка экспорта охватывает веб-страницы и пакеты Hermes для iOS и Android. Для проверки на устройстве нужно отдельно запустить приложение.

## Устройство проекта

- `app/` содержит экраны и маршруты Expo Router.
- `src/content/` содержит примеры данных. Каталог музыки и читалка используют независимые источники.
- `src/domain/` и `src/state/` отвечают за состояние, настройки и локальное хранение данных.
- `server/` содержит вспомогательный код публичной видеоленты. По умолчанию используется локальный список видео. Для обновления можно задать публичный HTTPS-адрес совместимого сервиса в `EXPO_PUBLIC_VIDEO_FEED_URL`. Значение видно клиенту.
- `scripts/sample-art.cjs` создаёт все демонстрационные изображения из геометрических фигур. Готовые файлы включены в проект. Для повторной генерации нужен пакет `sharp`.
- `tests/` содержит проверки загрузки, навигационных ссылок, заметок, избранного, экспорта изображений и границ открытой версии.

## License

Original application code and generated sample art in this repository are released under the [GNU General Public License v3.0 only](LICENSE). The package is marked private to prevent accidental npm publication. See [third-party notices](THIRD_PARTY_NOTICES.md) for dependency licenses, external content and trademarks.
