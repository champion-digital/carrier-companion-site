#!/usr/bin/env python3
"""Local dev server with clean URLs (/product -> product.html) and byte ranges, so video can seek. Usage: python3 serve.py [port]"""
import http.server, os, re, sys
PORT=int(sys.argv[1]) if len(sys.argv)>1 else 8080
class H(http.server.SimpleHTTPRequestHandler):
    left=None
    def translate_path(self, path):
        p=super().translate_path(path.split('?')[0])
        if not os.path.exists(p) and os.path.exists(p+'.html'): return p+'.html'
        return p
    def send_head(self):
        self.left=None
        p=self.translate_path(self.path)
        m=re.match(r'bytes=(\d*)-(\d*)$',self.headers.get('Range') or '')
        if not m or not any(m.groups()) or not os.path.isfile(p): return super().send_head()
        size=os.path.getsize(p); a,b=m.groups()
        start=int(a) if a else max(size-int(b),0)
        end=min(int(b),size-1) if a and b else size-1
        if start>=size or end<start: self.send_error(416); return None
        f=open(p,'rb'); f.seek(start); self.left=end-start+1
        self.send_response(206)
        self.send_header('Content-Type',self.guess_type(p))
        self.send_header('Content-Range','bytes %d-%d/%d'%(start,end,size))
        self.send_header('Content-Length',str(self.left))
        self.end_headers()
        return f
    def copyfile(self, src, dst):
        if self.left is None: return super().copyfile(src,dst)
        n=self.left
        while n>0:
            buf=src.read(min(65536,n))
            if not buf: break
            dst.write(buf); n-=len(buf)
    def end_headers(self):
        self.send_header('Accept-Ranges','bytes')
        super().end_headers()
    def log_message(self,*a): pass
http.server.ThreadingHTTPServer(('',PORT),H).serve_forever()
