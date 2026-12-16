---
name: content-authoring
description: Применяй для задачи content-authoring на сайте AFCMS.
---

Для новой новости используй пример из README.md и папку content/articles/news/. В .md укажи явные id, title, date, status и seo.description. Укажи image и image_alt, чтобы макет вывел обложку. Текст новости оформляй Markdown-разметкой без HTML-тегов. Для локальных изображений с Jinja-вызовами используй .md.j2 и asset_url(). Если фотографий две, расположи их горизонтально в одной двухколоночной Markdown-таблице, а не отдельными абзацами; на узком экране допускается адаптивная вертикальная компоновка. Проверь afcms check и bash migration/tools/check_site.sh.
