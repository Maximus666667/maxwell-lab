"""Serve existing static files; no build or dependencies."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import argparse
p=argparse.ArgumentParser()
p.add_argument('--port',type=int,default=8000)
a=p.parse_args()
root=Path(__file__).resolve().parents[1]/'dist'
print(f'http://127.0.0.1:{a.port} (Ctrl+C to stop)',flush=True)
ThreadingHTTPServer(('127.0.0.1',a.port),partial(SimpleHTTPRequestHandler,directory=str(root))).serve_forever()
