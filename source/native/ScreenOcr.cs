// SPDX-License-Identifier: GPL-3.0-or-later
using System;using System.Drawing;using System.Drawing.Drawing2D;using System.Drawing.Imaging;using System.IO;using System.Runtime.InteropServices;using System.Text;using System.Web.Script.Serialization;
public static class ScreenOcr {
    [StructLayout(LayoutKind.Sequential)]struct POINT{public int x,y;}
    [StructLayout(LayoutKind.Sequential)]struct RECT{public int left,top,right,bottom;}
    [StructLayout(LayoutKind.Sequential)]struct MONITORINFO{public int size;public RECT monitor,work;public uint flags;}
    [DllImport("user32.dll")]static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll")]static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll")]static extern IntPtr GetWindowDpiAwarenessContext(IntPtr window);
    [DllImport("user32.dll")]static extern IntPtr WindowFromPoint(POINT point);
    [DllImport("user32.dll")]static extern IntPtr GetAncestor(IntPtr window,uint flags);
    [DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr window,out RECT rect);
    [DllImport("user32.dll")]static extern bool PrintWindow(IntPtr window,IntPtr context,uint flags);
    [DllImport("user32.dll")]static extern IntPtr MonitorFromPoint(POINT point,uint flags);
    [DllImport("user32.dll")]static extern bool GetMonitorInfo(IntPtr monitor,ref MONITORINFO info);
    [DllImport("user32.dll")]static extern int GetSystemMetrics(int index);
    static JavaScriptSerializer json=new JavaScriptSerializer();
    static Rectangle cachedRect;static ulong cachedHash;static long cachedWindow,cachedGesture;static int cachedAt;
    static NeuralOcrReader.Model cachedModel;
    static void Send(object value){Console.WriteLine(json.Serialize(value));Console.Out.Flush();}
    static byte[] Pixels(Bitmap bitmap){
        var data=bitmap.LockBits(new Rectangle(0,0,bitmap.Width,bitmap.Height),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
        try{var bytes=new byte[bitmap.Width*bitmap.Height*4];for(int y=0;y<bitmap.Height;y++)Marshal.Copy(IntPtr.Add(data.Scan0,y*data.Stride),bytes,y*bitmap.Width*4,bitmap.Width*4);return bytes;}finally{bitmap.UnlockBits(data);}
    }
    static ulong Fingerprint(byte[] bytes){unchecked{ulong hash=1469598103934665603UL;for(int i=0;i<bytes.Length;i+=16){hash^=bytes[i];hash*=1099511628211UL;hash^=bytes[i+1];hash*=1099511628211UL;hash^=bytes[i+2];hash*=1099511628211UL;}return hash;}}
    static NeuralOcrReader.Model Recognize(Bitmap image,double x,double y){using(var stream=new MemoryStream()){image.Save(stream,ImageFormat.Png);return NeuralOcrReader.Recognize(stream.ToArray(),x,y);}}
    // The worker reads only the text under the pointer: reuse the cached result while it still covers the pointer,
    // otherwise ask again (the worker keeps the detections of the same pixels, so this only re-reads).
    static OcrLayout.Hit Lookup(Bitmap image,Rectangle crop,ulong hash,int x,int y,bool recent,long window,long gesture){
        if(recent&&crop==cachedRect&&hash==cachedHash&&cachedModel!=null){var cached=Find(cachedModel,x-crop.Left,y-crop.Top,crop.Left,crop.Top);if(cached!=null)return cached;}
        cachedModel=Recognize(image,x-crop.Left,y-crop.Top);cachedRect=crop;cachedHash=hash;cachedWindow=window;cachedGesture=gesture;cachedAt=Environment.TickCount;
        return Find(cachedModel,x-crop.Left,y-crop.Top,crop.Left,crop.Top);
    }
    // Windows enlarges programs that ignore the screen scale (many older games: 銀色、遥か draws 1280×720 and is shown at
    // 1600×900 with the screen at 125%), but PrintWindow returns them at their own size. The window's own size is its
    // rectangle as the window itself sees it; without this the pointer read the text 1.25× further from the window corner.
    static Size OwnSize(IntPtr window,Size shown){
        try{
            var previous=SetThreadDpiAwarenessContext(GetWindowDpiAwarenessContext(window));
            if(previous!=IntPtr.Zero)try{RECT own;if(GetWindowRect(window,out own)&&own.right>own.left&&own.bottom>own.top)return new Size(own.right-own.left,own.bottom-own.top);}
                finally{SetThreadDpiAwarenessContext(previous);}
        }catch(EntryPointNotFoundException){}  // Windows before 10 1607: no per-window scaling to undo
        return shown;
    }
    static bool CaptureWindow(IntPtr window,Rectangle crop,Bitmap image){
        RECT bounds;if(!GetWindowRect(window,out bounds))return false;
        var shown=new Size(bounds.right-bounds.left,bounds.bottom-bounds.top);if(shown.Width<1||shown.Height<1)return false;
        var own=OwnSize(window,shown);if((long)own.Width*own.Height>32000000)return false;
        using(var frame=new Bitmap(own.Width,own.Height,PixelFormat.Format32bppRgb)){
            bool captured;using(var g=Graphics.FromImage(frame)){var dc=g.GetHdc();try{captured=PrintWindow(window,dc,2);}finally{g.ReleaseHdc(dc);}}
            if(!captured)return false;
            using(var g=Graphics.FromImage(image)){
                if(own==shown)g.DrawImage(frame,new Rectangle(0,0,crop.Width,crop.Height),new Rectangle(crop.Left-bounds.left,crop.Top-bounds.top,crop.Width,crop.Height),GraphicsUnit.Pixel);
                else{  // enlarged by Windows: take the same area from the window's own pixels and enlarge it as on the screen
                    double sx=(double)own.Width/shown.Width,sy=(double)own.Height/shown.Height;
                    g.InterpolationMode=InterpolationMode.HighQualityBilinear;g.PixelOffsetMode=PixelOffsetMode.Half;
                    g.DrawImage(frame,new RectangleF(0,0,crop.Width,crop.Height),new RectangleF((float)((crop.Left-bounds.left)*sx),(float)((crop.Top-bounds.top)*sy),(float)(crop.Width*sx),(float)(crop.Height*sy)),GraphicsUnit.Pixel);
                }
            }
        }return true;
    }
    static OcrLayout.Hit Find(NeuralOcrReader.Model model,double x,double y,int originX,int originY){
        if(model==null||model.lines==null)return null;var hit=OcrLayout.Find(model.lines,x,y,model.angle,model.width,model.height);
        if(hit!=null){hit.rect.x+=originX;hit.rect.y+=originY;}return hit;
    }
    public static OcrLayout.Hit ReadScreen(int x,int y,long window,long gesture,bool captureWindow=true){
        var point=new POINT{x=x,y=y};var expected=new IntPtr(window);
        if(GetAncestor(WindowFromPoint(point),2)!=expected)return null;
        var monitor=new MONITORINFO{size=Marshal.SizeOf(typeof(MONITORINFO))};if(!GetMonitorInfo(MonitorFromPoint(point,2),ref monitor))return null;
        var bounds=new Rectangle(monitor.monitor.left,monitor.monitor.top,monitor.monitor.right-monitor.monitor.left,monitor.monitor.bottom-monitor.monitor.top);RECT wr;
        if(GetWindowRect(expected,out wr))bounds=Rectangle.Intersect(bounds,new Rectangle(wr.left,wr.top,wr.right-wr.left,wr.bottom-wr.top));
        if(bounds.Width<1||bounds.Height<1||!bounds.Contains(x,y))return null;
        int width=Math.Min(1000,bounds.Width),height=Math.Min(480,bounds.Height);  // 480 px tall: long vertical columns (manga) stay whole
        var crop=new Rectangle(Math.Max(bounds.Left,Math.Min(x-400,bounds.Right-width)),Math.Max(bounds.Top,Math.Min(y-240,bounds.Bottom-height)),width,height);
        bool recent=cachedWindow==window&&cachedGesture==gesture&&(uint)(Environment.TickCount-cachedAt)<1500;
        if(recent&&cachedRect.Contains(x,y)&&bounds.Contains(cachedRect))crop=cachedRect;
        using(var image=new Bitmap(crop.Width,crop.Height,PixelFormat.Format32bppArgb)){
            // Ask the source window for its pixels first: overlays/cursor effects
            // from other processes must not erase the character being pointed at.
            if(captureWindow&&CaptureWindow(expected,crop,image)){
                var hit=Lookup(image,crop,Fingerprint(Pixels(image)),x,y,recent,window,gesture);if(hit!=null){hit.capture="window";return hit;}
            }
            using(var g=Graphics.FromImage(image))g.CopyFromScreen(crop.Left,crop.Top,0,0,crop.Size,CopyPixelOperation.SourceCopy);
            var screenHit=Lookup(image,crop,Fingerprint(Pixels(image)),x,y,recent,window,gesture);if(screenHit!=null)screenHit.capture="screen";return screenHit;
        }
    }
    // A frame drawn by the user: read all the text inside, in reading order. The lookup starts at its first letter.
    static OcrLayout.Hit Region(Bitmap image,Rectangle frame){
        NeuralOcrReader.RegionText read;using(var stream=new MemoryStream()){image.Save(stream,ImageFormat.Png);read=NeuralOcrReader.Region(stream.ToArray());}
        if(read==null||String.IsNullOrEmpty(read.text))return null;
        int start=0;while(start<read.text.Length&&!Char.IsLetterOrDigit(read.text,start))start++;
        if(start>=read.text.Length)return null;
        return new OcrLayout.Hit{text=read.text,offset=start,query=read.text.Substring(start),rect=new OcrLayout.Box{x=frame.Left,y=frame.Top,width=frame.Width,height=frame.Height},approximate=false,confidence=1,capture="region"};
    }
    public static OcrLayout.Hit ReadRegion(int left,int top,int width,int height){
        var frame=Rectangle.Intersect(new Rectangle(left,top,Math.Min(width,1600),Math.Min(height,1600)),new Rectangle(GetSystemMetrics(76),GetSystemMetrics(77),GetSystemMetrics(78),GetSystemMetrics(79)));
        if(frame.Width<6||frame.Height<6)return null;
        using(var image=new Bitmap(frame.Width,frame.Height,PixelFormat.Format32bppArgb)){
            using(var g=Graphics.FromImage(image))g.CopyFromScreen(frame.Left,frame.Top,0,0,frame.Size,CopyPixelOperation.SourceCopy);
            return Region(image,frame);
        }
    }
    [MTAThread]public static void Main(string[] args){
        Console.InputEncoding=new UTF8Encoding(false);Console.OutputEncoding=new UTF8Encoding(false);try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch{}
        if(args.Length==1&&args[0]=="--status"){Send(NeuralOcrReader.Status());return;}
        if(args.Length==3&&(args[0]=="--point"||args[0]=="--screen-point")){int x=Int32.Parse(args[1]),y=Int32.Parse(args[2]);Send(ReadScreen(x,y,GetAncestor(WindowFromPoint(new POINT{x=x,y=y}),2).ToInt64(),1,args[0]=="--point"));return;}
        if(args.Length==4&&args[0]=="--image"){
            using(var original=new Bitmap(args[1]))using(var image=new Bitmap(original.Width,original.Height,PixelFormat.Format32bppArgb)){
                using(var g=Graphics.FromImage(image))g.DrawImageUnscaled(original,0,0);double px=Double.Parse(args[2],System.Globalization.CultureInfo.InvariantCulture),py=Double.Parse(args[3],System.Globalization.CultureInfo.InvariantCulture);Send(Find(Recognize(image,px,py),px,py,0,0));
            }return;
        }
        if(args.Length==2&&args[0]=="--image-region"){
            using(var original=new Bitmap(args[1]))using(var image=new Bitmap(original.Width,original.Height,PixelFormat.Format32bppArgb)){
                using(var g=Graphics.FromImage(image))g.DrawImageUnscaled(original,0,0);Send(Region(image,new Rectangle(0,0,image.Width,image.Height)));
            }return;
        }
        if(args.Length==5&&args[0]=="--region"){Send(ReadRegion(Int32.Parse(args[1]),Int32.Parse(args[2]),Int32.Parse(args[3]),Int32.Parse(args[4])));return;}
        string line;while((line=Console.ReadLine())!=null){try{
            if(line=="status"){Send(NeuralOcrReader.Status());continue;}
            var values=line.Split(' ');
            if(values.Length==5&&values[0]=="region"){Send(ReadRegion(Int32.Parse(values[1]),Int32.Parse(values[2]),Int32.Parse(values[3]),Int32.Parse(values[4])));continue;}
            Send(ReadScreen(Int32.Parse(values[0]),Int32.Parse(values[1]),Int64.Parse(values[2]),Int64.Parse(values[3])));
        }catch{Send(null);}}
    }
}
