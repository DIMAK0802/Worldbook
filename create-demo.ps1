$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$projectDir=Join-Path $PSScriptRoot 'Portable/Projects'
$path=Join-Path $projectDir 'worldbook-demo-seven-beacons.worldbook'
if(Test-Path -LiteralPath $path){throw "Demo file already exists: $path"}
$doc=New-Object System.Xml.XmlDocument
function El($parent,[string]$tag,[hashtable]$attrs=@{},[string]$value=''){
 $e=$doc.CreateElement($tag)
 foreach($k in $attrs.Keys){$e.SetAttribute($k,[string]$attrs[$k])}
 if($value){$e.InnerText=$value}
 [void]$parent.AppendChild($e)
 return ,$e
}
function Portrait($name,$accent,$hair,$skin,$style){
 $b=New-Object Drawing.Bitmap 320,360
 $g=[Drawing.Graphics]::FromImage($b);$g.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
 $c=[Drawing.ColorTranslator]::FromHtml($accent);$hc=[Drawing.ColorTranslator]::FromHtml($hair);$sc=[Drawing.ColorTranslator]::FromHtml($skin)
 $bg=New-Object Drawing.Drawing2D.LinearGradientBrush ([Drawing.Rectangle]::new(0,0,320,360)),([Drawing.Color]::FromArgb(22,29,39)),($c),70
 $g.FillRectangle($bg,0,0,320,360);$bg.Dispose()
 $light=New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(38,255,255,255));$g.FillEllipse($light,44,20,232,232);$light.Dispose()
 $pen=New-Object Drawing.Pen ([Drawing.Color]::FromArgb(110,244,219,175)),2
 $g.DrawEllipse($pen,55,31,210,210);$g.DrawEllipse($pen,65,41,190,190);$pen.Dispose()
 $coat=New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(24,29,40))
 $g.FillEllipse($coat,50,206,220,204);$coat.Dispose()
 $hb=New-Object Drawing.SolidBrush $hc;$g.FillEllipse($hb,91,59,138,163)
 $sb=New-Object Drawing.SolidBrush $sc;$g.FillRectangle($sb,138,175,44,62);$g.FillEllipse($sb,108,87,104,117)
 $g.FillPie($hb,91,59,138,123,180,180);if($style -eq 1){$g.FillRectangle($hb,92,95,22,118);$g.FillRectangle($hb,205,95,23,118)};$hb.Dispose();$sb.Dispose()
 $eyes=New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(35,43,51));$g.FillEllipse($eyes,130,140,12,5);$g.FillEllipse($eyes,178,140,12,5);$eyes.Dispose()
 $line=New-Object Drawing.Pen ([Drawing.Color]::FromArgb(110,77,70)),2;$g.DrawLine($line,149,173,171,173);$line.Dispose()
 $ab=New-Object Drawing.SolidBrush $c;$g.FillPolygon($ab,[Drawing.Point[]]@([Drawing.Point]::new(75,252),[Drawing.Point]::new(138,223),[Drawing.Point]::new(160,269),[Drawing.Point]::new(182,223),[Drawing.Point]::new(245,252),[Drawing.Point]::new(230,330),[Drawing.Point]::new(90,330)));$ab.Dispose()
 $gold=New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(235,200,136));$g.FillEllipse($gold,151,267,18,18);$gold.Dispose()
 $font=New-Object Drawing.Font 'Segoe UI',15,([Drawing.FontStyle]::Bold);$white=New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(245,238,225));$format=New-Object Drawing.StringFormat;$format.Alignment=[Drawing.StringAlignment]::Center
 $g.DrawString($name,$font,$white,[Drawing.RectangleF]::new(0,326,320,30),$format)
 $font.Dispose();$white.Dispose();$format.Dispose();$g.Dispose()
 $ms=New-Object IO.MemoryStream;$b.Save($ms,[Drawing.Imaging.ImageFormat]::Png);$b.Dispose();$bytes=[Convert]::ToBase64String($ms.ToArray());$ms.Dispose();return $bytes
}
function AttrPanel($pg,$name,$data,$span=6,$height=260,$color='#82a5ce'){
 $p=El $pg 'panel' @{type='attributes';name=$name;span=$span;height=$height;color=$color}
 foreach($key in $data.Keys){$a=@{name=$key};if($key -eq 'Имя'){$a.legacy='name'};if($key -eq 'Роль в сюжете'){$a.legacy='role'};if($key -eq 'Возраст'){$a.legacy='age'};if($key -eq 'Другие имена'){$a.meta='aliases'};if($key -eq 'Папка'){$a.meta='folder'};[void](El $p 'attribute' $a $data[$key])}
 return ,$p
}
function TextPanel($pg,$name,$body,$span=6,$height=260,$color='#cf946b'){
 $p=El $pg 'panel' @{type='text';name=$name;span=$span;height=$height;color=$color};[void](El $p 'body' @{} $body);return ,$p
}
function ListPanel($pg,$name,$items){$p=El $pg 'panel' @{type='list';name=$name;span=6;height=245;color='#87b69a'};foreach($item in $items){[void](El $p 'item' @{} $item)};return ,$p}
function TablePanel($pg,$name,$cols,$rows){$p=El $pg 'panel' @{type='table';name=$name;span=12;height=280;color='#b89bd0'};foreach($col in $cols){[void](El $p 'column' @{} $col)};foreach($row in $rows){$r=El $p 'row';for($j=0;$j -lt $row.Count;$j++){ $a=@{};if($j -eq $row.Count-1){$a.color=if($row[$j] -eq 'Да'){'#87b69a'}else{'#d5bd72'}};[void](El $r 'cell' $a $row[$j])}};return ,$p}
$root=El $doc 'worldbook' @{version='1';name='ДЕМО • Архипелаг Семи Маяков';storyDate='2026-07-15';defaultTemplate='Путешественник'}
$chars=El $root 'characters'
foreach($f in @(@('Экспедиция','#82a5ce'),@('Дом Вейр','#b89bd0'),@('Совет и соперники','#cf946b'))){[void](El $root 'folder' @{color=$f[1]} $f[0])}
$people=@(
 @{id='lira';name='Лира Вейр';title='Лоцман Севера';birth='2002-09-17';age='23';race='Человек';gender='Женский';role='Главная героиня';job='Навигатор эфирных течений';folder='Экспедиция';color='#477b99';hair='#302c39';skin='#d8a989';hairName='Тёмно-каштановый';eyes='Серый';height='171 см';temper='Сдержанная, наблюдательная';goal='Найти причину угасания маяков.';fear='Повторить ошибку отца и потерять команду.';bio='Родилась в семье картографов. После гибели отца покинула Совет и стала независимым лоцманом.';talent='Чтение эфирных потоков';strength=46;skill=91;trust=25;summary='Независимый лоцман, способная слышать пульс маяков. Возглавляет экспедицию, которая меняет устройство архипелага.';style=1;favorite='1'},
 @{id='eron';name='Эрон Вейр';title='Хранитель карт';birth='1997-05-02';age='29';race='Человек';gender='Мужской';role='Старший брат Лиры';job='Архивариус';folder='Дом Вейр';color='#76628f';hair='#433448';skin='#d8ab90';hairName='Каштановый';eyes='Зелёный';height='185 см';temper='Методичный и осторожный';goal='Сохранить архив и защитить сестру.';fear='Что обнародование карт разрушит город.';bio='Унаследовал мастерскую отца, хранит запрещённые чертежи.';talent='Картография и шифры';strength=40;skill=82;trust=65;summary='Знает, что официальная история катастрофы неполна.';style=0;favorite='1'},
 @{id='mira';name='Мира Соль';title='Механик ветра';birth='2004-01-09';age='22';race='Дварф';gender='Женский';role='Союзница и инженер';job='Ремесленник';folder='Экспедиция';color='#a06c45';hair='#8e4c28';skin='#e2ad85';hairName='Рыжий';eyes='Янтарный';height='148 см';temper='Энергичная, прямолинейная';goal='Доказать, что маяки можно починить без монополии Совета.';fear='Потерять руки и ремесло.';bio='Выросла в доках, собрала первый эфирный мотор в шестнадцать лет.';talent='Механика и ремонт';strength=68;skill=85;trust=55;summary='Создаёт приборы, без которых экспедиция не выживет.';style=1;favorite='1'},
 @{id='taren';name='Тарен Лист';title='Певец тумана';birth='1988-10-22';age='37';race='Эльф';gender='Мужской';role='Дипломат и соперник';job='Посланник';folder='Экспедиция';color='#4f8066';hair='#b0a49a';skin='#d1bca2';hairName='Платиновый';eyes='Зелёный';height='182 см';temper='Ироничный, терпеливый';goal='Объединить независимые острова.';fear='Война между гильдиями.';bio='Бывший придворный посланник, добровольно отказался от должности.';talent='Переговоры и языки';strength=44;skill=72;trust=42;summary='Политический союзник Лиры, но конкурирует с ней за влияние.';style=0},
 @{id='selena';name='Селена Вейр';title='Старая капитанша';birth='1971-03-06';age='55';race='Человек';gender='Женский';role='Мать и наставница';job='Капитан в отставке';folder='Дом Вейр';color='#697d9a';hair='#a3a5a7';skin='#c59273';hairName='Седой';eyes='Голубой';height='169 см';temper='Строгая, заботливая';goal='Вернуть детям свободу выбора.';fear='Новая морская катастрофа.';bio='Тридцать лет ходила между островами; после катастрофы ушла на берег.';talent='Навигация и командование';strength=57;skill=95;trust=80;summary='Мать Лиры и Эрона, знает старые морские маршруты.';style=1},
 @{id='orven';name='Орвен Крей';title='Первый советник';birth='1975-11-12';age='50';race='Человек';gender='Мужской';role='Антагонист';job='Председатель Совета';folder='Совет и соперники';color='#8c4851';hair='#34313b';skin='#b78367';hairName='Чёрный';eyes='Карий';height='188 см';temper='Холодный прагматик';goal='Удержать единую сеть маяков под контролем.';fear='Распад государства.';bio='После серии бурь централизовал управление и засекретил отчёты.';talent='Администрирование и интриги';strength=53;skill=88;trust=15;summary='Не считает себя злодеем: порядок для него важнее свободы.';style=0},
 @{id='naya';name='Ная Рун';title='Голос горизонта';birth='2001-06-21';age='25';race='Человек';gender='Женский';role='Исследовательница';job='Астроном';folder='Экспедиция';color='#56739a';hair='#27283a';skin='#b98a71';hairName='Чёрный';eyes='Синий';height='166 см';temper='Любопытная, мягкая';goal='Выяснить природу звёздного тумана.';fear='Что расчёты неверны и все погибнут.';bio='Стажировалась в обсерватории, обнаружила аномалию периодов.';talent='Астрономия и расчёты';strength=32;skill=92;trust=72;summary='Находит закономерность, связывающую все отключения маяков.';style=1},
 @{id='kael';name='Каэль Дрей';title='Капитан Чайки';birth='1999-12-04';age='26';race='Человек';gender='Мужской';role='Капитан и друг';job='Моряк';folder='Экспедиция';color='#8a704b';hair='#493529';skin='#c58c68';hairName='Каштановый';eyes='Ореховый';height='180 см';temper='Верный, импульсивный';goal='Вернуть кораблю доброе имя.';fear='Потерять друзей.';bio='Потерял лицензию после отказа выполнять рискованный приказ.';talent='Управление судном';strength=78;skill=76;trust=85;summary='Даёт экспедиции корабль и готов спорить даже с Советом.';style=0}
)
$dossiers=@{};$characters=@{}
foreach($p in $people){
 $c=El $chars 'character' @{id=$p.id;favorite=([string]$p.favorite)}; $characters[$p.id]=$c
 foreach($k in @('name','age','role')){[void](El $c $k @{} $p[$k])}
 $d=El $c 'dossier' @{layout='standard';unified='1';folder=$p.folder};$dossiers[$p.id]=$d
 [void](El $d 'aliases' @{} $p.title);[void](El $d 'summary' @{} $p.summary)
 $pic=Portrait $p.name $p.color $p.hair $p.skin $p.style
 [void](El $root 'asset' @{id=('portrait-'+$p.id);name=('Портрет • '+$p.name)} $pic);[void](El $d 'portrait' @{} $pic)
 $pg=El $d 'page' @{name='Обзор'}
 [void](AttrPanel $pg 'Основные сведения' ([ordered]@{'Имя'=$p.name;'Прозвище / титул'=$p.title;'Дата рождения'=$p.birth;'Возраст'=$p.age;'Раса / вид'=$p.race;'Пол'=$p.gender;'Роль в сюжете'=$p.role;'Род занятий'=$p.job;'Другие имена'=$p.title;'Папка'=$p.folder}) 6 365)
 $im=El $pg 'panel' @{type='images';name='Портрет и образ';portrait='1';span='6';height='365';color='#cf946b';galleryLayout='large'}
 [void](AttrPanel $pg 'Происхождение и статус' ([ordered]@{'Место рождения'='Порт Эймар';'Место жительства'='Архипелаг Семи Маяков';'Гражданство'='Союз островов';'Языки'='Общий, островной';'Организация / фракция'=$p.folder}) 6 245 '#d5bd72')
 [void](TextPanel $pg 'Краткое описание' ("**"+$p.title+"**`n`n"+$p.summary) 6 245)
 $pg=El $d 'page' @{name='Внешность'}
 [void](AttrPanel $pg 'Телосложение и физические данные' ([ordered]@{'Рост'=$p.height;'Телосложение'='Стройное';'Осанка'='Прямая';'Походка'='Уверенная';'Внешний возраст'=$p.age;'Ведущая рука'='Правая'}) 6 250)
 [void](AttrPanel $pg 'Глаза и волосы' ([ordered]@{'Цвет глаз'=$p.eyes;'Форма глаз'='Миндалевидные';'Цвет волос'=$p.hairName;'Длина волос'=$(if($p.style){'До плеч'}else{'Короткие'});'Причёска'='Распущенные';'Цвет кожи'='Оливковая'}) 6 250 '#b89bd0')
 [void](TextPanel $pg 'Одежда и аксессуары' 'Практичный дорожный плащ, медный знак маячной службы и перчатки. Цвет одежды выбран в соответствии с профессиональной ролью.' 12 180)
 $pg=El $d 'page' @{name='Личность'}
 [void](AttrPanel $pg 'Черты характера' ([ordered]@{'Темперамент'=$p.temper;'Ценности'='Верность, свобода и ответственность';'Главная цель'=$p.goal;'Страх'=$p.fear;'Привычки'='Вести журнал наблюдений'}) 6 275 '#b89bd0')
 [void](TextPanel $pg 'Цели и внутренний конфликт' ("## Цель`n"+$p.goal+"`n`n## Страх`n"+$p.fear+"`n`n> Любой выбор имеет цену.") 6 275)
 $pg=El $d 'page' @{name='Биография'}
 [void](TextPanel $pg 'История жизни' ("## До экспедиции`n"+$p.bio+"`n`n## События 2026 года`nВстречает остальных участников в порту Эймар и оказывается втянут в расследование угасания маяков.") 12 310)
 [void](ListPanel $pg 'Ключевые вехи' @('Детство и обучение','Первая самостоятельная работа','Встреча в порту Эймар','Поход к седьмому маяку'))
 $pg=El $d 'page' @{name='Связи и навыки'}
 [void](El $pg 'panel' @{type='links';name='Связи с персонажами';span=6;height=280;color='#b89bd0'})
 [void](AttrPanel $pg 'Навыки и способности' ([ordered]@{'Образование'='Практическое и гильдейское';'Навыки'=$p.talent;'Ограничения'='Зависимость от ресурсов и подготовки';'Доверие'=[string]$p.trust}) 6 280 '#87b69a')
 $stats=El $pg 'panel' @{type='stats';name='Показатели';span=12;height=220;color='#d5bd72'}
 foreach($metric in @(@('Сила',$p.strength),@('Мастерство',$p.skill),@('Доверие',$p.trust))){[void](El $stats 'metric' @{name=$metric[0];unit='балл';max=100} $metric[1])}
}
# Relations and deliberately arranged graph.
$relations=@(
 @('lira','eron','sibling','Старший брат','both',''),@('lira','selena','parent','Мать и наставница','one',''),@('eron','selena','parent','Мать','one',''),@('lira','mira','friend','Доверенные подруги','both',''),@('lira','kael','ally','Команда экспедиции','both',''),@('lira','taren','rival','Спор о стратегии','both',''),@('lira','orven','conflict','Конфликт с Советом','both',''),@('mira','naya','colleague','Совместные исследования','both',''),@('naya','lira','ally','Научный союз','one',''),@('kael','orven','distrust','Отказ от приказа','one',''),@('eron','orven','secret-debt','Тайный договор','one','До экспедиции'),@('selena','lira','mentor','Учитель навигации','one','До экспедиции'),@('taren','naya','friend','Дружба','both','')
)
[void](El $root 'relationType' @{id='secret-debt';name='Тайный договор';color='#E1B5FA';line='dash-double-dot'})
foreach($r in $relations){$panel=$dossiers[$r[0]].SelectSingleNode('.//panel[@type="links"]');[void](El $panel 'link' @{target=$r[1];kind=$r[2];typeExplicit='1';direction=$r[4];period=$r[5]} $r[3])}
$positions=@{lira=@(480,290);eron=@(230,100);selena=@(480,85);mira=@(220,300);naya=@(220,490);kael=@(480,490);taren=@(740,490);orven=@(740,290)}
foreach($k in $positions.Keys){[void](El $root 'graphNode' @{person=$k;x=$positions[$k][0];y=$positions[$k][1]})}
# Full feature showcase on the initial character.
$d=$dossiers.lira
$pg=El $d 'page' @{name='Экспедиция';layoutMode='custom'}
$inventory=ListPanel $pg 'Снаряжение' @('Компас эфирных течений','Журнал наблюдений','Плащ с медным знаком','Запасной резонатор')
$inventory.SetAttribute('gridX','0');$inventory.SetAttribute('gridY','0')
$log=TextPanel $pg 'План экспедиции' "## Цель`nВосстановить сеть маяков.`n`n1. Найти архивный ключ.`n2. Проверить резонаторы.`n3. Добраться до седьмого маяка.`n`n**Приоритет:** безопасность команды." 6 245
$log.SetAttribute('gridX','6');$log.SetAttribute('gridY','0')
$tb=TablePanel $pg 'Готовность корабля' @('Узел','Ответственный','Готово') @(@('Двигатель','Мира','Да'),@('Карты','Эрон','Да'),@('Астрономический расчёт','Ная','Да'),@('Запасной резонатор','Лира','Нет'))
$tb.SetAttribute('gridX','0');$tb.SetAttribute('gridY','7')
$pg=El $d 'page' @{name='Знания и тайны'}
[void](TextPanel $pg 'Объективная информация' 'Маяки соединены общей резонансной сетью. Угасание вызвано повреждением седьмого узла, а не проклятием.')
[void](TextPanel $pg 'Секреты персонажа' 'Лира слышит резонанс маяков. Эрон скрывает копию запретной карты.')
[void](TextPanel $pg 'Ошибочные представления' 'Орвен полагает, что тайна удержит острова вместе. Лира сначала винит только Совет.')
[void](TablePanel $pg 'Осведомлённость персонажей' @('Персонаж','Что знает','Во что верит','Источник / период') @(@('Лира','Маяки звучат','Сеть можно восстановить','После экспедиции'),@('Эрон','Запретная карта','Совет скрыл правду','До экспедиции'),@('Орвен','Дефект резонатора','Тайна защитит мир','До экспедиции')))
# Gallery shared assets: original schematic emblems generated with the same graphic tool.
$gallery=El ($d.SelectSingleNode('page[@name="Внешность"]')) 'panel' @{type='images';name='Галерея команды';span=12;height=310;galleryLayout='strip'}
foreach($id in @('mira','kael','naya')){[void](El $gallery 'image' @{asset=('portrait-'+$id);caption=$characters[$id].SelectSingleNode('name').InnerText})}
# Two versions of the main character.
foreach($v in @(@('До экспедиции','period','2024-06-01','21','Ученица лоцмана','Начинает самостоятельную навигацию.'),@('Альтернативный путь','alternate','2026-07-15','23','Капитан Совета','Осталась на службе Совета и не отправилась в экспедицию.'))){
 $ver=El $characters.lira 'version' @{id=([guid]::NewGuid().ToString('N'));name=$v[0];kind=$v[1];date=$v[2]}
 $copy=$d.CloneNode($true);[void]$ver.AppendChild($copy);$copy.SelectSingleNode('.//attribute[@legacy="age"]').InnerText=$v[3];$copy.SelectSingleNode('.//attribute[@legacy="role"]').InnerText=$v[4];$copy.SelectSingleNode('summary').InnerText=$v[5]
 foreach($link in @($copy.SelectNodes('.//link'))){[void]$link.ParentNode.RemoveChild($link)}
}
# Reusable template with all seven panel types (empty starter fields).
$t=El $root 'template' @{name='Путешественник'}
$td=El $t 'dossier' @{layout='standard';unified='1'};$tp=El $td 'page' @{name='Обзор'}
[void](AttrPanel $tp 'Основные сведения' ([ordered]@{'Имя'='';'Роль в сюжете'='';'Дата рождения'='';'Раса / вид'='';'Род занятий'=''}) 6 260)
[void](El $tp 'panel' @{type='images';name='Портрет';portrait='1';span=6;height=260})
[void](TextPanel $tp 'Описание' '' 12 220)
$tp=El $td 'page' @{name='Навыки и связи'};[void](El $tp 'panel' @{type='links';name='Связи';span=6;height=200});[void](El $tp 'panel' @{type='list';name='Снаряжение';span=6;height=200});$st=El $tp 'panel' @{type='stats';name='Показатели';span=12;height=200};[void](El $st 'metric' @{name='Мастерство';max='100';unit='балл'} '0');[void](TablePanel $tp 'План' @('Задача','Статус') @())
# Shared world modules.
$epoch=([datetime]'2026-04-01'-[datetime]'0001-01-01').Days-(411*360+[math]::Floor(411/4))
$cal=@{id='islands';name='Летоисчисление Маяков';months=@('Пробуждение','Ветер','Прилив','Свет','Плавание','Туман','Звёзды','Жатва','Покой','Листопад','Шторм','Молчание')|ForEach-Object {@{name=$_;days=30}};weekdays=@('Луч','Волна','Камень','Парус','Звезда','Отдых');leapEvery=4;leapMonth=12;epoch=[int]$epoch;era='ЭМ';holidays=@(@{id='h1';name='День Первого Маяка';month=1;day=1},@{id='h2';name='Ночь Звёзд';month=7;day=15},@{id='h3';name='Праздник навигаторов';month=4;day=10});seasons=@(@{id='s1';name='Весна';month=1;day=1},@{id='s2';name='Лето';month=4;day=1},@{id='s3';name='Осень';month=7;day=1},@{id='s4';name='Зима';month=10;day=1})}
function Event($id,$name,$cal,$start,$end,$track,$desc,$people,$causes,$x,$y){@{id=$id;name=$name;calendar=$cal;start=$start;end=$end;track=$track;description=$desc;people=@($people);causes=@($causes);x=$x;y=$y}}
$events=@(
 (Event 'e1' 'Катастрофа северного маяка' 'gregorian' '2018-11' '' 'Предыстория' 'Гибель отца Лиры; Совет закрывает архив.' @('lira','eron','selena','orven') @() 40 40),
 (Event 'e2' 'Запрет архивных карт' 'gregorian' '2019-02-14' '' 'Политика' 'Орвен вводит контроль над картами и исследовательскими лицензиями.' @('orven','eron') @('e1') 300 40),
 (Event 'e3' 'Аномальный сигнал' 'gregorian' '2026-04-02' '' 'Исследование' 'Ная фиксирует повторяющийся резонанс в обсерватории.' @('naya','mira') @('e1') 40 230),
 (Event 'e4' 'Сбор команды в Эймаре' 'islands' '412-01-05' '' 'Экспедиция' 'Лира, Мира и Каэль объединяются с Наей и Тареном.' @('lira','mira','kael','naya','taren') @('e3') 300 230),
 (Event 'e5' 'Похищение архивного ключа' 'islands' '412-01-11' '' 'Политика' 'Эрон передаёт Лире копию ключа; Совет объявляет розыск.' @('lira','eron','orven') @('e2','e4') 560 40),
 (Event 'e6' 'Поход в туман' 'islands' '412-02-01' '412-02-12' 'Экспедиция' 'Корабль проходит опасные эфирные течения. Команда учится доверять друг другу.' @('lira','kael','mira','naya','taren') @('e4','e5') 560 230),
 (Event 'e7' 'Открытие седьмого узла' 'islands' '412-02-14' '' 'Исследование' 'Ная и Мира обнаруживают повреждённый резонатор.' @('lira','mira','naya') @('e6') 820 230),
 (Event 'e8' 'Переговоры с Советом' 'gregorian' '2026-06-01' '2026-06-03' 'Политика' 'Тарен добивается открытого обсуждения сети.' @('lira','taren','orven','eron') @('e7') 820 40),
 (Event 'e9' 'Перезапуск маяков' 'gregorian' '2026-07-15' '' 'Экспедиция' 'Команда восстанавливает резонанс и открывает безопасный проход.' @('lira','mira','kael','naya','taren','eron','selena','orven') @('e7','e8') 1080 230),
 (Event 'e10' 'Новая экспедиция' 'gregorian' '' '' 'Экспедиция' 'Будущий сюжетный крючок, дата пока не установлена.' @('lira','kael') @('e9') 1080 420)
)
function Node($id,$name,$desc,$person,$x,$y,$color){@{id=$id;name=$name;description=$desc;person=$person;x=$x;y=$y;color=$color}}
function Edge($id,$from,$to,$label){@{id=$id;from=$from;to=$to;label=$label}}
$systems=@(
 @{id='council';name='Совет островов — структура власти';nodes=@((Node 'n1' 'Совет островов' 'Высший коллегиальный орган' 'orven' 310 30 '#cf946b'),(Node 'n2' 'Маячная служба' 'Контроль сети маяков' '' 70 180 '#63b5ff'),(Node 'n3' 'Архивная палата' 'Карты и исторические документы' 'eron' 310 180 '#b69cff'),(Node 'n4' 'Дипломатическая миссия' 'Переговоры островов' 'taren' 550 180 '#49db98'),(Node 'n5' 'Экспедиция Лиры' 'Независимая команда' 'lira' 70 340 '#ffdb73'));edges=@((Edge 'r1' 'n1' 'n2' 'Контроль'),(Edge 'r2' 'n1' 'n3' 'Подчинение'),(Edge 'r3' 'n1' 'n4' 'Мандат'),(Edge 'r4' 'n2' 'n5' 'Спорная лицензия'),(Edge 'r5' 'n3' 'n5' 'Карты'))},
 @{id='magic';name='Эфирная магия — резонансная сеть';nodes=@((Node 'm1' 'Эфирный поток' 'Природная энергия' '' 300 30 '#63b5ff'),(Node 'm2' 'Резонатор' 'Преобразует поток' 'mira' 100 180 '#cf946b'),(Node 'm3' 'Навигатор' 'Чувствует направление' 'lira' 500 180 '#b69cff'),(Node 'm4' 'Маяки' 'Передают сигнал' '' 300 330 '#ffdb73'),(Node 'm5' 'Безопасный путь' 'Стабильный маршрут' 'kael' 300 480 '#49db98'));edges=@((Edge 'm-r1' 'm1' 'm2' 'Питание'),(Edge 'm-r2' 'm1' 'm3' 'Чувство'),(Edge 'm-r3' 'm2' 'm4' 'Резонанс'),(Edge 'm-r4' 'm3' 'm4' 'Настройка'),(Edge 'm-r5' 'm4' 'm5' 'Сигнал'))}
)
$arcs=@(
 @{id='a1';person='lira';name='Лира — от недоверия к лидерству';fields=@('Доверие','Мастерство','Роль в сюжете','Главная цель');points=@(@{event='e1';notes='Трагедия формирует недоверие к Совету.';values=@{'Доверие'='10';'Мастерство'='25';'Роль в сюжете'='Ученица'}},@{event='e4';notes='Собирает команду, но пока боится делегировать.';values=@{'Доверие'='30';'Мастерство'='68';'Роль в сюжете'='Лоцман'}},@{event='e6';notes='**Перелом:** доверяет Мире ремонт, а Каэлю управление кораблём.';values=@{'Доверие'='65';'Мастерство'='82'}},@{event='e9';notes='Выбирает открытость и совместную ответственность.';values=@{'Доверие'='90';'Мастерство'='95';'Роль в сюжете'='Руководитель экспедиции';'Главная цель'='Создать открытую сеть маяков'}})},
 @{id='a2';person='mira';name='Мира — рост изобретателя';fields=@('Мастерство','Доверие');points=@(@{event='e3';notes='Первый удачный прибор.';values=@{'Мастерство'='50';'Доверие'='45'}},@{event='e6';notes='Ремонтирует двигатель прямо в тумане.';values=@{'Мастерство'='80';'Доверие'='70'}},@{event='e9';notes='Запуск резонатора.';values=@{'Мастерство'='96';'Доверие'='90'}})},
 @{id='a3';person='orven';name='Орвен — контроль и компромисс';fields=@('Доверие','Главная цель');points=@(@{event='e2';notes='Вводит запрет.';values=@{'Доверие'='10';'Главная цель'='Централизация'}},@{event='e8';notes='Соглашается на открытые переговоры.';values=@{'Доверие'='45'}},@{event='e9';notes='Признаёт право островов на независимые исследования.';values=@{'Доверие'='65';'Главная цель'='Сотрудничество островов'}})}
)
$timelinePages=@(@{id='main';name='Основной сюжет';tracks=@('Исследование','Экспедиция','Политика')},@{id='history';name='История мира';tracks=@('Предыстория','Политика')})
foreach($e in $events){$e['timelinePage']=if($e.id -in @('e1','e2')){'history'}else{'main'}}
# Generate original raster atlases and map objects, without touching an existing project.
$mapTemp=Join-Path ([IO.Path]::GetTempPath()) ('worldbook-demo-maps-'+[guid]::NewGuid().ToString('N')+'.json')
try{
 & node (Join-Path $PSScriptRoot 'Webbook/create-demo-maps.cjs') $mapTemp
 if($LASTEXITCODE -ne 0){throw 'Demo atlas generation failed'}
 $maps=@((Get-Content -LiteralPath $mapTemp -Raw -Encoding UTF8 | ConvertFrom-Json))
}finally{if(Test-Path -LiteralPath $mapTemp){Remove-Item -LiteralPath $mapTemp}}
$manuscriptTemp=Join-Path ([IO.Path]::GetTempPath()) ('worldbook-demo-manuscripts-'+[guid]::NewGuid().ToString('N')+'.json')
try{
 & node (Join-Path $PSScriptRoot 'Webbook/create-demo-manuscripts.cjs') $manuscriptTemp
 if($LASTEXITCODE -ne 0){throw 'Demo manuscript generation failed'}
 $manuscripts=@((Get-Content -LiteralPath $manuscriptTemp -Raw -Encoding UTF8 | ConvertFrom-Json))
}finally{if(Test-Path -LiteralPath $manuscriptTemp){Remove-Item -LiteralPath $manuscriptTemp}}
$world=@{calendars=@($cal);events=$events;systems=$systems;arcs=$arcs;timelinePages=$timelinePages;maps=$maps;manuscripts=$manuscripts}|ConvertTo-Json -Depth 20 -Compress
[void](El $root 'worldModules' @{version='1'} $world)
# Validate references and required structures before publishing.
if($chars.ChildNodes.Count -ne 8){throw 'Character count'}
foreach($l in $doc.SelectNodes('//link')){if(!$characters.ContainsKey($l.GetAttribute('target'))){throw 'Broken relationship'}}
foreach($e in $events){foreach($personId in $e.people){if(!$characters.ContainsKey($personId)){throw 'Broken participant'}};foreach($cause in $e.causes){if($cause -notin $events.id){throw 'Broken cause'}}}
foreach($a in $arcs){foreach($pt in $a.points){if($pt.event -notin $events.id){throw 'Broken arc'}}}
$settings=New-Object Xml.XmlWriterSettings;$settings.Encoding=New-Object Text.UTF8Encoding($false);$settings.Indent=$true
$writer=[Xml.XmlWriter]::Create($path,$settings);try{$doc.Save($writer)}finally{$writer.Dispose()}
Write-Host "Created $path ($($chars.ChildNodes.Count) characters, $($events.Count) events, $($systems.Count) systems, $($arcs.Count) arcs)."
