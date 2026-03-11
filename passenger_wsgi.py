import sys
import os

INTERP = "/var/www/u3487680/data/www/dom-parfumerii.ru/flaskenv/bin/python"

if sys.executable != INTERP:
    os.execl(INTERP, INTERP, *sys.argv)

sys.path.append(os.getcwd())

try:
    from app import app as application
except Exception as e:
    print(f"Error importing app: {e}")
    raise