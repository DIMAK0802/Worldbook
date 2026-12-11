using System;
using System.IO;
using System.Drawing;
using System.Linq;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Xml.Linq;

namespace Worldbook {
    static class ProfileData {
        public static string Attr(this XElement x,string key){return x==null?"":(string)x.Attribute(key)??"";}
        public static string ChildValue(this XElement x,string key){return x==null?"":(string)x.Element(key)??"";}
        static XElement Page(string name,params XElement[] panels){
            return new XElement("page",new XAttribute("name",name),panels);
        }
        static XElement Panel(string kind,string name,int height,params object[] data){
            return new XElement("panel",new XAttribute("type",kind),new XAttribute("name",name),new XAttribute("height",height),data);
        }
        static XElement Field(string name,string legacy=null){
            var field=new XElement("attribute",new XAttribute("name",name));
            if(legacy!=null)field.SetAttributeValue("legacy",legacy);
            return field;
        }
        static XElement MetadataField(string name,string key){
            return new XElement("attribute",new XAttribute("name",name),new XAttribute("meta",key));
        }
        static XElement TextPanel(string name,string legacy=null){
            var panel=Panel("text",name,245);
            if(legacy!=null)panel.SetAttributeValue("legacy",legacy);
            return panel;
        }
        public static XElement Fresh(){
            var data=new XElement("dossier",new XAttribute("layout","standard"),
                Page("Обзор",
                    Panel("attributes","Основные сведения",410,Field("Имя","name"),Field("Прозвище / титул"),Field("Возраст","age"),Field("Раса / вид"),Field("Пол"),Field("Дата рождения"),Field("Роль в сюжете","role"),Field("Род занятий")),
                    Panel("images","Портрет и образы",410),
                    Panel("attributes","Происхождение и статус",340,Field("Место рождения"),Field("Место жительства"),Field("Гражданство"),Field("Языки"),Field("Социальное положение"),Field("Организация / фракция"))),
                Page("Внешность",
                    Panel("attributes","Физические особенности",390,Field("Рост"),Field("Телосложение"),Field("Цвет глаз"),Field("Цвет волос"),Field("Причёска"),Field("Цвет кожи"),Field("Особые приметы")),
                    TextPanel("Общее описание внешности","appearance"),TextPanel("Одежда и аксессуары"),TextPanel("Голос, манера речи и движения")),
                Page("Личность",
                    Panel("attributes","Черты характера",390,Field("Темперамент"),Field("Архетип"),Field("Ценности"),Field("Сильные стороны"),Field("Слабости"),Field("Привычки"),Field("Интересы")),
                    TextPanel("Характер и поведение","personality"),TextPanel("Цели и мотивация"),TextPanel("Страхи и внутренний конфликт")),
                Page("Биография",
                    TextPanel("История жизни","bio"),TextPanel("Ключевые события"),TextPanel("Развитие персонажа"),TextPanel("Заметки","notes")),
                Page("Связи и навыки",
                    Panel("links","Связи с персонажами",320),TextPanel("Семья и окружение"),
                    Panel("attributes","Навыки и возможности",360,Field("Образование"),Field("Профессия"),Field("Таланты"),Field("Способности"),Field("Ограничения")),
                    Panel("stats","Показатели",300,
                        new[]{"Сила","Ловкость","Выносливость","Интеллект","Харизма"}.Select(n=>new XElement("metric",new XAttribute("name",n),"0")))));
            EnsureUnified(data);return data;
        }
        static void EnsureUnified(XElement data){
            if(data.Attr("unified")=="1")return;
            var overview=data.Elements("page").FirstOrDefault(x=>x.Attr("name")=="Обзор")??data.Elements("page").FirstOrDefault();
            if(overview==null){overview=Page("Обзор");data.Add(overview);}
            var basic=overview.Elements("panel").FirstOrDefault(x=>x.Attr("type")=="attributes"&&x.Attr("name")=="Основные сведения");
            if(basic==null){basic=Panel("attributes","Основные сведения",410);overview.AddFirst(basic);}
            int added=0;
            if(!data.Descendants("attribute").Any(x=>x.Attr("legacy")=="name")){basic.AddFirst(Field("Имя","name"));added++;}
            if(!data.Descendants("attribute").Any(x=>x.Attr("meta")=="aliases")){basic.Add(MetadataField("Другие имена","aliases"));added++;}
            if(!data.Descendants("attribute").Any(x=>x.Attr("meta")=="folder")){basic.Add(MetadataField("Папка","folder"));added++;}
            int height; if(!Int32.TryParse(basic.Attr("height"),out height))height=410;
            basic.SetAttributeValue("height",Math.Min(650,height+added*36));
            if(!data.Descendants("panel").Any(x=>x.Attr("meta")=="summary")){
                var summary=TextPanel("Краткое описание");summary.SetAttributeValue("meta","summary");overview.Add(summary);
            }
            var gallery=overview.Elements("panel").FirstOrDefault(x=>x.Attr("type")=="images");
            if(gallery==null){gallery=Panel("images","Портрет и образы",410);overview.Add(gallery);}
            gallery.SetAttributeValue("portrait","1");
            data.SetAttributeValue("unified","1");
        }
        static void RestoreLegacyFields(XElement character,XElement data){
            var overview=data.Elements("page").First();
            var basic=overview.Elements("panel").FirstOrDefault(x=>x.Attr("name")=="Основные сведения"&&x.Attr("type")=="attributes");
            foreach(var key in new[]{"name","role","age"}){
                if(data.Descendants("attribute").Any(x=>x.Attr("legacy")==key)||String.IsNullOrEmpty(character.ChildValue(key)))continue;
                if(basic==null){basic=Panel("attributes","Основные сведения",270);overview.AddFirst(basic);}
                var field=Field(key=="name"?"Имя":key=="role"?"Роль в сюжете":"Возраст",key);
                field.Value=character.ChildValue(key);basic.Add(field);
            }
            foreach(var item in new[]{new[]{"appearance","Внешность","Общее описание внешности"},new[]{"personality","Личность","Характер и поведение"},new[]{"bio","Биография","История жизни"},new[]{"notes","Биография","Заметки"}}){
                if(data.Descendants("panel").Any(x=>x.Attr("legacy")==item[0])||String.IsNullOrEmpty(character.ChildValue(item[0])))continue;
                var page=data.Elements("page").FirstOrDefault(x=>x.Attr("name")==item[1]);
                if(page==null){page=Page(item[1]);data.Add(page);}
                var panel=TextPanel(item[2],item[0]);panel.SetElementValue("body",character.ChildValue(item[0]));page.Add(panel);
            }
        }
        public static XElement Prepare(XElement character){
            var saved=character.Element("dossier");
            if(saved!=null&&saved.Attr("layout").Length>0){
                var existing=new XElement(saved);
                bool migrating=existing.Attr("unified")!="1";
                bool hadName=existing.Descendants("attribute").Any(x=>x.Attr("legacy")=="name");
                EnsureUnified(existing);
                if(!hadName){var name=existing.Descendants("attribute").FirstOrDefault(x=>x.Attr("legacy")=="name");if(name!=null)name.Value=character.ChildValue("name");}
                if(!existing.Elements("page").Any())existing.Add(Page("Обзор"));
                if(migrating||!hadName)RestoreLegacyFields(character,existing);
                return existing;
            }
            var data=saved==null?new XElement("dossier"):new XElement(saved);
            foreach(var standardPage in Fresh().Elements("page")){
                var page=data.Elements("page").FirstOrDefault(x=>x.Attr("name")==standardPage.Attr("name"));
                if(page==null)data.Add(new XElement(standardPage));
                else foreach(var panel in standardPage.Elements("panel")){
                    // Existing custom cards keep their names, values and order.
                    if(!page.Elements("panel").Any(x=>x.Attr("name")==panel.Attr("name")))page.Add(new XElement(panel));
                }
            }
            data.SetAttributeValue("layout","standard");
            EnsureUnified(data);
            RestoreLegacyFields(character,data);
            CopyLegacyToProfile(character,data);
            return data;
        }
        public static void CopyLegacyToProfile(XElement character,XElement data){
            foreach(var item in data.Descendants().Where(x=>x.Attr("legacy").Length>0)){
                string value=character.ChildValue(item.Attr("legacy"));
                if(item.Name=="attribute")item.Value=value;
                else if(item.Name=="panel")item.SetElementValue("body",value);
            }
        }
        public static void CopyProfileToLegacy(XElement data,XElement character){
            foreach(var item in data.Descendants().Where(x=>x.Attr("legacy").Length>0)){
                string key=item.Attr("legacy");
                string value=item.Name=="attribute"?item.Value:item.ChildValue("body");
                if(key=="name")value=value.Trim();
                character.SetElementValue(key,value);
            }
        }
        public static XElement Structure(XElement source){
            var copy=new XElement(source);
            copy.SetAttributeValue("folder",null);
            copy.Elements().Where(x=>x.Name!="page").Remove();
            foreach(var p in copy.Descendants("panel")){
                foreach(var x in p.Elements().ToList()){
                    if(x.Name=="attribute")x.Value="";
                    else if(x.Name=="metric")x.Value="0";
                    else if(x.Name!="column")x.Remove();
                }
            }
            return copy;
        }
        public static Image Picture(string encoded){
            if(String.IsNullOrEmpty(encoded))return null;
            using(var stream=new MemoryStream(Convert.FromBase64String(encoded)))
            using(var source=Image.FromStream(stream))return new Bitmap(source);
        }
        public static void SetPicture(PictureBox box,string data){
            var old=box.Image;box.Image=Picture(data);if(old!=null)old.Dispose();
        }
        public static string ReadPicture(string path){
            var bytes=File.ReadAllBytes(path);
            using(var input=new MemoryStream(bytes))using(var img=Image.FromStream(input,true,true)){if(img.Width<1)throw new IOException("Некорректное изображение.");}
            return Convert.ToBase64String(bytes);
        }
    }
    partial class MainWindow {
        readonly ThemeSelect folder=new ThemeSelect{Dock=DockStyle.Fill};
        void InstallFolders(){
            var strip=new Panel{Dock=DockStyle.Top,Height=34};
            var plus=ButtonFor("+",delegate{
                string name=ProfileEditor.Ask(this,"Новая папка","Название","");
                if(name==null)return;
                try{
                    var next=new XDocument(book.Data);var root=next.Root;
                    if(!root.Elements("folder").Any(x=>x.Value==name)){root.Add(new XElement("folder",name));book.Commit(next);}
                    RefreshFolders(name);
                }catch(Exception ex){Error(ex);}
            },false);plus.Dock=DockStyle.Right;plus.AccessibleName="Создать папку";
            strip.Controls.Add(folder);strip.Controls.Add(plus);side.Controls.Add(strip,0,5);
            folder.AccessibleName="Папка персонажей";folder.SelectedIndexChanged+=delegate{if(!busy)RefreshList();};
        }
        IEnumerable<string> Folders(){return book.Data.Root.Elements("folder").Select(x=>x.Value)
            .Concat(Entries().Select(x=>x.Element("dossier").Attr("folder"))).Where(x=>x.Length>0).Distinct().OrderBy(x=>x);}
        void RefreshFolders(string selected){
            busy=true;folder.Items.Clear();folder.Items.Add("Все персонажи");
            foreach(string name in Folders())folder.Items.Add(name);
            folder.SelectedIndex=Math.Max(0,folder.Items.IndexOf(selected??""));busy=false;RefreshList();
        }
        void NewFromTemplate(){
            if(!LeaveEntry())return;
            var templates=book.Data.Root.Elements("template").ToList();XElement profile=ProfileData.Fresh();
            if(templates.Count>0){
                int pick=ProfileEditor.Choose(this,"Шаблон персонажа",new[]{"Стандартный"}.Concat(templates.Select(x=>x.Attr("name"))).ToArray());
                if(pick<0)return;if(pick>0){profile=new XElement(templates[pick-1].Element("dossier"));profile.SetAttributeValue("layout","custom");}
            }
            string name=ProfileEditor.Ask(this,"Новый персонаж","Имя персонажа","",160,"Создать");
            if(name==null)return;
            if(folder.SelectedIndex>0)profile.SetAttributeValue("folder",folder.Text);
            try{
                var next=new XDocument(book.Data);
                var character=new XElement("character",new XAttribute("id",Guid.NewGuid().ToString("N")),new XElement("name",name));
                ProfileData.CopyLegacyToProfile(character,profile);
                character.Add(profile);next.Root.Element("characters").Add(character);book.Commit(next);
                LoadEntry(character);RefreshList();
            }catch(Exception ex){Error(ex);}
        }
        ProfileEditor dossierView;
        Panel dossierHost;
        void EditDossier(XElement source){
            var dialog=new ProfileEditor(source,Entries(),Folders());dossierView=dialog;
            dossierHost.Controls.Add(dialog);dialog.Dock=DockStyle.Fill;dossierHost.BringToFront();dossierHost.Show();
            dialog.FocusPage();
            dialog.SaveRequested+=delegate{CommitDossier();};
            dialog.DeleteRequested+=delegate{DeleteEntry();};
            dialog.Completed+=delegate(bool save){
                if(save&&!CommitDossier())return;
                var target=Entries().FirstOrDefault(x=>x.Attr("id")==dialog.Target);
                if(target!=null){RefreshFolders(null);LoadEntry(target);RefreshList();return;}
                LoadEntry(Entries().Single(x=>x.Attr("id")==current));RefreshList();
            };
        }
        void CloseDossier(){
            if(dossierView!=null){dossierView.Dispose();dossierView=null;}
            if(dossierHost!=null)dossierHost.Hide();
        }
        bool CommitDossier(){
            var dialog=dossierView;if(dialog==null)return true;
            if(!dialog.ValidateChildren())return false;
            try{
                    var original=Entries().Single(x=>x.Attr("id")==current);
                    if(dialog.TemplateName==null&&XNode.DeepEquals(original.Element("dossier"),dialog.Data)){
                        dialog.MarkSaved();return true;
                    }
                    var next=new XDocument(book.Data);var c=next.Root.Element("characters").Elements().Single(x=>x.Attr("id")==current);
                    ProfileData.CopyProfileToLegacy(dialog.Data,c);
                    if(String.IsNullOrWhiteSpace(c.ChildValue("name"))){DesignMessage.Show(this,"Введите имя персонажа.");return false;}
                    c.Elements("dossier").Remove();c.Add(new XElement(dialog.Data));
                    if(dialog.TemplateName!=null)next.Root.Add(new XElement("template",new XAttribute("name",dialog.TemplateName),ProfileData.Structure(dialog.Data)));
                    bool changed=!XNode.DeepEquals(book.Data,next);
                    if(changed)book.Commit(next);
                    dialog.TemplateName=null;
                    title.Text=c.ChildValue("name");
                    if(changed)RefreshFolders(folder.SelectedIndex>0?dialog.Data.Attr("folder"):null);
                    dialog.MarkSaved();return true;
            }catch(Exception ex){Error(ex);return false;}
        }
    }
    partial class ProfileEditor:UserControl {
        public readonly XElement Data;
        public string TemplateName,Target;
        public event Action<bool> Completed;
        public event Action SaveRequested,DeleteRequested;
        void Finish(bool save){if(Completed!=null)Completed(save);}
        readonly List<XElement> people;
        sealed class PageView {
            public readonly FlowLayoutPanel Canvas=new FlowLayoutPanel{WrapContents=true,BackColor=Design.Canvas};
            public readonly SheetViewport Viewport=new SheetViewport{Dock=DockStyle.Fill,Visible=false};
        }
        FlowLayoutPanel canvas;
        SheetViewport canvasViewport;
        readonly Panel pageHost=new Panel{Dock=DockStyle.Fill};
        readonly Dictionary<XElement,PageView> cachedPages=new Dictionary<XElement,PageView>();
        XElement displayedPage;
        readonly FlowLayoutPanel pageTabs=new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true,Padding=new Padding(6,4,6,4),WrapContents=true};
        int selectedPage;
        readonly string[] folderChoices;
        readonly Label saveStatus=new Label{AutoSize=true,Tag="muted",Margin=new Padding(6,8,0,0)};
        public void FocusPage(){if(pageTabs.Controls.Count>0)pageTabs.Controls[selectedPage].Focus();}
        public void MarkSaved(){saveStatus.Text="Сохранено";}
        XElement Page {get{return Data.Elements("page").ElementAt(selectedPage);}}
        static Button Act(string caption,Action action){var b=new ActionButton(false){Text=caption};b.Click+=delegate{action();};return b;}
        public static string Ask(Control owner,string title,string label,string initial,int maxLength=0,string acceptCaption="Принять"){
            using(var content=new Panel()){
                var field=new RoundedPanel(true){Dock=DockStyle.Top,Height=36,Padding=new Padding(9,7,8,5)};
                var box=new TextBox{Text=initial,Dock=DockStyle.Fill,BorderStyle=BorderStyle.None,MaxLength=maxLength>0?maxLength:32767,BackColor=Design.Field,ForeColor=Design.Ink};
                box.Enter+=delegate{box.BackColor=Design.Focus;box.ForeColor=Design.Ink;};
                box.Leave+=delegate{box.BackColor=Design.Field;box.ForeColor=Design.Ink;};
                field.Controls.Add(box);content.Controls.Add(field);
                content.Controls.Add(new Label{Text=label,Dock=DockStyle.Top,Height=30,ForeColor=Design.Muted});
                return InlineDialog.Show(owner,title,content,520,240,new[]{DialogResult.OK,DialogResult.Cancel},acceptCaption,
                    delegate{return !String.IsNullOrWhiteSpace(box.Text);})==DialogResult.OK?box.Text.Trim():null;
            }
        }
        public static int Choose(Control owner,string title,string[] items){
            if(items.Length==0)return -1;
            using(var content=new Panel()){
                var box=new ThemeSelect{Dock=DockStyle.Top,BackColor=Design.Surface,ForeColor=Design.Ink};
                box.Items.AddRange(items);box.SelectedIndex=0;content.Controls.Add(box);
                return InlineDialog.Show(owner,title,content,550,220,new[]{DialogResult.OK,DialogResult.Cancel},"Выбрать")==DialogResult.OK?box.SelectedIndex:-1;
            }
        }
        public ProfileEditor(XElement character,IEnumerable<XElement> entries,IEnumerable<string> folders){
            people=entries.Where(x=>x.Attr("id")!=character.Attr("id")).ToList();
            folderChoices=folders.ToArray();
            Data=ProfileData.Prepare(character);
            if(!Data.Elements("page").Any())Data.Add(new XElement("page",new XAttribute("name","Обзор")));
            Text="Досье · "+character.ChildValue("name");
            BackColor=Design.Canvas;ForeColor=Design.Ink;Font=new Font("Segoe UI",10);
            var tabs=new Panel{Dock=DockStyle.Fill};
            var dossier=new Panel{Dock=DockStyle.Fill,BackColor=Design.Canvas,ForeColor=Design.Ink};
            tabs.Controls.Add(dossier);tabs.Controls.Add(pageTabs);
            var tools=new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true,Padding=new Padding(6)};
            tools.Controls.Add(Act("+ Страница",delegate{var n=Ask(this,"Новая страница","Название","");if(n!=null){Data.Add(new XElement("page",new XAttribute("name",n)));RefreshPages(Data.Elements("page").Count()-1);}}));
            tools.Controls.Add(Act("Название",delegate{var n=Ask(this,"Страница","Название",Page.Attr("name"));if(n!=null){Page.SetAttributeValue("name",n);RefreshPages(selectedPage);}}));
            tools.Controls.Add(Act("Удалить страницу",delegate{if(Data.Elements("page").Count()==1){DesignMessage.Show(this,"В досье должна остаться хотя бы одна страница.");return;}if(Confirm("Удалить страницу вместе с панелями?")){Page.Remove();RefreshPages(0);}}));
            tools.Controls.Add(Act("+ Панель",AddPanel));
            dossier.Controls.Add(pageHost);dossier.Controls.Add(tools);
            var footer=new FlowLayoutPanel{Dock=DockStyle.Bottom,AutoSize=true,Padding=new Padding(7),WrapContents=true};
            var save=new ActionButton(true){Text="Сохранить"};save.Click+=delegate{if(SaveRequested!=null)SaveRequested();};footer.Controls.Add(save);
            footer.Controls.Add(Act("Шаблон",delegate{var n=Ask(this,"Шаблон структуры","Название шаблона","");if(n!=null){TemplateName=n;if(SaveRequested!=null)SaveRequested();}}));
            footer.Controls.Add(Act("Отмена",delegate{Finish(false);}));
            footer.Controls.Add(Act("Удалить",delegate{if(DeleteRequested!=null)DeleteRequested();}));
            footer.Controls.Add(saveStatus);MarkSaved();
            Data.Changed+=delegate{saveStatus.Text="Есть изменения";};
            Controls.Add(tabs);Controls.Add(footer);RefreshPages(0);Design.Apply(this);
        }
        void RefreshPages(int index){
            selectedPage=index;
            RefreshPageTabs();
            if(displayedPage==Page)return;
            pageHost.SuspendLayout();
            try{
                if(displayedPage!=null){
                    var previous=cachedPages[displayedPage];
                    previous.Viewport.Hide();
                    if(displayedPage.Parent!=Data){cachedPages.Remove(displayedPage);previous.Viewport.Dispose();}
                }
                displayedPage=Page;
                PageView view;
                bool fresh=!cachedPages.TryGetValue(Page,out view);
                if(fresh){
                    view=new PageView();
                    cachedPages.Add(Page,view);
                    pageHost.Controls.Add(view.Viewport);
                    view.Viewport.SetSheet(view.Canvas);
                    int lastWidth=0;
                    var pageCanvas=view.Canvas;
                    pageCanvas.SizeChanged+=delegate{
                        if(lastWidth==pageCanvas.Width)return;
                        lastWidth=pageCanvas.Width;ResizeDefaultCards(pageCanvas);
                    };
                }
                canvas=view.Canvas;canvasViewport=view.Viewport;
                if(fresh)Render();
                canvasViewport.BringToFront();canvasViewport.Show();
            }finally{pageHost.ResumeLayout(true);}
            canvasViewport.RefreshLayout();
        }
        void RefreshPageTabs(){
            var items=Data.Elements("page").ToArray();
            if(pageTabs.Controls.Count==items.Length&&pageTabs.Controls.Cast<ActionButton>().Select(x=>x.Text).SequenceEqual(items.Select(x=>x.Attr("name")))){
                for(int j=0;j<items.Length;j++)((ActionButton)pageTabs.Controls[j]).Selected=j==selectedPage;
                return;
            }
            while(pageTabs.Controls.Count>0)pageTabs.Controls[0].Dispose();
            int i=0;
            foreach(var page in Data.Elements("page")){
                int target=i++;
                var button=new ActionButton(target==selectedPage){Text=page.Attr("name"),TabAppearance=true};
                button.Click+=delegate{if(target!=selectedPage)RefreshPages(target);};
                pageTabs.Controls.Add(button);
            }
        }
        bool Confirm(string message){return DesignMessage.Show(this,message,Text,MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes;}
        void PickImages(bool many,Action<string,string> accept){
            using(var d=new OpenFileDialog{Multiselect=many,Filter="Изображения|*.png;*.jpg;*.jpeg;*.gif;*.bmp"}){
                if(d.ShowDialog(this)!=DialogResult.OK)return;
                foreach(string path in d.FileNames)try{accept(path,ProfileData.ReadPicture(path));}catch(Exception e){DesignMessage.Show(this,e.Message);}
            }
        }
    }
}
