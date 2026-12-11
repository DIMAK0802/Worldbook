using System;
using System.IO;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;
using System.Xml.Linq;

namespace Worldbook {
    partial class ProfileEditor {
        static readonly string[] Kinds={"text","attributes","list","stats","images","table","links"};
        static readonly string[] KindNames={"Текст","Атрибуты","Список","Показатели","Галерея","Таблица","Связи"};
        static readonly string[] Attributes=("Полное имя|Фамилия|Имя при рождении|Отчество|Прозвище|Титул|Дата рождения|Место рождения|Родной город|Страна|Национальность|Гражданство|Родной язык|Другие языки|Место жительства|Семейное положение|Родители|Братья и сёстры|Дети|Опекун|Наставник|Ближайший друг|Соперник|Партнёр|Питомец|Рост|Телосложение|Вес|Цвет глаз|Форма глаз|Цвет волос|Причёска|Длина волос|Цвет кожи|Форма лица|Осанка|Походка|Голос|Тембр|Акцент|Жесты|Мимика|Шрам|Родимое пятно|Татуировки|Пирсинг|Стиль одежды|Украшения|Ведущая рука|Очки|Образование|Учебное заведение|Специальность|Профессия|Должность|Место работы|Источник дохода|Социальное положение|Репутация|Организация|Стаж|Инструменты|Таланты|Навыки|Слабые стороны|Увлечения|Любимая музыка|Любимая книга|Любимая еда|Любимый цвет|Привычки|Распорядок дня|Манера речи|Любимая фраза|Тип юмора|Архетип|Темперамент|MBTI|Эннеаграмма|Ценности|Убеждения|Религия|Политические взгляды|Главная цель|Мечта|Мотивация|Страх|Тайна|Внутренний конфликт|Внешний конфликт|Уязвимость|Чувство вины|Отношение к риску|Границы|Принципы|Самооценка|Роль в сюжете|Первое появление|Переломное событие|Личная ставка|Финальный выбор|Раса|Вид|Магическая школа|Способности|Ограничения силы|Стоимость магии|Снаряжение|Оружие|Боевой стиль|Фракция|Звание|Символ|Наследие").Split('|');
        internal static void VerifyUpdate(){
            InlineDialog.Verify();
            var legacy=new XElement("character",new XAttribute("id","legacy"),new XElement("name","Имя"),new XElement("bio","Старая история"),
                new XElement("dossier",new XAttribute("layout","custom"),new XAttribute("folder","Семья"),new XElement("aliases","Псевдоним"),new XElement("summary","Описание"),
                    new XElement("page",new XAttribute("name","Моя страница"))));
            var unified=ProfileData.Prepare(legacy);
            if(unified.Descendants("attribute").Count(x=>x.Attr("meta")=="aliases")!=1||
                unified.Descendants("attribute").Count(x=>x.Attr("meta")=="folder")!=1||
                unified.Descendants("panel").Count(x=>x.Attr("meta")=="summary")!=1||
                unified.Descendants("panel").Count(x=>x.Attr("portrait")=="1")!=1||
                unified.Descendants("panel").Single(x=>x.Attr("legacy")=="bio").ChildValue("body")!="Старая история"||
                unified.ChildValue("aliases")!="Псевдоним"||unified.ChildValue("summary")!="Описание"||unified.Attr("folder")!="Семья")
                throw new InvalidDataException("Проверка объединения карточки и анкеты не прошла.");
            legacy.Element("dossier").ReplaceWith(new XElement(unified));
            if(!XNode.DeepEquals(unified,ProfileData.Prepare(legacy)))throw new InvalidDataException("Повторное объединение досье изменило данные.");
            bool previousTheme=Design.Dark;
            try{
                foreach(bool dark in new[]{false,true}){
                    Design.Dark=dark;
                    using(var selector=new ThemeSelect{Width=180}){
                        selector.Items.AddRange(new[]{"Обзор","Биография"});
                        selector.SelectedIndex=1;
                        if(selector.Text!="Биография"||selector.SelectedIndex!=1)throw new InvalidDataException("Проверка переключателя не прошла.");
                        using(var bitmap=new Bitmap(selector.Width,selector.Height)){
                            selector.DrawToBitmap(bitmap,selector.ClientRectangle);
                            if(bitmap.GetPixel(selector.Width-18,5).ToArgb()!=Design.Surface.ToArgb())throw new InvalidDataException("Проверка цвета переключателя не прошла.");
                        }
                    }
                    using(var editable=new ThemeSelect(true)){
                        editable.Items.Add("Папка");
                        editable.SelectedIndex=0;
                        if(editable.Text!="Папка")throw new InvalidDataException("Проверка выбора папки не прошла.");
                    }
                }
            }finally{Design.Dark=previousTheme;}
            string file=Path.Combine(Path.GetTempPath(),Guid.NewGuid().ToString("N")+".worldbook");
            try {
                var old=Book.Create(file);
                var character=new XElement("character",new XAttribute("id","test"),new XElement("name","Герой"),new XElement("bio","Прежняя биография"));
                character.Add(new XElement("dossier",new XElement("page",new XAttribute("name","Обзор"),
                    new XElement("panel",new XAttribute("type","text"),new XAttribute("name","Личная панель"),new XElement("body","Старое содержимое")))));
                old.Data.Root.Element("characters").Add(character);old.Commit(old.Data);
                var book=Book.Open(file);var entry=book.Data.Descendants("character").Single();
                using(var dialog=new ProfileEditor(entry,new[]{entry},new string[0])){
                    if(dialog.Data.Elements("page").Count()!=5||
                        dialog.Data.Descendants("panel").Single(x=>x.Attr("legacy")=="bio").ChildValue("body")!="Прежняя биография"||
                        dialog.Data.Descendants("panel").Single(x=>x.Attr("name")=="Личная панель").ChildValue("body")!="Старое содержимое"||
                        dialog.Data.Descendants("attribute").Count()<25)
                        throw new InvalidDataException("Проверка готового досье и переноса данных не прошла.");
                    int originalCount=dialog.Data.Descendants("panel").Count();
                    var page=dialog.Page;
                    int originalPageCount=page.Elements("panel").Count();
                    foreach(var kind in Kinds){
                        var panel=new XElement("panel",new XAttribute("type",kind),new XAttribute("name",kind));
                        if(kind=="table")panel.Add(new XElement("column","Год"),new XElement("row",new XElement("cell","1992")));
                        if(kind=="text")panel.Add(new XElement("body","Личная запись"));
                        page.Add(panel);
                    }
                    dialog.Render();
                    if(dialog.canvas.Controls.Count!=originalPageCount+Kinds.Length)throw new InvalidDataException("Проверка панелей не прошла.");
                    dialog.Data.SetElementValue("aliases","Псевдоним");entry.Elements("dossier").Remove();entry.Add(new XElement(dialog.Data));
                    if(entry.Descendants("panel").Count()!=originalCount+Kinds.Length||ProfileData.Prepare(entry).Descendants("panel").Count()!=originalCount+Kinds.Length)
                        throw new InvalidDataException("Проверка повторного открытия досье не прошла.");
                    var template=ProfileData.Structure(dialog.Data);
                    if(template.Descendants("body").Any()||template.Element("aliases")!=null||template.Descendants("column").Count()!=1)
                        throw new InvalidDataException("Проверка шаблона не прошла.");
                }
                book.Commit(book.Data);
                var saved=Book.Open(file).Data.Descendants("character").Single();
                if(saved.ChildValue("bio")!="Прежняя биография"||saved.Element("dossier").ChildValue("aliases")!="Псевдоним"||saved.Descendants("panel").Count()<7)
                    throw new InvalidDataException("Проверка сохранения досье не прошла.");
            }finally{if(File.Exists(file))File.Delete(file);}
        }
        void AddPanel(){
            int i=Choose(this,"Тип панели",KindNames);if(i<0)return;
            var panel=new XElement("panel",new XAttribute("type",Kinds[i]),new XAttribute("name",KindNames[i]));
            if(Kinds[i]=="table")panel.Add(new XElement("column","Название"),new XElement("column","Описание"));
            Page.Add(panel);Render();canvasViewport.Reveal(canvas.Controls[canvas.Controls.Count-1]);
        }
        static int Dimension(XElement p,string key,int initial,int min,int max){int n;return Int32.TryParse(p.Attr(key),out n)?Math.Min(max,Math.Max(min,n)):initial;}
        void Render(){
            canvas.SuspendLayout();
            try{
                while(canvas.Controls.Count>0)canvas.Controls[0].Dispose();
                foreach(var panel in Page.Elements("panel"))canvas.Controls.Add(PanelCard(panel));
                if(canvas.Controls.Count==0)canvas.Controls.Add(new Label{AutoSize=true,Margin=new Padding(16),Text="Добавьте первую панель на страницу."});
            }finally{ResizeDefaultCards();Design.Apply(canvas);canvas.ResumeLayout();canvasViewport.RefreshLayout();}
        }
        void ResizeDefaultCards(){
            ResizeDefaultCards(canvas);
        }
        void ResizeDefaultCards(FlowLayoutPanel pageCanvas){
            int available=pageCanvas.Width;
            if(available<245)return;
            int columns=Math.Max(1,available/350);
            int width=Math.Min(470,Math.Max(245,available/columns-14));
            foreach(Control card in pageCanvas.Controls){
                var panel=card.Tag as XElement;
                if(panel!=null)card.Width=panel.Attribute("width")==null?width:Math.Min(available-14,Dimension(panel,"width",342,245,700));
            }
        }
        Control PanelCard(XElement p){
            var card=new RoundedPanel{Width=Dimension(p,"width",342,245,700),Height=Dimension(p,"height",236,155,650),
                Padding=new Padding(14,10,14,10),Margin=new Padding(7),BackColor=Design.Surface,AllowDrop=true,Tag=p};
            var head=new Panel{Dock=DockStyle.Top,Height=36,BackColor=Design.Surface};
            var title=new Label{Dock=DockStyle.Fill,Text=p.Attr("name"),AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft,Cursor=Cursors.SizeAll,ForeColor=Design.Accent,Font=new Font("Segoe UI Semibold",11)};
            var menu=new ActionButton(false){Dock=DockStyle.Right,AutoSize=false,Width=35,Text="⋯",TabAppearance=true,AccessibleName="Параметры панели"};
            var options=new ContextMenuStrip();menu.Disposed+=delegate{options.Dispose();};
            options.Items.Add("Переименовать",null,delegate{var n=Ask(this,"Название панели","Название",p.Attr("name"));if(n!=null){p.SetAttributeValue("name",n);title.Text=n;}});
            options.Items.Add("Передвинуть раньше",null,delegate{var prev=p.ElementsBeforeSelf("panel").LastOrDefault();if(prev!=null){p.Remove();prev.AddBeforeSelf(p);Render();}});
            options.Items.Add("Передвинуть позже",null,delegate{var next=p.ElementsAfterSelf("panel").FirstOrDefault();if(next!=null){p.Remove();next.AddAfterSelf(p);Render();}});
            options.Items.Add("Удалить панель",null,delegate{if(Confirm("Удалить эту панель?")){p.Remove();Render();}});
            menu.Click+=delegate{Design.ApplyMenu(options);options.Show(menu,0,menu.Height);};
            Point start=Point.Empty;
            title.MouseDown+=delegate(object s,MouseEventArgs e){start=e.Location;};
            title.MouseMove+=delegate(object s,MouseEventArgs e){if(e.Button==MouseButtons.Left && (Math.Abs(e.X-start.X)+Math.Abs(e.Y-start.Y)>8))title.DoDragDrop(p,DragDropEffects.Move);};
            card.DragEnter+=delegate(object s,DragEventArgs e){if(e.Data.GetDataPresent(typeof(XElement)))e.Effect=DragDropEffects.Move;};
            card.DragDrop+=delegate(object s,DragEventArgs e){var other=e.Data.GetData(typeof(XElement)) as XElement;if(other!=null&&other!=p&&other.Parent==p.Parent){other.Remove();p.AddBeforeSelf(other);Render();}};
            var grip=new Label{Dock=DockStyle.Bottom,Height=17,Text="◢",ForeColor=Design.Muted,TextAlign=ContentAlignment.BottomRight,Cursor=Cursors.SizeNWSE};
            Size original=Size.Empty;Point origin=Point.Empty;
            grip.MouseDown+=delegate(object s,MouseEventArgs e){if(e.Button==MouseButtons.Left){origin=Cursor.Position;original=card.Size;grip.Capture=true;}};
            grip.MouseMove+=delegate{if(!grip.Capture)return;card.Size=new Size(Math.Min(700,Math.Max(245,original.Width+Cursor.Position.X-origin.X)),Math.Min(650,Math.Max(155,original.Height+Cursor.Position.Y-origin.Y)));canvasViewport.RefreshLayout();};
            grip.MouseUp+=delegate{grip.Capture=false;p.SetAttributeValue("width",card.Width);p.SetAttributeValue("height",card.Height);};
            head.Controls.Add(title);head.Controls.Add(menu);
            var body=new Panel{Dock=DockStyle.Fill,BackColor=Design.Surface};card.Controls.Add(body);card.Controls.Add(grip);card.Controls.Add(head);
            switch(p.Attr("type")){
                case "text":
                    string meta=p.Attr("meta");
                    var text=new NoteBox{Dock=DockStyle.Fill,BorderStyle=BorderStyle.None,ForeColor=Design.Ink,BackColor=Design.Field,MaxLength=0,Text=meta=="summary"?Data.ChildValue(meta):p.ChildValue("body")};
                    var fieldWrap=new RoundedPanel(true){Dock=DockStyle.Fill,Padding=new Padding(10,9,8,8)};
                    text.Enter+=delegate{text.BackColor=Design.Focus;fieldWrap.Invalidate();};
                    text.Leave+=delegate{text.BackColor=Design.Field;fieldWrap.Invalidate();};
                    text.TextChanged+=delegate{if(meta=="summary")Data.SetElementValue(meta,text.Text);else p.SetElementValue("body",text.Text);};
                    fieldWrap.Controls.Add(text);fieldWrap.Controls.Add(text.Bar);body.Controls.Add(fieldWrap);break;
                case "images": Gallery(body,p);break;
                case "links": Links(body,p);break;
                case "attributes": AttributePanel(body,p);break;
                default: GridPanel(body,p);break;
            }
            return card;
        }
        FlowLayoutPanel BottomBar(Panel body){
            var bar=new FlowLayoutPanel{Dock=DockStyle.Bottom,AutoSize=true,WrapContents=true};body.Controls.Add(bar);return bar;
        }
        string AttributeName(){
            int n=Choose(this,"Атрибут",new[]{"Свой атрибут…"}.Concat(Attributes).ToArray());
            return n<0?null:n>0?Attributes[n-1]:Ask(this,"Свой атрибут","Название","");
        }
        void AttributePanel(Panel body,XElement panel){
            var viewport=new SheetViewport{Dock=DockStyle.Fill,BackColor=Design.Surface};
            var rows=new TableLayoutPanel{ColumnCount=3,AutoSize=true,BackColor=Design.Surface,Padding=new Padding(0,3,3,3)};
            rows.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,43));
            rows.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,57));
            rows.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,34));
            body.Controls.Add(viewport);
            foreach(var field in panel.Elements("attribute")){
                int row=rows.RowCount++;
                rows.RowStyles.Add(new RowStyle(SizeType.Absolute,36));
                var label=new Label{Text=field.Attr("name"),Dock=DockStyle.Fill,AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft,ForeColor=Design.Muted,Tag="muted",Margin=new Padding(1,0,5,4),UseMnemonic=false};
                var wrap=new RoundedPanel(true){Dock=DockStyle.Fill,Padding=new Padding(9,6,6,3),Margin=new Padding(0,2,4,4)};
                string meta=field.Attr("meta");
                Control input;
                if(meta=="folder"){
                    var select=new ThemeSelect(true){Dock=DockStyle.Fill,Text=Data.Attr("folder"),AccessibleName=label.Text};
                    select.Items.AddRange(folderChoices);select.TextChanged+=delegate{Data.SetAttributeValue("folder",select.Text.Trim());};
                    wrap.Padding=Padding.Empty;input=select;
                }else{
                    var box=new TextBox{Dock=DockStyle.Fill,BorderStyle=BorderStyle.None,BackColor=Design.Canvas,ForeColor=Design.Ink,Text=meta=="aliases"?Data.ChildValue(meta):field.Value,AccessibleName=label.Text};
                    box.TextChanged+=delegate{if(meta=="aliases")Data.SetElementValue(meta,box.Text);else field.Value=box.Text;};
                    box.Enter+=delegate{box.BackColor=Design.Focus;wrap.Invalidate();viewport.Reveal(box);};
                    box.Leave+=delegate{box.BackColor=Design.Field;wrap.Invalidate();};
                    input=box;
                }
                wrap.Controls.Add(input);
                var edit=new ActionButton(false){Text="⋯",AutoSize=false,Dock=DockStyle.Fill,Margin=new Padding(0,2,0,4),TabAppearance=true,AccessibleName="Параметры поля "+label.Text};
                var menu=new ContextMenuStrip();
                edit.Disposed+=delegate{menu.Dispose();};
                menu.Items.Add("Переименовать",null,delegate{
                    var name=Ask(this,"Название поля","Название",field.Attr("name"));
                    if(name!=null){field.SetAttributeValue("name",name);label.Text=input.AccessibleName=name;}
                });
                menu.Items.Add("Удалить",null,delegate{if(Confirm("Удалить поле «"+field.Attr("name")+"»?")){field.Remove();Render();}});
                edit.Click+=delegate{Design.ApplyMenu(menu);menu.Show(edit,0,edit.Height);};
                rows.Controls.Add(label,0,row);rows.Controls.Add(wrap,1,row);rows.Controls.Add(edit,2,row);
            }
            viewport.SetSheet(rows);
            var tools=BottomBar(body);
            tools.Controls.Add(Act("+ Поле",delegate{
                string name=AttributeName();if(name==null)return;
                panel.Add(new XElement("attribute",new XAttribute("name",name)));Render();
            }));
        }
        void Gallery(Panel body,XElement p){
            var gallery=new FlowLayoutPanel{WrapContents=true};var galleryViewport=new SheetViewport{Dock=DockStyle.Fill};body.Controls.Add(galleryViewport);
            Action addPhoto=delegate{
                PickImages(true,delegate(string file,string bytes){p.Add(new XElement("image",new XAttribute("caption",Path.GetFileNameWithoutExtension(file)),bytes));});Render();
            };
            if(p.Attr("portrait")=="1"){
                var tools=BottomBar(body);
                tools.Controls.Add(Act("Портрет",delegate{PickImages(false,delegate(string file,string bytes){Data.SetElementValue("portrait",bytes);});Render();}));
                if(Data.ChildValue("portrait").Length>0){
                    tools.Controls.Add(Act("Снять",delegate{Data.Elements("portrait").Remove();Render();}));
                    if(!p.Elements("image").Any(x=>x.Value==Data.ChildValue("portrait"))){
                        var tile=new Panel{Size=new Size(125,143)};
                        var image=new PictureBox{Dock=DockStyle.Fill,SizeMode=PictureBoxSizeMode.Zoom};
                        ProfileData.SetPicture(image,Data.ChildValue("portrait"));image.Disposed+=delegate{if(image.Image!=null)image.Image.Dispose();};
                        tile.Controls.Add(image);tile.Controls.Add(new Label{Dock=DockStyle.Bottom,Height=24,Text="Портрет",ForeColor=Design.Muted,Tag="muted"});gallery.Controls.Add(tile);
                    }
                }
                if(p.Elements("image").Any())tools.Controls.Add(Act("+ Фото",addPhoto));
            }
            if(!p.Elements("image").Any()){
                var empty=new Panel{Size=new Size(255,90),Margin=new Padding(8)};
                var hint=new Label{Text="Портреты, эскизы и референсы",Dock=DockStyle.Top,Height=36,ForeColor=Design.Muted,Tag="muted"};
                var upload=Act("+ Добавить изображение",addPhoto);upload.Dock=DockStyle.Top;
                empty.Controls.Add(upload);empty.Controls.Add(hint);gallery.Controls.Add(empty);
            }else if(p.Attr("portrait")!="1"){
                var tools=BottomBar(body);tools.Controls.Add(Act("+ Фото",addPhoto));
            }
            foreach(var img in p.Elements("image")){
                var tile=new Panel{Size=new Size(110,94)};var pic=new PictureBox{Dock=DockStyle.Fill,Cursor=Cursors.Hand,SizeMode=PictureBoxSizeMode.Zoom};
                ProfileData.SetPicture(pic,img.Value);pic.Disposed+=delegate{if(pic.Image!=null)pic.Image.Dispose();};
                var caption=new Label{Dock=DockStyle.Bottom,Height=22,AutoEllipsis=true,Text=img.Attr("caption")};
                pic.Click+=delegate{
                    using(var view=new Panel()){
                        bool removed=false;
                        var large=new PictureBox{Dock=DockStyle.Fill,Image=pic.Image,SizeMode=PictureBoxSizeMode.Zoom};
                        var controls=new FlowLayoutPanel{Dock=DockStyle.Bottom,Height=46};
                        controls.Controls.Add(Act("Подпись",delegate{var n=Ask(view,"Подпись","Текст",caption.Text);if(n!=null){img.SetAttributeValue("caption",n);caption.Text=n;}}));
                        controls.Controls.Add(Act("Удалить",delegate{if(Confirm("Убрать это изображение из галереи?")){img.Remove();removed=true;InlineDialog.CancelActive(FindForm());}}));
                        view.Controls.Add(large);view.Controls.Add(controls);
                        InlineDialog.Show(this,caption.Text,view,850,650,new[]{DialogResult.OK},"Закрыть");
                        large.Image=null;if(removed)Render();
                    }
                };tile.Controls.Add(pic);tile.Controls.Add(caption);gallery.Controls.Add(tile);
            }
            galleryViewport.SetSheet(gallery);
        }
        void Links(Panel body,XElement p){
            var list=new ListBox{Dock=DockStyle.Fill,BackColor=Design.Canvas,ForeColor=Design.Ink};body.Controls.Add(list);
            var links=p.Elements("link").ToList();
            foreach(var link in links){var person=people.Find(x=>x.Attr("id")==link.Attr("target"));list.Items.Add((person==null?"Удалённый персонаж":person.ChildValue("name"))+"  ·  "+link.Value);}
            list.DoubleClick+=delegate{if(list.SelectedIndex>=0){Target=links[list.SelectedIndex].Attr("target");Finish(true);}};
            var tools=BottomBar(body);tools.Controls.Add(Act("+ Связь",delegate{
                if(people.Count==0){DesignMessage.Show(this,"Добавьте в проект ещё одного персонажа.");return;}
                int i=Choose(this,"Связать с персонажем",people.Select(x=>x.ChildValue("name")+" · "+x.ChildValue("role")).ToArray());if(i<0)return;
                string label=Ask(this,"Связь","Кем приходится персонажу?","Знакомый");if(label==null)return;
                p.Add(new XElement("link",new XAttribute("target",people[i].Attr("id")),label));Render();
            }));tools.Controls.Add(Act("Убрать",delegate{if(list.SelectedIndex>=0){links[list.SelectedIndex].Remove();Render();}}));
        }
        void GridPanel(Panel body,XElement p){
            string kind=p.Attr("type");
            bool table=kind=="table",metric=kind=="stats";
            string rowType=table?"row":metric?"metric":"item";
            var grid=new DataGridView{Dock=DockStyle.Fill,BackgroundColor=Design.Canvas,BorderStyle=BorderStyle.None,GridColor=Design.Line,
                AllowUserToAddRows=false,AllowUserToDeleteRows=false,RowHeadersVisible=false,AutoSizeColumnsMode=DataGridViewAutoSizeColumnsMode.Fill,
                EnableHeadersVisualStyles=false,EditMode=DataGridViewEditMode.EditOnEnter};
            grid.DefaultCellStyle.BackColor=Design.Surface;grid.DefaultCellStyle.ForeColor=Design.Ink;
            grid.ColumnHeadersDefaultCellStyle.BackColor=Design.Canvas;grid.ColumnHeadersDefaultCellStyle.ForeColor=Design.Ink;
            body.Controls.Add(grid);
            string[] headings=table?p.Elements("column").Select(x=>x.Value).ToArray():metric?new[]{"Название","Значение"}:new[]{"Пункт списка"};
            for(int i=0;i<headings.Length;i++){int index=grid.Columns.Add("c"+i,headings[i]);grid.Columns[index].SortMode=DataGridViewColumnSortMode.NotSortable;}
            foreach(var row in p.Elements(rowType)){
                string[] cells=table?row.Elements("cell").Select(x=>x.Value).ToArray():metric?new[]{row.Attr("name"),row.Value}:new[]{row.Value};
                int n=grid.Rows.Add(cells);grid.Rows[n].Tag=row;
            }
            grid.CellValidating+=delegate(object sender,DataGridViewCellValidatingEventArgs e){
                decimal number;if(metric&&e.ColumnIndex==1&&!Decimal.TryParse(Convert.ToString(e.FormattedValue),out number)){
                    e.Cancel=true;grid.Rows[e.RowIndex].ErrorText="Введите число."; }
                else grid.Rows[e.RowIndex].ErrorText="";
            };
            grid.CellValueChanged+=delegate(object sender,DataGridViewCellEventArgs e){
                if(e.RowIndex<0||e.ColumnIndex<0)return;
                var r=grid.Rows[e.RowIndex];var item=r.Tag as XElement;if(item==null)return;
                string value=Convert.ToString(r.Cells[e.ColumnIndex].Value);
                if(table)item.Elements("cell").ElementAt(e.ColumnIndex).Value=value;
                else if(metric&&e.ColumnIndex==0)item.SetAttributeValue("name",value);
                else item.Value=value;
            };
            var tools=BottomBar(body);
            tools.Controls.Add(Act("+ Строка",delegate{
                var item=new XElement(rowType);
                if(table)foreach(string h in headings)item.Add(new XElement("cell"));
                if(metric){item.SetAttributeValue("name","Показатель");item.Value="0";}
                p.Add(item);Render();
            }));
            if(table)tools.Controls.Add(Act("+ Столбец",delegate{var n=Ask(this,"Столбец","Название","");if(n!=null){p.Add(new XElement("column",n));foreach(var r in p.Elements("row"))r.Add(new XElement("cell"));Render();}}));
            tools.Controls.Add(Act("Убрать",delegate{if(grid.CurrentRow!=null){((XElement)grid.CurrentRow.Tag).Remove();Render();}}));
        }
    }
}
