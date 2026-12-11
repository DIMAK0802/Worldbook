using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Windows.Forms;
using System.Xml.Linq;
using System.Collections.Generic;

namespace Worldbook {
    class Book {
        public readonly string Path;
        public XDocument Data;
        private string original;
        Book(string path, XDocument data, string previous) { Path = path; Data = data; original = previous; }
        public static Book Create(string path) {
            return new Book(path, new XDocument(new XElement("worldbook", new XAttribute("version", "1"),
                new XAttribute("name", System.IO.Path.GetFileNameWithoutExtension(path)), new XElement("characters"))), null);
        }
        public static Book Open(string path) {
            string content = File.ReadAllText(path);
            var doc = XDocument.Parse(content);
            if (doc.Root == null || doc.Root.Name != "worldbook" || (string)doc.Root.Attribute("version") != "1" ||
                doc.Root.Element("characters") == null || doc.Root.Attribute("name") == null)
                throw new InvalidDataException("Формат проекта не поддерживается.");
            var ids = new HashSet<string>();
            foreach (var c in doc.Root.Element("characters").Elements("character")) {
                string id = (string)c.Attribute("id");
                if (String.IsNullOrEmpty(id) || !ids.Add(id) || String.IsNullOrWhiteSpace((string)c.Element("name")))
                    throw new InvalidDataException("Повреждена запись персонажа.");
            }
            return new Book(path, doc, content);
        }
        public void Commit(XDocument next) {
            string tmp = Path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            string value = next.ToString();
            using (var guard = new FileStream(Path + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None, 1, FileOptions.DeleteOnClose)) {
                try {
                    if (original != null && (!File.Exists(Path) || File.ReadAllText(Path) != original))
                        throw new IOException("Проект изменён в другом окне. Сохраните свой текст отдельно и откройте актуальную версию.");
                    File.WriteAllText(tmp, value);
                    if (original == null) File.Move(tmp, Path);
                    else File.Replace(tmp, Path, null);
                    Data = next; original = value;
                } finally { if (File.Exists(tmp)) File.Delete(tmp); }
            }
        }
    }

    partial class MainWindow : Form {
        static Color Ink {get{return Design.Ink;}}
        static Color Paper {get{return Design.Canvas;}}
        static Color Rail {get{return Design.Rail;}}
        readonly Panel welcome=new Panel();
        readonly Label welcomeTitle=new Label();
        readonly FlowLayoutPanel welcomeActions=new FlowLayoutPanel();
        readonly FlowLayoutPanel top=new FlowLayoutPanel();
        readonly TableLayoutPanel side=new TableLayoutPanel();
        readonly Label project = new Label(), title = new Label();
        readonly TextBox search = new TextBox();
        readonly ListBox names = new ListBox();
        readonly Panel searchFrame=new RoundedPanel(true);
        readonly Button add;
        Book book;
        string current;
        bool busy;

