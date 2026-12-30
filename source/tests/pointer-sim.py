# SPDX-License-Identifier: GPL-3.0-or-later
# Clicks and movements of a pretend mouse through the real TextProbe.cs, main.cjs and popup-session.cjs (the real mouse,
# the screen and the installed program are not touched). About 45 s:  python pointer-sim.py <YomiDesktop.exe> [source folder]
# SIM_ONLY=<text> runs only the trials with that text in the name.
import sys,re,subprocess,os,json,time,tempfile,shutil
here=os.path.dirname(os.path.abspath(__file__));app=os.path.abspath(sys.argv[1]);root=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else os.path.join(here,'..'))
src=os.path.join(root,'native');work_dir=tempfile.mkdtemp(prefix='yomi-sim-');out=os.path.join(work_dir,'TextProbeSim.exe')
sys.stdout.reconfigure(encoding='utf-8')
s=open(os.path.join(src,'TextProbe.cs'),encoding='utf-8-sig').read()
def drop(name):
    global s
    n=len(re.findall(r'^\s*\[DllImport[^\n]*\b'+name+r'\([^\n]*\n',s,re.M))
    s=re.sub(r'^\s*\[DllImport[^\n]*\b'+name+r'\([^\n]*\n','',s,count=1,flags=re.M);assert n>=1,name
for f in ['SetWindowsHookEx','UnhookWindowsHookEx','CallNextHookEx','GetCursorPos','GetAsyncKeyState','WindowFromPoint','GetAncestor','GetForegroundWindow','GetClipCursor']:drop(f)
fake='''
    static IntPtr SetWindowsHookEx(int id,KeyboardHook c,IntPtr m,uint t){return new IntPtr(1);}
    static bool UnhookWindowsHookEx(IntPtr h){return true;}
    static IntPtr CallNextHookEx(IntPtr h,int c,IntPtr m,IntPtr d){return IntPtr.Zero;}
    static object fakeLock=new object();static int fx=2000,fy=1300,fdelay=150;static IntPtr W=new IntPtr(0x7ffffff0);
    static bool GetCursorPos(out POINT p){lock(fakeLock)p=new POINT{X=fx,Y=fy};return true;}
    static volatile bool fframe=false;static volatile int fkey=0;static short GetAsyncKeyState(int k){return fframe&&(k==0x10||k==0x11)||k==fkey&&fkey!=0?(short)-32768:(short)0;}
    static IntPtr WindowFromPoint(POINT p){return W;}
    static IntPtr GetAncestor(IntPtr h,uint f){return h;}
    static IntPtr GetForegroundWindow(){return W;}
    static bool GetClipCursor(out RECT r){r=new RECT();return false;}
    static void Fake(Dictionary<string,object> d){
        if(d.ContainsKey("delay"))fdelay=Convert.ToInt32(d["delay"]);
        if(d.ContainsKey("x"))lock(fakeLock){fx=Convert.ToInt32(d["x"]);fy=Convert.ToInt32(d["y"]);}
        if(d.ContainsKey("key"))fkey=Convert.ToInt32(d["key"]);
        if(d.ContainsKey("frame"))fframe=Convert.ToBoolean(d["frame"]);
        if(d.ContainsKey("button")){bool down=Convert.ToBoolean(d["button"]);IntPtr m=Marshal.AllocHGlobal(32);for(int i=0;i<8;i++)Marshal.WriteInt32(m,i*4,0);Marshal.WriteInt32(m,8,2<<16);OnMouse(0,new IntPtr(down?0x20B:0x20C),m);Marshal.FreeHGlobal(m);}
    }
    // Rows of text: 26x26 px characters, one row every 60 px starting at y=200, x from 400 to 400+26*30.
    static object FakeRead(int x,int y){
        Thread.Sleep(fdelay);const string alphabet="今日天気良散歩行思彼女見手紙書読本買店入出会話学校先生友達食";
        if(fdelay==999)throw new InvalidOperationException();
        int row=(y-200)/60,ry=(y-200)-row*60,col=(x-400)/26;if(y<200||x<400||ry>=26||col>=30||row>5)return null;
        string line=alphabet.Substring(row)+alphabet.Substring(0,row);
        return new{kind="text",text=line,offset=col,query=line.Substring(col),x=x,y=y,rect=new{x=400+col*26,y=200+row*60,width=26,height=26},source="game",title="t",hwnd=W.ToInt64(),pid=4,provider="OCR.PP-OCRv6"};
    }
'''
s=s.replace('public static class TextProbe {\n','public static class TextProbe {\n'+fake,1)
s,n=re.subn(r'public static object ReadPoint\(int x,int y,long gesture=0\) \{','public static object ReadPoint(int x,int y,long gesture=0) { if(fdelay>=0)return FakeRead(x,y);',s);assert n==1
s,n=re.subn(r'(var d=json\.Deserialize<Dictionary<string,object>>\(line\);)',r'\1if(d.ContainsKey("fake")){Fake((Dictionary<string,object>)d["fake"]);continue;}',s);assert n==1
s,n=re.subn(r'var state=OcrReader\.GetStatus\(\);Send\(new\{kind="ocr-ready",available=state\.available,language=state\.language\}\);','Send(new{kind="ocr-ready",available=true,language="ja"});',s);assert n==1
s,n=re.subn(r'static object OcrRegion\(int left,int top,int width,int height\)\{',r'\g<0>if(fdelay>=0)return FakeRead(left+width/2,top+height/2);',s);assert n==1
work=out+'.cs';open(work,'w',encoding='utf-8').write(s)
fw=os.environ['WINDIR']+r'\Microsoft.NET\Framework64\v4.0.30319'
subprocess.check_call([fw+r'\csc.exe','/nologo','/target:exe','/out:'+out,'/r:System.Web.Extensions.dll','/r:Accessibility.dll','/r:'+fw+r'\WPF\WindowsBase.dll','/r:'+fw+r'\WPF\UIAutomationClient.dll','/r:'+fw+r'\WPF\UIAutomationTypes.dll',work]+[os.path.join(src,f) for f in ['AccessibleTextReader.cs','ModernTextReader.cs','OcrLayout.cs','OcrReader.cs']])
N=10;t=time.time()  # the parts mostly wait, so they run side by side
ps=[subprocess.Popen([app,os.path.join(here,'pointer-sim.cjs'),root,out],env={**os.environ,'ELECTRON_RUN_AS_NODE':'1','SHARD':f'{i}/{N}','SIM_DATA':work_dir},stdout=subprocess.PIPE,stderr=subprocess.STDOUT) for i in range(N)]
rows={};broken=False
for p in ps:
    for line in p.communicate()[0].decode('utf-8').splitlines():
        try:name,ok,total,bad=json.loads(line)
        except ValueError:print('??',line);broken=True;continue
        r=rows.setdefault(name,[0,0,[]]);r[0]+=ok;r[1]+=total;r[2]+=bad
    broken|=p.returncode!=0
for name,(ok,total,bad) in rows.items():print(f'{ok}/{total}'.ljust(7),name,('  NO: '+'  '.join(bad[:8])) if bad else '')
good,total=sum(r[0] for r in rows.values()),sum(r[1] for r in rows.values());print(f'TOTALE {good}/{total} in {time.time()-t:.0f}s')
shutil.rmtree(work_dir,ignore_errors=True);sys.exit(broken or good!=total)
