using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Windows.Forms;

namespace Worldbook {
    partial class MainWindow {
        readonly FlowLayoutPanel shelves=new FlowLayoutPanel {WrapContents=true,Padding=new Padding(0,4,0,0)};
        SheetViewport shelvesViewport;
        static string DataDirectory(){
            var directory=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
            return directory.Name.Equals("Versions",StringComparison.OrdinalIgnoreCase)?directory.Parent.FullName:directory.FullName;
        }
        readonly string projectsDir=Path.Combine(DataDirectory(),"Projects");
        readonly string themeFile=Path.Combine(DataDirectory(),"theme.txt");
        Button themeButton, libraryButton;

        void LoadTheme(){
            try {Design.Dark=File.Exists(themeFile)&&File.ReadAllText(themeFile).Trim()=="dark";}
            catch(IOException){Design.Dark=false;}
            catch(UnauthorizedAccessException){Design.Dark=false;}
        }
        void ToggleTheme(){
            try {File.WriteAllText(themeFile,Design.Dark?"light":"dark");}
            catch(Exception ex){Error(ex);return;}
            Design.Dark=!Design.Dark;
            ApplyTheme();
        }
        void ApplyTheme(){
            Design.ApplyWindow(this);
            Design.Apply(this);
            BackColor=Design.Canvas;ForeColor=Design.Ink;
            themeButton.Text=Design.Dark?"Светлая тема":"Тёмная тема";
            top.BackColor=Design.Surface;side.BackColor=names.BackColor=Design.Rail;
            names.ForeColor=Color.White;
            searchFrame.BackColor=search.BackColor=Design.Field;search.ForeColor=Design.Ink;
            title.ForeColor=Design.Ink;
            folder.BackColor=Design.Surface;folder.ForeColor=Design.Ink;
            PaintLabels(this);Invalidate(true);
        }
        void PaintLabels(Control parent){
            foreach(Control child in parent.Controls){
                if(child.Tag as string=="accent")child.ForeColor=Design.Accent;
                if(child.Tag as string=="muted")child.ForeColor=Design.Muted;
                if(child.Tag as string=="card")child.BackColor=Design.Surface;
                PaintLabels(child);
            }
        }
        void ShowLibrary(){
            if(!LeaveEntry())return;
            book=null;current=null;search.Clear();names.Items.Clear();Text="Worldbook";
            LoadEntry(null);
        }
        void DisplayBook(Book target){
            book=target;RefreshFolders(null);project.Text=(string)book.Data.Root.Attribute("name");Text=project.Text+" — Worldbook";
            current=null;search.Clear();LoadEntry(Entries().FirstOrDefault());RefreshList();
        }
        Book StoreProject(string name,Book imported){
            Directory.CreateDirectory(projectsDir);
            var target=Book.Create(Path.Combine(projectsDir,Guid.NewGuid().ToString("N")+".worldbook"));
            if(imported!=null)target.Commit(imported.Data);
            else {target.Data.Root.SetAttributeValue("name",name);target.Commit(target.Data);}
            return target;
        }
        void NewProject(){
            string name=ProfileEditor.Ask(this,"Новый проект","Название проекта","",160,"Создать");
            if(name==null)return;
            try {DisplayBook(StoreProject(name,null));}catch(Exception ex){Error(ex);}
        }
        void ImportProject(){
            using(var dialog=new OpenFileDialog{Title="Добавить копию проекта в библиотеку",Filter="Проекты Worldbook (*.worldbook)|*.worldbook"}){
                if(dialog.ShowDialog(this)!=DialogResult.OK)return;
                try {
                    var source=Book.Open(dialog.FileName);
                    DisplayBook(String.Equals(Path.GetDirectoryName(Path.GetFullPath(source.Path)),projectsDir,StringComparison.OrdinalIgnoreCase)
                        ?source:StoreProject(null,source));
                }catch(Exception ex){Error(ex);}
            }
        }
        void RefreshShelves(){
            shelves.SuspendLayout();
            try {
                while(shelves.Controls.Count>0)shelves.Controls[0].Dispose();
                Directory.CreateDirectory(projectsDir);
                foreach(var file in new DirectoryInfo(projectsDir).GetFiles("*.worldbook").OrderByDescending(f=>f.LastWriteTimeUtc)){
                    string path=file.FullName,name=file.Name,summary="Не удалось прочитать проект";
                    try {
                        var entry=Book.Open(path);name=(string)entry.Data.Root.Attribute("name");
                        summary="Персонажей: "+entry.Data.Root.Element("characters").Elements("character").Count();
                    }catch(IOException){}catch(System.Xml.XmlException){}catch(InvalidDataException){}catch(UnauthorizedAccessException){}
                    var card=new RoundedPanel{Size=new Size(275,145),Padding=new Padding(16,12,16,10),Margin=new Padding(0,0,12,12),Tag="card",BackColor=Design.Surface};
                    var heading=new Label{Dock=DockStyle.Top,Height=33,Font=new Font("Segoe UI Semibold",15),Text=name,AutoEllipsis=true,UseMnemonic=false};
                    var meta=new Label{Dock=DockStyle.Top,Height=31,ForeColor=Design.Muted,Tag="muted",Text=summary+"   ·   "+file.LastWriteTime.ToString("dd.MM.yyyy")};
                    var open=ButtonFor("Открыть",delegate{try{DisplayBook(Book.Open(path));}catch(Exception ex){Error(ex);}},false);
                    open.AccessibleName="Открыть проект "+name;
                    var actions=new FlowLayoutPanel{Dock=DockStyle.Bottom,Height=40};actions.Controls.Add(open);
                    card.Controls.Add(actions);card.Controls.Add(meta);card.Controls.Add(heading);shelves.Controls.Add(card);
                }
                if(shelves.Controls.Count==0)shelves.Controls.Add(new Label{AutoSize=true,Tag="muted",ForeColor=Design.Muted,Text="Пока нет проектов. Создайте мир или импортируйте файл .worldbook."});
            }catch(Exception ex){shelves.Controls.Add(new Label{AutoSize=true,Text=ex.Message});}
            finally{shelves.ResumeLayout();if(shelvesViewport!=null)shelvesViewport.RefreshLayout();}
        }
    }
}
