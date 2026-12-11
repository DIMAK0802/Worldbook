using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Runtime.InteropServices;

namespace Worldbook {
    // Animate a snapshot of the finished view instead of laying out native controls every frame.
    // The actual controls remain alive beneath the temporary, non-interactive surface.
    sealed class ViewTransition:Control {
        readonly Bitmap before,after;
        readonly Timer timer=new Timer{Interval=16};
        readonly Stopwatch clock=new Stopwatch();
        const int Duration=145;
        bool released;
        ViewTransition(Bitmap oldView,Bitmap newView){
            before=oldView;after=newView;
            TabStop=false;
            SetStyle(ControlStyles.UserPaint|ControlStyles.OptimizedDoubleBuffer|ControlStyles.AllPaintingInWmPaint,true);
            timer.Tick+=delegate{
                if(clock.ElapsedMilliseconds>=Duration){Dispose();return;}
                Invalidate();
            };
        }
        static Bitmap Snapshot(Control host){
            if(host==null||host.IsDisposed||!host.Visible||!host.IsHandleCreated||host.Width<2||host.Height<2)return null;
            Bitmap image=null;
            try{image=new Bitmap(host.ClientSize.Width,host.ClientSize.Height,PixelFormat.Format32bppPArgb);host.DrawToBitmap(image,host.ClientRectangle);return image;}
            catch{if(image!=null)image.Dispose();return null;}
        }
        public static void Switch(Control host,Action change){
            if(host==null||host.IsDisposed){change();return;}
            for(int i=host.Controls.Count-1;i>=0;i--)if(host.Controls[i] is ViewTransition)host.Controls[i].Dispose();
            var oldView=SystemInformation.IsMenuAnimationEnabled?Snapshot(host):null;
            host.SuspendLayout();
            try{change();}
            catch{if(oldView!=null)oldView.Dispose();throw;}
            finally{host.ResumeLayout(true);}
            if(oldView==null)return;
            var newView=Snapshot(host);
            if(newView==null){oldView.Dispose();return;}
            var overlay=new ViewTransition(oldView,newView);
            overlay.Bounds=host.ClientRectangle;
            overlay.Anchor=AnchorStyles.Top|AnchorStyles.Bottom|AnchorStyles.Left|AnchorStyles.Right;
            host.Controls.Add(overlay);overlay.BringToFront();
            overlay.clock.Start();overlay.timer.Start();overlay.Invalidate();
        }
        protected override void OnPaint(PaintEventArgs e){
            double t=Math.Min(1,clock.Elapsed.TotalMilliseconds/Duration);
            float eased=(float)(1-Math.Pow(1-t,3));
            e.Graphics.Clear(Design.Canvas);
            e.Graphics.DrawImage(before,ClientRectangle);
            using(var attributes=new ImageAttributes()){
                var matrix=new ColorMatrix();matrix.Matrix33=eased;attributes.SetColorMatrix(matrix);
                int shift=(int)Math.Round(3*(1-eased));
                var target=new Rectangle(0,shift,Width,Height);
                e.Graphics.DrawImage(after,target,0,0,after.Width,after.Height,GraphicsUnit.Pixel,attributes);
            }
        }
        protected override void Dispose(bool disposing){
            if(disposing&&!released){released=true;timer.Stop();timer.Dispose();before.Dispose();after.Dispose();}
            base.Dispose(disposing);
        }
    }

