using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Worldbook {
    // Both the document and its text fields use the same thumb, in pixels or lines.
    sealed class ScrollThumb : Control {
        int content, page, position, grab;
        bool hover;
        public event Action<int> Requested;
        public int Limit {get{return Math.Max(0,content-page);}}
        public int Position {get{return position;}}
        public ScrollThumb(){
            Width=14;TabStop=false;AccessibleRole=AccessibleRole.ScrollBar;
            SetStyle(ControlStyles.UserPaint|ControlStyles.OptimizedDoubleBuffer|ControlStyles.ResizeRedraw,true);
        }
        public void UpdateRange(int total,int visible,int offset){
            total=Math.Max(0,total);visible=Math.Max(1,visible);
            offset=Math.Max(0,Math.Min(Math.Max(0,total-visible),offset));
            if(content==total&&page==visible&&position==offset)return;
            content=total;page=visible;position=offset;
            Visible=Limit>0;Invalidate();
        }
        Rectangle Thumb {
            get {
                int track=Math.Max(1,Height-4);
                int length=Math.Min(track,Math.Max(18,(int)((long)track*page/Math.Max(1,content))));
                int y=2+(int)((long)(track-length)*position/Math.Max(1,Limit));
                return new Rectangle(3,y,Math.Max(1,Width-6),length);
            }
        }
        protected override void OnPaint(PaintEventArgs e){
            e.Graphics.Clear(Parent.BackColor);e.Graphics.SmoothingMode=SmoothingMode.AntiAlias;
            var r=Thumb;
            using(var shape=Design.Round(r,r.Width/2))
            using(var brush=new SolidBrush(hover||Capture?Design.Accent:Design.ScrollGrip))e.Graphics.FillPath(brush,shape);
        }
        void Request(int value){if(Requested!=null)Requested(Math.Max(0,Math.Min(Limit,value)));}
        protected override void OnMouseDown(MouseEventArgs e){
            base.OnMouseDown(e);if(e.Button!=MouseButtons.Left)return;
            var r=Thumb;
            if(e.Y>=r.Top&&e.Y<r.Bottom){grab=e.Y-r.Top;Capture=true;}
            else Request(position+(e.Y<r.Top?-page:page));
            Invalidate();
        }
        protected override void OnMouseMove(MouseEventArgs e){
            base.OnMouseMove(e);if(Capture)
                Request((int)Math.Round((e.Y-grab-2)*(double)Limit/Math.Max(1,Height-4-Thumb.Height)));
        }
        protected override void OnMouseUp(MouseEventArgs e){base.OnMouseUp(e);Capture=false;Invalidate();}
        protected override void OnMouseEnter(EventArgs e){base.OnMouseEnter(e);hover=true;Invalidate();}
        protected override void OnMouseLeave(EventArgs e){base.OnMouseLeave(e);hover=false;Invalidate();}
    }

    sealed class NoteBox : TextBox {
        const int LineCount=0xBA, FirstLine=0xCE, LineScroll=0xB6, GetRect=0xB2;
        [StructLayout(LayoutKind.Sequential)] struct BoundsRect {public int Left,Top,Right,Bottom;}
        [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr hwnd,int message,IntPtr w,IntPtr l);
        [DllImport("user32.dll",EntryPoint="SendMessageW")] static extern IntPtr ReadRect(IntPtr hwnd,int message,IntPtr w,ref BoundsRect rect);
        public readonly ScrollThumb Bar=new ScrollThumb{Dock=DockStyle.Right,AccessibleName="Прокрутка текста"};
        bool pending;
        public NoteBox(){
            Multiline=true;WordWrap=true;ScrollBars=ScrollBars.None;
            Bar.Requested+=ScrollToLine;
        }
        int Read(int message){return (int)SendMessage(Handle,message,IntPtr.Zero,IntPtr.Zero);}
        public void ScrollToLine(int line){
            SendMessage(Handle,LineScroll,IntPtr.Zero,(IntPtr)(line-Read(FirstLine)));SyncRange();
        }
        public void SyncRange(){
            if(!IsHandleCreated||Height<2||Bar.IsDisposed)return;
            var rect=new BoundsRect();ReadRect(Handle,GetRect,IntPtr.Zero,ref rect);
            int height=TextRenderer.MeasureText("Ag",Font,Size.Empty,TextFormatFlags.NoPadding|TextFormatFlags.SingleLine).Height;
            Bar.UpdateRange(Read(LineCount),Math.Max(1,(rect.Bottom-rect.Top)/Math.Max(1,height)),Read(FirstLine));
        }
        protected override void WndProc(ref Message m){
            base.WndProc(ref m);
            // Native edit controls can scroll the caret on typing, selection or navigation.
            if(!pending && IsHandleCreated && !IsDisposed && Bar!=null &&
                (m.Msg==0xF||m.Msg==5||m.Msg==0x0C||m.Msg==0x100||m.Msg==0x102||m.Msg==0xB1)){
                pending=true;BeginInvoke((Action)delegate{pending=false;SyncRange();});
            }
        }
    }

    sealed class SheetViewport : Panel, IMessageFilter {
        readonly Panel clip=new Panel{Dock=DockStyle.Fill};
        readonly ScrollThumb bar=new ScrollThumb{Dock=DockStyle.Right,AccessibleName="Прокрутка анкеты"};
        Control sheet;
        int offset,remainder;
        bool arranging;
        public SheetViewport(){
            Controls.Add(clip);Controls.Add(bar);
            bar.Requested+=ScrollTo;
            clip.SizeChanged+=delegate{Arrange();};
        }
        public void SetSheet(Control value){
            sheet=value;sheet.Dock=DockStyle.None;sheet.AutoSize=false;clip.Controls.Add(sheet);
            sheet.SizeChanged+=delegate{Arrange();};Arrange();
        }
        public void RefreshLayout(){Arrange();}
        void Arrange(){
            if(arranging||sheet==null)return;
            arranging=true;
            try{
                // Reserve the gutter across the overflow threshold so wrapping stays stable.
                sheet.Width=Math.Max(1,ClientSize.Width-bar.Width);
                sheet.Height=sheet.GetPreferredSize(new Size(sheet.Width,0)).Height;
                ScrollTo(offset);
            }finally{arranging=false;}
        }
        public void ScrollTo(int value){
            if(sheet==null)return;
            offset=Math.Max(0,Math.Min(value,sheet.Height-clip.ClientSize.Height));
            sheet.Top=-offset;bar.UpdateRange(sheet.Height,clip.ClientSize.Height,offset);
        }
        public void Reveal(Control c){
            if(!Visible||!c.IsHandleCreated)return;
            int y=clip.PointToClient(c.PointToScreen(Point.Empty)).Y;
            if(y<0)ScrollTo(offset+y-6);
            else if(y+c.Height>clip.Height)ScrollTo(offset+y+c.Height-clip.Height+6);
        }
        protected override void OnHandleCreated(EventArgs e){base.OnHandleCreated(e);Application.AddMessageFilter(this);}
        protected override void OnHandleDestroyed(EventArgs e){Application.RemoveMessageFilter(this);base.OnHandleDestroyed(e);}
        public bool PreFilterMessage(ref Message m){
            if(m.Msg!=0x20A||!Visible||!Enabled||Form.ActiveForm!=FindForm())return false;
            long xy=m.LParam.ToInt64();var screen=new Point((short)xy,(short)(xy>>16));
            if(!ClientRectangle.Contains(PointToClient(screen)))return false;
            int lines=SystemInformation.MouseWheelScrollLines;if(lines==0)return true;
            remainder+=(short)(m.WParam.ToInt64()>>16);
            int ticks=remainder/120;remainder%=120;if(ticks==0)return true;
            Control hit=this;
            SheetViewport nested=null;
            while(true){
                var child=hit.GetChildAtPoint(hit.PointToClient(screen),GetChildAtPointSkip.Invisible);
                if(child==null)break;
                hit=child;
                if(hit is SheetViewport)nested=(SheetViewport)hit;
            }
            var note=hit as NoteBox;
            if(note==null && hit is ScrollThumb && hit.Parent!=null)
                foreach(Control sibling in hit.Parent.Controls)if(sibling is NoteBox)note=(NoteBox)sibling;
            if(note!=null){
                note.SyncRange();
                int target=Math.Max(0,Math.Min(note.Bar.Limit,note.Bar.Position-ticks*(lines<0?Math.Max(1,note.Height/note.Font.Height):lines)));
                if(target!=note.Bar.Position){note.ScrollToLine(target);return true;}
            }
            if(nested!=null&&((ticks>0&&nested.offset>0)||(ticks<0&&nested.offset<nested.bar.Limit)))return false;
            int next=Math.Max(0,Math.Min(bar.Limit,offset-ticks*(lines<0?clip.Height:Font.Height*lines)));
            if(next==offset)return false;
            ScrollTo(next);return true;
        }
    }
}