        static Button ButtonFor(string caption, EventHandler action, bool primary) {
            var b=new ActionButton(primary){Text=caption};
            b.Click+=action; return b;
        }
        static Label LabelAt(string text, int size, Color color) {
            return new Label {Text=text, AutoSize=true, Font=new Font("Segoe UI",size), ForeColor=color, Margin=new Padding(0,8,0,3)};
        }
        public MainWindow() {
            LoadTheme();
            Text="Worldbook"; Size=new Size(1080,790); MinimumSize=new Size(780,560);
            StartPosition=FormStartPosition.CenterScreen; Font=new Font("Segoe UI",10); BackColor=Paper; ForeColor=Ink;
            AutoScaleMode=AutoScaleMode.Dpi;DoubleBuffered=true;
            top.Dock=DockStyle.Top;top.Height=64;top.Padding=new Padding(22,12,0,0);top.BackColor=Design.Surface;
            var logo=LabelAt("Worldbook",19,Design.Accent); logo.Font=new Font("Segoe UI Semibold",20);
            logo.Tag="accent";logo.Margin=new Padding(0,0,32,0); top.Controls.Add(logo);
            libraryButton=ButtonFor("Мои проекты",delegate {ShowLibrary();},false);
            themeButton=ButtonFor("Тёмная тема",delegate {ToggleTheme();},false);
            top.Controls.Add(libraryButton);top.Controls.Add(themeButton);
            side.Dock=DockStyle.Left;side.Width=248;side.Padding=new Padding(20,18,20,18);side.BackColor=Rail;side.ColumnCount=1;side.RowCount=8;
            side.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
            for(int i=0;i<8;i++) side.RowStyles.Add(new RowStyle(i==6?SizeType.Percent:SizeType.AutoSize,i==6?100:0));
            side.Controls.Add(LabelAt("ЭЛЕМЕНТЫ ПРОЕКТА",9,Color.Silver),0,0);
            project.AutoEllipsis=true; project.Dock=DockStyle.Top; project.Height=37; project.ForeColor=Color.White; project.Font=new Font("Segoe UI Semibold",15);
            side.Controls.Add(project,0,1); side.Controls.Add(LabelAt("Персонажи",14,Color.White),0,2);
            side.Controls.Add(LabelAt("Поиск по имени",9,Color.Silver),0,3);
            searchFrame.Dock=DockStyle.Top;searchFrame.Height=36;searchFrame.Padding=new Padding(9,8,9,5);
            search.BorderStyle=BorderStyle.None;search.Dock=DockStyle.Fill;search.AccessibleName="Поиск по имени";
            search.Enter+=delegate{search.BackColor=Design.Focus;searchFrame.Invalidate();};search.Leave+=delegate{search.BackColor=Design.Field;searchFrame.Invalidate();};
            search.TextChanged+=delegate { RefreshList(); };searchFrame.Controls.Add(search);side.Controls.Add(searchFrame,0,4);
            InstallFolders();
            names.Dock=DockStyle.Fill; names.BackColor=Rail; names.ForeColor=Color.White; names.BorderStyle=BorderStyle.None;
            names.DrawMode=DrawMode.OwnerDrawFixed;names.ItemHeight=38;names.DrawItem+=PaintRow;
            names.IntegralHeight=false; names.Margin=new Padding(0,12,0,8); names.SelectedIndexChanged+=Choose; side.Controls.Add(names,0,6);
            add=ButtonFor("+ Персонаж",delegate { NewFromTemplate(); },true); side.Controls.Add(add,0,7);
            var main=mainPane=new Panel {Dock=DockStyle.Fill,Padding=new Padding(24,16,20,12)};
            title.Dock=DockStyle.Top; title.Height=56; title.Font=new Font("Segoe UI Semibold",21); title.AutoEllipsis=true;
            main.Controls.Add(title);
            welcome.Dock=DockStyle.Fill;welcome.Padding=new Padding(16,16,16,0);
            var cover=new Cover {Dock=DockStyle.Top,Height=100};
            cover.Controls.Add(new Label{Text="Worldbook",Font=new Font("Georgia",26),BackColor=Color.Transparent,ForeColor=Color.White,AutoSize=true,Location=new Point(24,22)});
            welcomeTitle.Dock=DockStyle.Top;welcomeTitle.Height=60;welcomeTitle.TextAlign=ContentAlignment.MiddleLeft;welcomeTitle.Font=new Font("Segoe UI Semibold",21);
            welcomeActions.Dock=DockStyle.Top;welcomeActions.Height=55;
            welcomeActions.Controls.Add(ButtonFor("Создать проект",delegate{NewProject();},true));
            welcomeActions.Controls.Add(ButtonFor("Импортировать проект",delegate{ImportProject();},false));
            welcomeActions.Controls.Add(ButtonFor("Создать персонажа",delegate{NewFromTemplate();},true));
            var shelfViewport=new SheetViewport{Dock=DockStyle.Fill};shelfViewport.SetSheet(shelves);shelvesViewport=shelfViewport;
            welcome.Controls.Add(shelfViewport);welcome.Controls.Add(welcomeActions);welcome.Controls.Add(welcomeTitle);welcome.Controls.Add(cover);
            main.Controls.Add(welcome);welcome.BringToFront();
            dossierHost=new Panel{Dock=DockStyle.Fill,Visible=false};
            main.Controls.Add(dossierHost);
            Controls.Add(main); Controls.Add(side); Controls.Add(top);
            project.Text="Проект не открыт"; LoadEntry(null);ApplyTheme();
            HandleCreated+=delegate{Design.ApplyWindow(this);};
            FormClosing+=delegate(object sender,FormClosingEventArgs e){e.Cancel=InlineDialog.CancelActive(this)||!LeaveEntry();};
            KeyPreview=true; KeyDown+=delegate(object sender,KeyEventArgs e){if(!InlineDialog.IsActive(this)&&e.Control && e.KeyCode==KeysCodeS && dossierView!=null){e.SuppressKeyPress=true;CommitDossier();}};
        }
        const System.Windows.Forms.Keys KeysCodeS=System.Windows.Forms.Keys.S;
        void PaintRow(object sender,DrawItemEventArgs e) {
            if(e.Index<0)return;
            using(var bg=new SolidBrush(Rail))e.Graphics.FillRectangle(bg,e.Bounds);
            var rect=Rectangle.Inflate(e.Bounds,-1,-2);
            if((e.State & DrawItemState.Selected)!=0) {
                e.Graphics.SmoothingMode=System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
                using(var brush=new SolidBrush(Design.Dark?Design.Focus:Color.FromArgb(93,68,55)))
                using(var path=Design.Round(rect,10))e.Graphics.FillPath(brush,path);
            }
            TextRenderer.DrawText(e.Graphics,names.Items[e.Index].ToString(),names.Font,Rectangle.Inflate(rect,-10,0),
                Color.White,TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine|TextFormatFlags.EndEllipsis|TextFormatFlags.NoPrefix);
            if((e.State & DrawItemState.Focus)!=0)e.DrawFocusRectangle();
        }
        IEnumerable<XElement> Entries(){return book.Data.Root.Element("characters").Elements("character");}
        sealed class Row {
            public XElement Element;
            public override string ToString(){return (string)Element.Element("name");}
        }
        void RefreshList() {
            if(book==null)return; busy=true; names.BeginUpdate();
            try { names.Items.Clear();
                foreach(var c in Entries().OrderBy(x=>(string)x.Element("name"),StringComparer.CurrentCultureIgnoreCase)) {
                    var row=new Row {Element=c};
                    string category=c.Element("dossier").Attr("folder");
                    if(folder.SelectedIndex>0 && category!=Convert.ToString(folder.SelectedItem))continue;
                    string searchable=row+" "+c.Element("dossier").ChildValue("aliases");
                    if(searchable.IndexOf(search.Text,StringComparison.CurrentCultureIgnoreCase)<0)continue;
                    int n=names.Items.Add(row); if((string)c.Attribute("id")==current)names.SelectedIndex=n;
                }
            } finally {names.EndUpdate();busy=false;}
        }
        void Choose(object sender,EventArgs e) {
            var row=names.SelectedItem as Row;
            if(busy || row==null)return;
            string id=(string)row.Element.Attribute("id"); if(id==current)return;
            if(LeaveEntry()) LoadEntry(Entries().First(x=>(string)x.Attribute("id")==id));
            busy=true;
            try{
                for(int i=0;i<names.Items.Count;i++)if(((Row)names.Items[i]).Element.Attr("id")==current){names.SelectedIndex=i;return;}
                names.SelectedIndex=-1;
            }finally{busy=false;}
        }
        Panel mainPane;
        void LoadEntry(XElement c) {
            ViewTransition.Switch(mainPane,delegate{LoadEntryCore(c);});
        }
        void LoadEntryCore(XElement c) {
            CloseDossier();
            current=c==null?null:(string)c.Attribute("id");
            add.Enabled=search.Enabled=book!=null;
            title.Text=c!=null?c.ChildValue("name"):"";
            side.Visible=libraryButton.Visible=book!=null;
            shelves.Visible=book==null;
            if(book==null)RefreshShelves();
            welcome.Visible=c==null;
            title.Visible=c!=null;
            if(c==null){
                welcomeTitle.Text=book==null?"Мои проекты":"Пока нет персонажей";
                for(int i=0;i<3;i++)welcomeActions.Controls[i].Visible=(i==2)==(book!=null);
            }else EditDossier(c);
        }
        bool LeaveEntry(){return CommitDossier();}
        void DeleteEntry() {
            if(DesignMessage.Show(this,"Удалить персонажа «"+title.Text+"» из проекта?","Worldbook",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
            try {
                var next=new XDocument(book.Data);
                next.Root.Element("characters").Elements().Single(x=>(string)x.Attribute("id")==current).Remove();
                foreach(var link in next.Root.Element("characters").Descendants("link").Where(x=>(string)x.Attribute("target")==current).ToList())link.Remove();
                book.Commit(next);search.Clear();LoadEntry(Entries().FirstOrDefault());RefreshList();
            }catch(Exception ex){Error(ex);}
        }
        void Error(Exception ex){DesignMessage.Show(this,ex.Message,"Worldbook",MessageBoxButtons.OK,MessageBoxIcon.Warning);}
        [STAThread] static int Main(string[] args){
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            if(args.Length==1 && args[0]=="--verify-update"){
                try {ProfileEditor.VerifyUpdate();return 0;}
                catch(Exception ex){DesignMessage.Show(ex.Message,"Проверка обновления",MessageBoxButtons.OK,MessageBoxIcon.Error);return 1;}
            }
            Application.Run(new MainWindow());return 0;
        }
    }
}