    static class Design {
        public static bool Dark;
        static Color Tone(int light,int dark){return Color.FromArgb(unchecked((int)0xff000000)|(Dark?dark:light));}
        public static Color Ink {get{return Tone(0x302b29,0xf2ebe4);}}
        public static Color Muted {get{return Tone(0x695f59,0xc0b5ac);}}
        public static Color Canvas {get{return Tone(0xf4f3f0,0x191b1f);}}
        public static Color Surface {get{return Tone(0xfffdf9,0x22252b);}}
        public static Color Rail {get{return Tone(0x302e31,0x1e2025);}}
        public static Color Field {get{return Tone(0xefede9,0x191c21);}}
        public static Color Accent {get{return Tone(0x93492b,0xf4b189);}}
        public static Color Primary {get{return Tone(0x91452a,0x974f32);}}
        public static Color Focus {get{return Tone(0xf6e6db,0x453731);}}
        public static Color Line {get{return Tone(0xddd8d1,0x343940);}}
        public static Color ScrollGrip {get{return Tone(0x998579,0x716963);}}
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr window,int attribute,ref int value,int size);
        public static void ApplyWindow(Form form){
            if(!form.IsHandleCreated)return;
            int dark=Dark?1:0;
            try{if(DwmSetWindowAttribute(form.Handle,20,ref dark,4)!=0)DwmSetWindowAttribute(form.Handle,19,ref dark,4);}
            catch(DllNotFoundException){}catch(EntryPointNotFoundException){}
        }
        public static void Apply(Control root){
            foreach(Control c in root.Controls){
                if(c is Cover)continue;
                var bg=c.BackColor.ToArgb()&0xffffff;
                var fg=c.ForeColor.ToArgb()&0xffffff;
                if(c is TextBoxBase||c is ComboBox||c is ListBox)c.BackColor=c.Parent is ThemeSelect?Surface:c.Parent is RoundedPanel&&((RoundedPanel)c.Parent).IsField?Field:Canvas;
                else if(c is RoundedPanel)c.BackColor=((RoundedPanel)c).IsField?Field:Surface;
                else if(c is Panel||c is TabPage||c is UserControl||c is Button)
                    c.BackColor=c.Tag as string=="card"||bg==0xffffff||bg==0xfffcf8||bg==0x2c2b2c||bg==0xfffdf9||bg==0x22252b?Surface:Canvas;
                if(c.Tag as string=="accent"||fg==0x93492b||fg==0xf4b189)c.ForeColor=Accent;
                else if(c.Tag as string=="muted"||fg==0x695f59||fg==0xc0b5ac)c.ForeColor=Muted;
                else if(!(c is Label&&(fg==0xffffff||fg==0xc0c0c0)))c.ForeColor=Ink;
                var combo=c as ComboBox;
                if(combo!=null){combo.FlatStyle=FlatStyle.Flat;combo.BackColor=Surface;}
                var grid=c as DataGridView;
                if(grid!=null){
                    grid.BackgroundColor=Canvas;grid.GridColor=Line;grid.EnableHeadersVisualStyles=false;
                    foreach(var style in new[]{grid.DefaultCellStyle,grid.RowsDefaultCellStyle,grid.AlternatingRowsDefaultCellStyle,grid.ColumnHeadersDefaultCellStyle,grid.RowHeadersDefaultCellStyle}){
                        style.BackColor=Surface;style.ForeColor=Ink;style.SelectionBackColor=Focus;style.SelectionForeColor=Ink;
                    }
                }
                Apply(c);
            }
            root.Invalidate(false);
        }
        public static void ApplyMenu(ContextMenuStrip menu){
            menu.BackColor=Surface;menu.ForeColor=Ink;menu.Renderer=new ToolStripProfessionalRenderer(new MenuColors());
            foreach(ToolStripItem item in menu.Items){item.BackColor=Surface;item.ForeColor=Ink;}
        }
        sealed class MenuColors:ProfessionalColorTable{
            public override Color ToolStripDropDownBackground{get{return Surface;}}
            public override Color ImageMarginGradientBegin{get{return Surface;}}
            public override Color ImageMarginGradientMiddle{get{return Surface;}}
            public override Color ImageMarginGradientEnd{get{return Surface;}}
            public override Color MenuItemSelected{get{return Focus;}}
            public override Color MenuItemBorder{get{return Line;}}
            public override Color MenuBorder{get{return Line;}}
        }
        public static GraphicsPath Round(Rectangle r,int radius) {
            var path=new GraphicsPath();
            int d=Math.Max(1,Math.Min(2*radius,Math.Min(r.Width,r.Height)));
            path.AddArc(r.Left,r.Top,d,d,180,90); path.AddArc(r.Right-d,r.Top,d,d,270,90);
            path.AddArc(r.Right-d,r.Bottom-d,d,d,0,90); path.AddArc(r.Left,r.Bottom-d,d,d,90,90);
            path.CloseFigure();return path;
        }
        public static Color Mix(Color a,Color b,double t) {
            return Color.FromArgb((int)(a.R+(b.R-a.R)*t),(int)(a.G+(b.G-a.G)*t),(int)(a.B+(b.B-a.B)*t));
        }
    }

    sealed class RoundedPanel:Panel {
        public bool IsField {get;private set;}
        public RoundedPanel(bool field=false){
            IsField=field;DoubleBuffered=true;ResizeRedraw=true;
            BackColor=field?Design.Field:Design.Surface;
            SetStyle(ControlStyles.AllPaintingInWmPaint|ControlStyles.OptimizedDoubleBuffer,true);
        }
        protected override void OnPaintBackground(PaintEventArgs e){
            var g=e.Graphics;g.Clear(Parent==null?Design.Canvas:Parent.BackColor);
            g.SmoothingMode=SmoothingMode.AntiAlias;
            if(Width<3||Height<3)return;
            using(var path=Design.Round(new Rectangle(0,0,Width-1,Height-1),IsField?8:15))
            using(var fill=new SolidBrush(IsField&&ContainsFocus?Design.Focus:BackColor))
            using(var pen=new Pen(IsField&&ContainsFocus?Design.Accent:Design.Line)){
                g.FillPath(fill,path);g.DrawPath(pen,path);
            }
        }
        protected override void OnEnter(EventArgs e){base.OnEnter(e);Invalidate();}
        protected override void OnLeave(EventArgs e){base.OnLeave(e);Invalidate();}
    }

    // The Windows combo box paints its own arrow, selection and popup scrollbar.
    // Draw the complete selector and its popup using the application palette.
    sealed class ThemeSelect : UserControl {
        public readonly List<string> Items=new List<string>();
        readonly TextBox input;
        ToolStripDropDown popup;
        int selected=-1;
        public event EventHandler SelectedIndexChanged;
        public ThemeSelect():this(false){}
        public ThemeSelect(bool editable){
            SetStyle(ControlStyles.UserPaint|ControlStyles.OptimizedDoubleBuffer|ControlStyles.ResizeRedraw|ControlStyles.Selectable,true);
            Height=34;TabStop=true;Cursor=Cursors.Hand;
            if(editable){
                input=new TextBox{BorderStyle=BorderStyle.None,BackColor=Design.Surface,ForeColor=Design.Ink};
                input.TextChanged+=delegate{base.Text=input.Text;};
                Controls.Add(input);
            }
        }
        public int SelectedIndex{
            get{return selected>=0&&selected<Items.Count?selected:-1;}
            set{
                if(value< -1||value>=Items.Count)throw new ArgumentOutOfRangeException("value");
                selected=value;
                Text=value<0?"":Items[value];
                Invalidate();
                if(SelectedIndexChanged!=null)SelectedIndexChanged(this,EventArgs.Empty);
            }
        }
        public object SelectedItem{get{return SelectedIndex<0?null:Items[SelectedIndex];}}
        public override string Text{
            get{return input==null?base.Text:input.Text;}
            set{value=value??"";if(input!=null&&input.Text!=value)input.Text=value;else base.Text=value;Invalidate();}
        }
        protected override void OnResize(EventArgs e){
            base.OnResize(e);
            if(input!=null){input.Bounds=new Rectangle(9,Math.Max(2,(Height-input.PreferredHeight)/2),Math.Max(1,Width-35),input.PreferredHeight);}
        }
        protected override void OnPaint(PaintEventArgs e){
            var g=e.Graphics;g.Clear(Parent==null?Design.Canvas:Parent.BackColor);g.SmoothingMode=SmoothingMode.AntiAlias;
            if(Width<3||Height<3)return;
            using(var shape=Design.Round(new Rectangle(0,0,Width-1,Height-1),8))
            using(var fill=new SolidBrush(Design.Surface))
            using(var pen=new Pen(ContainsFocus?Design.Accent:Design.Line)){g.FillPath(fill,shape);g.DrawPath(pen,shape);}
            if(input==null)TextRenderer.DrawText(g,Text,Font,new Rectangle(8,0,Math.Max(1,Width-34),Height),Design.Ink,TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine|TextFormatFlags.EndEllipsis|TextFormatFlags.NoPrefix);
            int x=Width-15,y=Height/2;
            using(var pen=new Pen(Design.Muted,2))g.DrawLines(pen,new[]{new Point(x-4,y-2),new Point(x,y+2),new Point(x+4,y-2)});
        }
        protected override void OnEnter(EventArgs e){base.OnEnter(e);Invalidate();}
        protected override void OnLeave(EventArgs e){base.OnLeave(e);Invalidate();}
        protected override void OnMouseDown(MouseEventArgs e){base.OnMouseDown(e);if(e.Button==MouseButtons.Left){Focus();Open();}}
        protected override bool IsInputKey(Keys key){return key==Keys.Up||key==Keys.Down||base.IsInputKey(key);}
        protected override void OnKeyDown(KeyEventArgs e){
            base.OnKeyDown(e);
            if(e.KeyCode==Keys.Space||e.KeyCode==Keys.Enter||e.KeyCode==Keys.F4){Open();e.Handled=true;}
            else if(Items.Count>0&&(e.KeyCode==Keys.Up||e.KeyCode==Keys.Down)){
                SelectedIndex=Math.Max(0,Math.Min(Items.Count-1,SelectedIndex+(e.KeyCode==Keys.Up?-1:1)));e.Handled=true;
            }
        }
        internal void VerifyPopupClose(){
            Open();
            if(popup==null)throw new InvalidOperationException("Dropdown did not open.");
            var menu=popup;menu.Close(ToolStripDropDownCloseReason.AppClicked);
            if(menu.IsDisposed||popup!=null)throw new InvalidOperationException("Dropdown closed synchronously.");
            Application.DoEvents();
            if(!menu.IsDisposed)throw new InvalidOperationException("Dropdown was not released.");
        }
        void Open(){
            if(Items.Count==0||popup!=null)return;
            var rows=new SelectRows(this);
            popup=new ToolStripDropDown{AutoSize=false,Padding=Padding.Empty,BackColor=Design.Surface,ForeColor=Design.Ink,Renderer=new ToolStripProfessionalRenderer(new PopupColors())};
            var host=new ToolStripControlHost(rows){AutoSize=false,Margin=Padding.Empty,Padding=Padding.Empty,Size=rows.Size};
            popup.Items.Add(host);popup.Size=rows.Size;
                        var opened=popup;
            popup.Closed+=delegate{
                if(popup==opened)popup=null;
                // WinForms still accesses the dropdown after Closed returns.
                // Defer destruction until the current mouse/menu message has finished.
                var form=FindForm();
                if(form!=null&&!form.IsDisposed&&form.IsHandleCreated)
                    form.BeginInvoke((MethodInvoker)delegate{if(!opened.IsDisposed)opened.Dispose();});
                Invalidate();
            };
            popup.Show(this,new Point(0,Height));rows.Focus();
        }
        sealed class PopupColors:ProfessionalColorTable{
            public override Color ToolStripDropDownBackground{get{return Design.Surface;}}
            public override Color MenuBorder{get{return Design.Line;}}
        }
        sealed class SelectRows:Control{
            readonly ThemeSelect owner;
            readonly ScrollThumb bar=new ScrollThumb{Dock=DockStyle.Right};
            const int RowHeight=30;
            int offset,hover;
            int VisibleRows{get{return Math.Max(1,Height/RowHeight);}}
            public SelectRows(ThemeSelect select){
                owner=select;Font=owner.Font;BackColor=Design.Surface;ForeColor=Design.Ink;
                SetStyle(ControlStyles.UserPaint|ControlStyles.OptimizedDoubleBuffer|ControlStyles.Selectable,true);
                TabStop=true;Size=new Size(Math.Max(owner.Width,140),Math.Min(8,owner.Items.Count)*RowHeight);
                hover=Math.Max(0,owner.SelectedIndex);offset=Math.Max(0,hover-VisibleRows+1);
                Controls.Add(bar);bar.Requested+=delegate(int value){offset=value;Sync();};Sync();
            }
            void Sync(){bar.UpdateRange(owner.Items.Count,VisibleRows,offset);Invalidate();}
            void Choose(int index){
                if(index<0||index>=owner.Items.Count)return;
                var menu=owner.popup;if(menu==null)return;menu.Close();owner.SelectedIndex=index;owner.Focus();
            }
            protected override void OnPaint(PaintEventArgs e){
                e.Graphics.Clear(Design.Surface);
                for(int i=0;i<VisibleRows&&offset+i<owner.Items.Count;i++){
                    var rect=new Rectangle(0,i*RowHeight,Width-(bar.Visible?bar.Width:0),RowHeight);
                    if(offset+i==hover){using(var brush=new SolidBrush(Design.Focus))e.Graphics.FillRectangle(brush,rect);}
                    rect.Inflate(-8,0);
                    TextRenderer.DrawText(e.Graphics,owner.Items[offset+i],Font,rect,Design.Ink,TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine|TextFormatFlags.EndEllipsis|TextFormatFlags.NoPrefix);
                }
            }
            protected override void OnMouseMove(MouseEventArgs e){base.OnMouseMove(e);hover=offset+e.Y/RowHeight;Invalidate();}
            protected override void OnMouseDown(MouseEventArgs e){base.OnMouseDown(e);if(e.Button==MouseButtons.Left)Choose(offset+e.Y/RowHeight);}
            protected override void OnMouseWheel(MouseEventArgs e){base.OnMouseWheel(e);offset=Math.Max(0,Math.Min(owner.Items.Count-VisibleRows,offset-e.Delta/120*3));Sync();}
            protected override bool IsInputKey(Keys key){return key==Keys.Up||key==Keys.Down||key==Keys.Enter||base.IsInputKey(key);}
            protected override void OnKeyDown(KeyEventArgs e){
                base.OnKeyDown(e);
                if(e.KeyCode==Keys.Enter){Choose(hover);e.Handled=true;}
                else if(e.KeyCode==Keys.Up||e.KeyCode==Keys.Down){
                    hover=Math.Max(0,Math.Min(owner.Items.Count-1,hover+(e.KeyCode==Keys.Up?-1:1)));
                    offset=Math.Max(0,Math.Min(hover,Math.Max(offset,hover-VisibleRows+1)));Sync();e.Handled=true;
                }
            }
        }
    }

    static class InlineDialog {
        static readonly Dictionary<Form,Action> active=new Dictionary<Form,Action>();
        public static bool IsActive(Form form){return active.ContainsKey(form);}
        public static bool CancelActive(Form form){
            Action cancel;
            if(!active.TryGetValue(form,out cancel))return false;
            cancel();return true;
        }
        internal static void Verify(){ 
            bool previousTheme=Design.Dark;
            try{
                foreach(bool dark in new[]{false,true}){
                    Design.Dark=dark;
                    using(var form=new Form{ShowInTaskbar=false,StartPosition=FormStartPosition.Manual,Location=new Point(-2000,-2000),Size=new Size(800,600)})
                    using(var timer=new Timer{Interval=50}){
                        var selector=new ThemeSelect{Dock=DockStyle.Top};
                        selector.Items.Add("Test");selector.SelectedIndex=0;
                        form.Controls.Add(selector);form.Show();
                        selector.VerifyPopupClose();
                        bool validInput=false;
                        timer.Tick+=delegate{
                            timer.Stop();
                            var field=FindInput(form);
                            if(field!=null){
                                field.Focus();field.Text="Test character";
                                validInput=field.Enabled&&field.ForeColor==Design.Ink&&field.BackColor==Design.Focus&&field.Text=="Test character";
                            }
                            CancelActive(form);
                        };
                        timer.Start();
                        ProfileEditor.Ask(form,"Test","Name","",160,"Create");
                        if(!validInput)throw new InvalidOperationException("Inline input theme regression.");
                    }
                }
            }finally{Design.Dark=previousTheme;}
            VerifyLayout();
        }
        static TextBox FindInput(Control root){
            foreach(Control child in root.Controls){
                var input=child as TextBox;
                if(input!=null&&input.Visible&&input.Enabled)return input;
                input=FindInput(child);if(input!=null)return input;
            }
            return null;
        }
        static void VerifyLayout(){
            using(var form=new Form{ShowInTaskbar=false,StartPosition=FormStartPosition.Manual,Location=new Point(-2000,-2000),Size=new Size(800,600)})
            using(var content=new Panel())
            using(var timer=new Timer{Interval=30}){
                var original=new Panel{Dock=DockStyle.Fill};form.Controls.Add(original);
                var sidebar=new Panel{Dock=DockStyle.Left,Width=200};
                var heading=new Label{Text="Worldbook",ForeColor=Design.Accent};
                sidebar.Controls.Add(heading);form.Controls.Add(sidebar);
                form.Controls.Add(new Panel{Dock=DockStyle.Top,Height=64});
                form.Show();
                int count=Application.OpenForms.Count;
                bool valid=false;
                timer.Tick+=delegate{
                    timer.Stop();
                    valid=IsActive(form)&&!original.Enabled&&Application.OpenForms.Count==count&&content.FindForm()==form&&content.Parent.Parent.Bounds==form.ClientRectangle&&form.Controls.GetChildIndex(content.Parent.Parent)==0;
                    CancelActive(form);
                };
                timer.Start();
                var result=Show(form,"Проверка встроенного диалога",content,500,240,new[]{DialogResult.OK,DialogResult.Cancel});
                if(!valid||result!=DialogResult.Cancel||!original.Enabled||IsActive(form)||form.Controls.Count!=3||!sidebar.Enabled||heading.ForeColor!=Design.Accent)
                    throw new InvalidOperationException("Проверка встроенного диалога не прошла.");
            }
        }
        public static DialogResult Show(Control owner,string title,Control content,int width,int height,DialogResult[] results,string acceptCaption=null,Func<bool> validate=null){
            Form form=owner as Form??owner.FindForm();
            if(form==null)throw new InvalidOperationException("Встроенный редактор требует основного окна.");
            // A docked Fill panel leaves the docked navigation bars exposed. Cover the entire client area instead.
            var overlay=new Panel{Bounds=form.ClientRectangle,Anchor=AnchorStyles.Top|AnchorStyles.Bottom|AnchorStyles.Left|AnchorStyles.Right,BackColor=Design.Canvas,ForeColor=Design.Ink};
            var card=new RoundedPanel{BackColor=Design.Surface,ForeColor=Design.Ink,Padding=new Padding(24)};
            var header=new Label{Dock=DockStyle.Top,Height=48,Font=new Font("Segoe UI Semibold",16),Text=title,ForeColor=Design.Ink,UseMnemonic=false};
            var bar=new FlowLayoutPanel{Dock=DockStyle.Bottom,Height=48,Padding=new Padding(0,8,0,0)};
            content.Dock=DockStyle.Fill;
            card.Controls.Add(content);card.Controls.Add(bar);card.Controls.Add(header);
            overlay.Controls.Add(card);
            Action layout=delegate{
                card.Size=new Size(Math.Min(width,Math.Max(1,overlay.ClientSize.Width-32)),Math.Min(height,Math.Max(1,overlay.ClientSize.Height-32)));
                card.Location=new Point(Math.Max(0,(overlay.Width-card.Width)/2),Math.Max(0,(overlay.Height-card.Height)/2));
            };
            overlay.Resize+=delegate{layout();};
            DialogResult answer=DialogResult.None;
            Action cancel=delegate{answer=results.Length==1?results[0]:DialogResult.Cancel;};
            Action previous;active.TryGetValue(form,out previous);
            active[form]=cancel;
            var enabled=new Dictionary<Control,bool>();
            foreach(Control child in form.Controls)enabled[child]=child.Enabled;
            foreach(var result in results){
                string caption=result==DialogResult.Yes?"Да":result==DialogResult.No?"Нет":result==DialogResult.Cancel?"Отмена":acceptCaption??"ОК";
                var button=new ActionButton(result==DialogResult.OK||result==DialogResult.Yes){Text=caption};
                button.Click+=delegate{if(result==DialogResult.OK&&validate!=null&&!validate())return;answer=result;};
                bar.Controls.Add(button);
            }
            EventHandler cancelOnDispose=delegate{cancel();};
            overlay.Disposed+=cancelOnDispose;
            try{
                form.Controls.Add(overlay);overlay.BringToFront();overlay.Bounds=form.ClientRectangle;layout();
                foreach(var item in enabled)if(!item.Key.IsDisposed)item.Key.Enabled=false;
                content.BackColor=Design.Surface;content.ForeColor=Design.Ink;
                Design.Apply(overlay);card.Show();
                if(!content.SelectNextControl(null,true,true,true,false)&&bar.Controls.Count>0)bar.Controls[bar.Controls.Count-1].Focus();
                using(var keys=new DialogKeys(form,delegate{
                    if(results[0]==DialogResult.OK&&(validate==null||validate()))answer=DialogResult.OK;
                },cancel)){
                    Application.AddMessageFilter(keys);
                    try{while(answer==DialogResult.None&&!form.IsDisposed){Application.DoEvents();System.Threading.Thread.Sleep(15);}}
                    finally{Application.RemoveMessageFilter(keys);}
                }
                return answer==DialogResult.None?DialogResult.Cancel:answer;
            }finally{
                if(previous==null)active.Remove(form);else active[form]=previous;
                overlay.Controls.Remove(card);
                card.Controls.Remove(content);
                card.Dispose();
                foreach(var item in enabled)if(!item.Key.IsDisposed)item.Key.Enabled=item.Value;
                overlay.Dispose();
            }
        }
        sealed class DialogKeys:IDisposable,IMessageFilter{
            readonly Form form;readonly Action accept,cancel;
            public DialogKeys(Form owner,Action yes,Action no){form=owner;accept=yes;cancel=no;}
            public bool PreFilterMessage(ref Message m){
                Action current;
                if(m.Msg!=0x100||Form.ActiveForm!=form||!active.TryGetValue(form,out current)||current!=cancel)return false;
                if((Keys)m.WParam==Keys.Escape){cancel();return true;}
                if((Keys)m.WParam==Keys.Enter&&Control.FromHandle(m.HWnd) is TextBox){accept();return true;}
                return false;
            }
            public void Dispose(){}
        }
    }

    static class DesignMessage {
        public static DialogResult Show(IWin32Window owner,string message,string title="Worldbook",MessageBoxButtons buttons=MessageBoxButtons.OK,MessageBoxIcon icon=MessageBoxIcon.None,MessageBoxDefaultButton defaultButton=MessageBoxDefaultButton.Button1){
            var control=owner as Control;
            if(control==null){Console.Error.WriteLine(message);return DialogResult.Cancel;}
            using(var label=new Label{Text=message,Dock=DockStyle.Fill,Padding=new Padding(0,8,0,0),AutoEllipsis=false,UseMnemonic=false}){
                var results=buttons==MessageBoxButtons.YesNoCancel?new[]{DialogResult.Yes,DialogResult.No,DialogResult.Cancel}:buttons==MessageBoxButtons.YesNo?new[]{DialogResult.Yes,DialogResult.No}:new[]{DialogResult.OK};
                return InlineDialog.Show(control,title,label,520,240,results);
            }
        }
        public static DialogResult Show(string message,string title,MessageBoxButtons buttons,MessageBoxIcon icon){return Show(null,message,title,buttons,icon);}
    }

    sealed class ActionButton : Button {
        readonly Timer timer=new Timer {Interval=16};
        readonly Stopwatch clock=new Stopwatch();
        bool primary;
        public bool TabAppearance{get;set;}
        public bool Selected{
            get{return primary;}
            set{if(primary==value)return;primary=value;Animate(target);}
        }
        double from,level,target;
        double selectionFrom,selectionLevel;
        bool pressed;
        public ActionButton(bool solid) {
            primary=solid;selectionLevel=solid?1:0; FlatStyle=FlatStyle.Flat; FlatAppearance.BorderSize=0;
            DoubleBuffered=true; AutoSize=true; AutoSizeMode=AutoSizeMode.GrowAndShrink;
            Margin=new Padding(0,0,8,0); Cursor=Cursors.Hand;
            timer.Tick+=delegate {
                double t=Math.Min(1,clock.Elapsed.TotalMilliseconds/150);
                level=target+(from-target)*(1-t)*(1-t);
                double selected=primary?1:0;
                selectionLevel=selected+(selectionFrom-selected)*(1-t)*(1-t);
                Invalidate(); if(t==1)timer.Stop();
            };
        }
        void Animate(double next) {
            if(IsDisposed||Disposing)return;
            from=level;target=next;selectionFrom=selectionLevel;
            if(!SystemInformation.IsMenuAnimationEnabled){level=next;selectionLevel=primary?1:0;Invalidate();return;}
            clock.Restart();timer.Start();
        }
        protected override void OnMouseEnter(EventArgs e){base.OnMouseEnter(e);Animate(1);}
        protected override void OnMouseLeave(EventArgs e){base.OnMouseLeave(e);pressed=false;Animate(0);}
        protected override void OnMouseDown(MouseEventArgs e){pressed=true;base.OnMouseDown(e);Invalidate();}
        protected override void OnMouseUp(MouseEventArgs e){pressed=false;base.OnMouseUp(e);Invalidate();}
        public override Size GetPreferredSize(Size proposed){var s=TextRenderer.MeasureText(Text,Font);return new Size(s.Width+26,s.Height+17);}
        protected override void OnPaint(PaintEventArgs e) {
            var g=e.Graphics;g.Clear(Parent==null?Design.Canvas:Parent.BackColor); g.SmoothingMode=SmoothingMode.AntiAlias;
            var r=new Rectangle(1,1,Width-3,Height-3);
            Color background=Parent==null?Design.Canvas:Parent.BackColor;
            Color fill=TabAppearance?Design.Mix(background,Design.Focus,selectionLevel):primary?Design.Primary:Design.Surface;
            fill=Design.Mix(fill,TabAppearance?Design.Focus:primary?Color.FromArgb(119,54,30):Design.Focus,pressed?1:level);
            if(!Enabled)fill=Design.Canvas;
            using(var path=Design.Round(r,10))using(var b=new SolidBrush(fill))using(var pen=new Pen(TabAppearance?Design.Mix(fill,Design.Accent,selectionLevel):primary?fill:Design.Line)){
                g.FillPath(b,path);g.DrawPath(pen,path);
            }
            TextRenderer.DrawText(g,Text,Font,r,!Enabled?Design.Muted:TabAppearance?Design.Mix(Design.Ink,Design.Accent,selectionLevel):primary?Color.White:Design.Ink,
                TextFormatFlags.HorizontalCenter|TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine);
            if(Focused && ShowFocusCues) ControlPaint.DrawFocusRectangle(g,Rectangle.Inflate(r,-5,-5));
        }
        protected override void Dispose(bool disposing){if(disposing)timer.Dispose();base.Dispose(disposing);}
    }

    // An atlas cover, drawn at the current resolution.
    sealed class Cover : Panel {
        public Cover(){DoubleBuffered=true;BackColor=Design.Rail;ResizeRedraw=true;}
        protected override void OnPaint(PaintEventArgs e) {
            base.OnPaint(e);var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
            using(var bg=new LinearGradientBrush(ClientRectangle,Design.Rail,Color.FromArgb(102,66,50),12f))g.FillRectangle(bg,ClientRectangle);
            int x=Width-38,y=Height/2-12;
            using(var p=new Pen(Color.FromArgb(75,163,180,145),1)){
                for(int r=42;r<320;r+=22)g.DrawEllipse(p,x-r,y-r,2*r,2*r);
                g.DrawLine(p,x-190,y,x+180,y);g.DrawLine(p,x,y-180,x,y+180);
            }
            using(var b=new SolidBrush(Color.FromArgb(219,201,146))){
                g.FillPolygon(b,new[]{new Point(x,y-48),new Point(x+7,y-6),new Point(x+31,y),new Point(x+7,y+6),
                    new Point(x,y+48),new Point(x-7,y+6),new Point(x-31,y),new Point(x-7,y-6)});
            }
        }
    }
}
