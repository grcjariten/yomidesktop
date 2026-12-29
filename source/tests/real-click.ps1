# One real left click at a physical screen point (with -dx, a drag that many pixels to the right), only if the window there belongs to the given program.
# The mouse then goes back where it was. Prints "clicked <window class>" or "not ours".
param([int]$x,[int]$y,[uint32]$pid0,[int]$dx=0)
Add-Type @'
using System;using System.Text;using System.Threading;using System.Runtime.InteropServices;
public class RealClick{
  [StructLayout(LayoutKind.Sequential)]public struct PT{public int x,y;}
  [DllImport("user32.dll")]static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")]static extern IntPtr WindowFromPoint(PT p);
  [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
  [DllImport("user32.dll")]static extern int GetClassName(IntPtr h,StringBuilder s,int n);
  [DllImport("user32.dll")]static extern bool GetCursorPos(out PT p);
  [DllImport("user32.dll")]static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")]static extern void mouse_event(uint f,uint x,uint y,uint d,IntPtr e);
  public static string Run(int x,int y,uint pid,int dx){
    SetThreadDpiAwarenessContext(new IntPtr(-4));
    var h=WindowFromPoint(new PT{x=x,y=y});uint owner;GetWindowThreadProcessId(h,out owner);if(owner!=pid)return "not ours";
    var name=new StringBuilder(99);GetClassName(h,name,99);PT old;GetCursorPos(out old);
    SetCursorPos(x,y);Thread.Sleep(30);mouse_event(2,0,0,0,IntPtr.Zero);Thread.Sleep(30);for(int i=1;i<=8&&dx!=0;i++){SetCursorPos(x+dx*i/8,y);Thread.Sleep(15);}mouse_event(4,0,0,0,IntPtr.Zero);Thread.Sleep(30);SetCursorPos(old.x,old.y);
    return "clicked "+name;
  }
}
'@
[RealClick]::Run($x,$y,$pid0,$dx)
