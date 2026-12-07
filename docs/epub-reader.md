# EPUB четец — първа версия

EPUB е формат, не нов `ResourceType`. Wizard-ът избира `Other = 9` за `.epub`,
само в Е-библиотеката (`ELibrary = 2`), до 50 MiB. Останалите enum стойности и
файлови viewers са запазени. API upload/модерация/достъп остават съществуващите.

`fileFormat: "epub"` в отговора на `/open` / `/manage-open` избира EPUB renderer.
`@defer` зарежда `EpubViewer` отделно. За собственика и администратора се използва
защитеният `/manage-epub`, а за читателя — `/epub`. Детайлите показват „Чети онлайн“.

Не е добавена npm зависимост: избран е native sandbox iframe вместо `epub.js`.
В тази версия API проверява ZIP/OPF/XHTML и връща безопасни глави; клиентът не
трябва да разархивира и обработва оригиналните HTML/CSS/network ресурси.
Решението поддържа съдържание по глави, избор на глава, „Назад/Напред“ и текст
80–180%. Вградените raster изображения пристигат като bounded data URI.
Авторските styles, активните връзки, SVG/MathML и мултимедията не се възпроизвеждат.

`iframe sandbox=""` няма scripts/same-origin. CSP забранява външни заявки и
скриптове; разрешава само data изображения и собствените стилове на четеца.
Няма HTML от книгата в Angular DOM. Използването на `bypassSecurityTrustHtml` е
ограничено до srcdoc на този sandbox и сървърно почистеното съдържание, никога до
страницата на приложението. Заявката се отменя при смяна на URL/напускане.

Съдържанието е прибрано в native `details` по подразбиране. Контролите са над
книгата и остават достъпни без скролиране през главата; мобилната подредба е flex
с пренасяне и select с ограничена ширина. Фокусът е видим, бутоните и select
работят с клавиатура.

## Проверки

```bash
npm test -- --watch=false
npm run build
```

Добавени тестове:

* `resource-file-validation.util.spec.ts`: EPUB/MIME hints, колекция/тип/размер,
  регресия за PDF/видео и числови enum стойности.
* `resource-viewer-page.spec.ts`: правилен viewer и reader URL за публичен и
  management режим; останалите файлове продължават по съществуващите paths.
* `epub-viewer.spec.ts`: sandbox/CSP, глави, размер на текста, сгънато съдържание,
  HTTP грешки, структурно невалиден отговор и освобождаване на subscription.

Browser проверката е изпълнена в Chromium при 1440 и 390 px с mock HTTP/storage,
използвайки DTO от реалния backend parser. Wizard upload → преглед на собственик
→ преглед/одобрение на Admin → четец на Student; глави, съдържание, размер на
текста, embedded PNG и липса на хоризонтален скрол. Допълнително инжектирано
злонамерено HTML съдържание в тестовия API отговор не изпълнява scripts и не
изпраща външните image/CSS заявки. Това е отделно от backend HTTP integration
теста с истински Identity cookies; реален R2/PostgreSQL staging поток остава за
проверка. Подробните сървърни граници са в backend `docs/epub-support.md`.


## Променени файлове

* `docs/epub-reader.md`
* `src/app/core/resources/models/management-resource-details.model.ts`
* `src/app/core/resources/models/resource-details.model.ts`
* `src/app/core/resources/models/resource-open.model.ts`
* `src/app/core/uploads/data-access/upload-api.service.ts`
* `src/app/core/uploads/utils/resource-file-validation.util.spec.ts`
* `src/app/core/uploads/utils/resource-file-validation.util.ts`
* `src/app/features/admin/pages/moderation-review/moderation-review.html`
* `src/app/features/resource-details/pages/resource-details-page/resource-details-page.html`
* `src/app/features/resource-viewer/components/epub-viewer/epub-document.ts`
* `src/app/features/resource-viewer/components/epub-viewer/epub-viewer.html`
* `src/app/features/resource-viewer/components/epub-viewer/epub-viewer.scss`
* `src/app/features/resource-viewer/components/epub-viewer/epub-viewer.spec.ts`
* `src/app/features/resource-viewer/components/epub-viewer/epub-viewer.ts`
* `src/app/features/resource-viewer/pages/resource-viewer-page/resource-viewer-page.html`
* `src/app/features/resource-viewer/pages/resource-viewer-page/resource-viewer-page.spec.ts`
* `src/app/features/resource-viewer/pages/resource-viewer-page/resource-viewer-page.ts`
* `src/app/features/resource-viewer/utils/epub-format.ts`
* `src/app/features/teacher/pages/add-resource/add-resource.html`
* `src/app/features/teacher/pages/add-resource/add-resource.ts`
* `src/app/features/teacher/pages/edit-resource/edit-resource.html`
* `src/app/features/teacher/pages/edit-resource/edit-resource.ts`
* `src/app/features/teacher/pages/resource-details/resource-details.html`

## Резултат от проверките

* Backend: restore/build успешни; 179 теста преминават (Application 39,
  Infrastructure 91, API 49). 10 съществуващи PostgreSQL теста са пропуснати,
  защото няма зададен `SCHOOLLIBRARY_TEST_POSTGRES` за изолирана тестова база.
* Frontend: 50 теста преминават, production build успешен; EPUB четецът е в
  отделен lazy chunk.
* Chromium: 1440/390 px; upload wizard с mock R2 PUT, preview/approve/read,
  съдържание, глави, font controls, клавиатура и embedded PNG; без хоризонтален
  скрол. Scripts и външни image/CSS заявки са блокирани.
* HTTP integration: реални Identity cookies + InMemory DB/storage double;
  директни URL и модерация; подмяна на първоначалния upload не променя частното
  проверено копие за четене. Подмяна на самото проверено копие с невалиден архив
  също се отхвърля при следващото четене.
* Остава реална staging проверка с R2 (включително server-side PutObject за
  провереното копие) и изолирана PostgreSQL база. Production база не е променяна.
* Няма нови npm/NuGet зависимости. Няма нови enum стойности или миграция.
* Двете хранилища са само в `ai`, без commit/push/merge.
