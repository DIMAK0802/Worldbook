export const catalogSpecs={
 locations:{label:"Локации",singular:"Локация",pages:[["Обзор","Тип,Местоположение,Климат,Население,Площадь,Столица,Язык,Валюта","Описание,Атмосфера"],["География","Рельеф,Водоёмы,Природные ресурсы,Транспорт","Окрестности,Достопримечательности"],["Общество","Власть,Экономика,Безопасность","История,Повседневная жизнь"]]},
 species:{label:"Расы и виды",singular:"Вид",pages:[["Обзор","Классификация,Среда обитания,Ареал,Рацион,Продолжительность жизни,Разумность","Описание,Поведение"],["Биология","Рост,Вес,Размножение,Стадии развития,Анатомические особенности","Физиология,Способности,Уязвимости"],["История","Происхождение,Численность,Статус","Эволюция,Отношения с другими видами"]]},
 cultures:{label:"Культуры",singular:"Культура",pages:[["Обзор","Самоназвание,Язык,Территория,Население,Образ жизни","Описание,Мировоззрение"],["Традиции","Праздники,Кухня,Одежда,Этикет,Семейные обычаи","Ритуалы,Искусство,Табу"],["Общество","Социальная структура,Образование,Экономика","История,Отношения с другими культурами"]]},
 religions:{label:"Религии",singular:"Религия",pages:[["Обзор","Тип верования,Основатель,Священные тексты,Символы,Число последователей","Вероучение,Мифология"],["Практики","Святые места,Праздники,Священство,Запреты","Обряды,Молитвы,Пантеон"],["История","Распространение,Ветви,Статус","Возникновение,Конфликты и реформы"]]},
 philosophies:{label:"Философии",singular:"Философия",pages:[["Обзор","Школа,Основатель,Ключевой принцип,Цель,Сторонники","Основные идеи,Этика"],["Доктрина","Отношение к власти,Свобода,Познание,Смысл жизни","Аргументы,Противоречия,Практическое применение"],["История","Эпоха,Распространение","Происхождение,Влияние на общество"]]},
 magic:{label:"Магия",singular:"Магическая система",pages:[["Обзор","Источник силы,Доступность,Цена магии,Ограничения,Школы","Правила магии,Принципы применения"],["Заклинания","Условия применения,Обучение,Риски","Заклинания и способности,Противодействие"],["История","Происхождение,Организации,Правовой статус","История магии,Влияние на мир"]]},
 items:{label:"Предметы",singular:"Предмет",pages:[["Обзор","Категория,Материал,Размер,Вес,Редкость,Создатель,Владелец,Стоимость","Описание,Назначение"],["Свойства","Прочность,Способ применения,Условия,Ограничения","Эффекты,Обслуживание"],["История","Дата создания,Место происхождения","История владельцев,Значение в сюжете"]]},
 languages:{label:"Языки",singular:"Язык",pages:[["Обзор","Языковая семья,Носители,Регион,Письменность,Статус","Описание,Звучание"],["Грамматика","Порядок слов,Падежи,Времена,Фонетика","Правила грамматики,Особенности произношения"],["Словарь","Алфавит,Диалекты","Примеры фраз,История языка"]]},
 encyclopedia:{label:"Энциклопедия",singular:"Статья",pages:[["Обзор","Категория,Теги,Статус канона,Период","Краткое описание,Основной текст"],["Материалы","Источник,Автор,Дата","Подробности,Примечания"]]},
 research:{label:"Исследования",singular:"Материал",pages:[["Обзор","Тема,Автор,Источник,Ссылка,Дата доступа,Надёжность","Резюме,Ключевые выводы"],["Заметки","Статус проверки,Теги","Цитаты,Вопросы,Применение в сюжете"]]},
 organizations:{label:"Организации",singular:"Организация",pages:[["Обзор","Тип,Основатель,Руководитель,Штаб,Дата основания,Численность","Описание,Цели"],["Структура","Иерархия,Ресурсы,Символика,Членство","Подразделения,Правила,Деятельность"],["История","Статус,Влияние","История,Союзники и противники"]]},
 technology:{label:"Технологии",singular:"Технология",pages:[["Обзор","Область,Разработчик,Уровень развития,Дата изобретения,Ресурсы","Описание,Принцип работы"],["Применение","Стоимость,Доступность,Ограничения,Риски","Использование,Влияние на общество"],["История","Распространение,Статус","Развитие,Перспективы"]]}
} as const;
export type CatalogKind=keyof typeof catalogSpecs;
export type RecordKind="characters"|CatalogKind;
export const isCatalogKind=(x:unknown):x is CatalogKind=>typeof x==="string"&&Object.prototype.hasOwnProperty.call(catalogSpecs,x);
export const recordLabel=(kind:RecordKind)=>kind==="characters"?"Персонажи":catalogSpecs[kind].label;
export const recordSingular=(kind:RecordKind)=>kind==="characters"?"Персонаж":catalogSpecs[kind].singular;
export function recordKind(e:Element):RecordKind{const k=e.getAttribute("kind");return e.tagName==="entity"&&isCatalogKind(k)?k:"characters"}
function add(parent:Element,tag:string,attrs:Record<string,string>={},text=""){const el=parent.ownerDocument.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);el.textContent=text;parent.append(el);return el}
export function createCatalogDossier(entity:Element,kind:CatalogKind,name:string){
 const d=add(entity,"dossier",{layout:"standard",unified:"1"});
 for(const [i,[title,attrs,sections]] of catalogSpecs[kind].pages.entries()){
  const page=add(d,"page",{name:title}),panel=add(page,"panel",{type:"attributes",name:i?"Характеристики":"Основные сведения",span:"6"});
  if(i===0)add(panel,"attribute",{name:"Название",legacy:"name"},name);
  for(const field of attrs.split(","))add(panel,"attribute",{name:field});
  if(i===0)add(page,"panel",{type:"images",name:"Иллюстрации",portrait:"1",span:"6"});
  for(const section of sections.split(","))add(page,"panel",{type:"text",name:section,span:"6"});
  if(i===0)add(page,"panel",{type:"links",name:"Связанные записи",span:"12"});
  if(kind==="languages"&&title==="Словарь"){const table=add(page,"panel",{type:"table",name:"Словарь",span:"12"});for(const col of ["Слово","Перевод","Произношение","Примечание"])add(table,"column",{},col)}
  if(kind==="magic"&&title==="Заклинания"){const table=add(page,"panel",{type:"table",name:"Книга заклинаний",span:"12"});for(const col of ["Название","Эффект","Цена","Ограничения"])add(table,"column",{},col)}
 }
 addCatalogTables(d,kind);
 return d;
}
 
