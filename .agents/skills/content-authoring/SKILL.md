---
name: content-authoring
description: Применяй для задачи content-authoring на сайте AFCMS.
---

Для новой новости используй пример из README.md и папку content/articles/news/. В .md укажи явные id, title, date, status и seo.description. Укажи image и image_alt, чтобы макет вывел обложку. Текст новости оформляй Markdown-разметкой без HTML-тегов. Для локальных изображений с Jinja-вызовами используй .md.j2 и asset_url(). Если фотографий две, поставь Markdown-картинки в один абзац на одной строке: CSS разместит их рядом и сохранит горизонтальную раскладку на узком экране. Не используй таблицу или отдельные абзацы: Markdown-таблицы не поддерживаются рендерером, а отдельные абзацы складывают фото вертикально. Проверь afcms check и bash migration/tools/check_site.sh.
