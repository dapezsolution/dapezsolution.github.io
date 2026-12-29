"""Refresh only the dated index, preserving currency timestamps and history."""
import sys
import json
from datetime import datetime, timezone
from pathlib import Path
from market_data import update_index, write_json

def sync(path, root, now):
    previous=json.loads(path.read_text())
    rows, meta=update_index(previous,root,now)
    if meta.get('stale'):
        raise ValueError('Index validation failed, retained previous session')
    latest=max(p.name for p in (root/'reports').glob('tse-????-??-??.html'))
    if latest!=f"tse-{meta['session']}.html":
        raise ValueError('Latest report and daily log are out of sync')
    print('Verified TEDPIX:',rows[-1])
    if rows!=list(map(tuple,previous['ted'])) or meta!=previous.get('ted_meta'):
        previous.update(ted=rows,ted_meta=meta)
        write_json(path,previous)

if __name__=='__main__':
    sync(Path(sys.argv[1]),Path(__file__).resolve().parents[1],datetime.now(timezone.utc))