// Structured reference sheets complement the free-form dossier, without replacing existing content.
export const catalogTables:Record<CatalogKind,readonly (readonly [string,string,readonly string[]])[]>={
 locations:[["География","Районы и ориентиры",["Название","Тип","Описание","Доступ"]],["Общество","Учреждения и службы",["Название","Назначение","Ответственный"]]],
 species:[["Биология","Жизненный цикл",["Стадия","Возраст","Особенности"]],["Биология","Адаптации",["Признак","Функция","Ограничение"]]],
 cultures:[["Традиции","Календарь традиций",["Название","Время","Обычай","Значение"]],["Общество","Социальные группы",["Группа","Роль","Статус"]]],
 religions:[["Практики","Божества и святые",["Имя","Сфера","Символ","Последователи"]],["Практики","Ритуалы и обряды",["Название","Повод","Порядок","Запреты"]]],
 philosophies:[["Доктрина","Тезисы и аргументы",["Тезис","Обоснование","Возражение","Ответ"]]],
 magic:[["Заклинания","Зелья и реагенты",["Название","Состав","Эффект","Риск"]],["Заклинания","Ритуалы",["Название","Условия","Длительность","Результат"]]],
 items:[["Свойства","Состав и компоненты",["Компонент","Материал","Назначение"]],["История","Хронология владения",["Период","Владелец","Событие"]]],
 languages:[["Словарь","Знаки письменности",["Знак","Звук","Транслитерация","Пример"]],["Грамматика","Морфология",["Форма","Правило","Пример","Перевод"]]],
 encyclopedia:[["Материалы","Источники статьи",["Источник","Автор","Ссылка","Примечание"]]],
 research:[["Заметки","Проверка утверждений",["Утверждение","Источник","Статус","Комментарий"]]],
 organizations:[["Структура","Должности и подразделения",["Название","Ранг","Обязанности","Ответственный"]],["История","Деятельность",["Дата","Событие","Результат"]]],
 technology:[["Применение","Компоненты и требования",["Компонент","Назначение","Ресурсы","Ограничение"]],["История","Версии технологии",["Версия","Дата","Изменения"]]]
};
export function missingCatalogTables(dossier:Element,kind:CatalogKind){
 return catalogTables[kind].filter(([page,name])=>!Array.from(dossier.children).some(p=>p.tagName==="page"&&p.getAttribute("name")===page&&Array.from(p.children).some(e=>e.tagName==="panel"&&e.getAttribute("name")===name)));
}
export function addCatalogTables(dossier:Element,kind:CatalogKind){
 for(const [pageName,name,columns] of missingCatalogTables(dossier,kind)){
  const page=Array.from(dossier.children).find(p=>p.tagName==="page"&&p.getAttribute("name")===pageName)||add(dossier,"page",{name:pageName});
  const table=add(page,"panel",{type:"table",name,span:"12"});
  for(const column of columns)add(table,"column",{},column);
 }
}
