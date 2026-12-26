"""Dated TGJU reference prices, independent of the TradingView display widget."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from pathlib import Path
import json
import sys
from market_data import TEHRAN, PROFILE, daily, fetch, write_json

PROFILES = {
    'xag':'silver', 'wti':'oil', 'spx':'indices-gspc-indx',
    'ndx':'indices-ndx-indx', 'dji':'indices-dji-indx', 'rut':'indices-us2000-oanda',
    'sx5e':'indices-stoxx50e-indx', 'dax':'indices-gdaxi-indx', 'cac':'indices-fchi-indx',
    'ftse':'indices-uk100-pepperstone', 'mib':'indices-it40-icmarkets',
    'ibex':'indices-ibex-indx', 'smi':'indices-ssmi-indx',
    'n225':'indices-n225-indx', 'topix':'indices-topx-indx',
}

def observation(key):
    try:
        slug = PROFILES[key]
        today = datetime.now(TEHRAN).date()
        start = (today - timedelta(days=4)).isoformat()
        url = PROFILE + slug
        try:
            rows = daily(fetch(url + '?day=' + today.isoformat()))
            if rows[-1][0] < start:
                raise ValueError('Stale series')
        except (ValueError, OSError, IndexError):
            rows = daily(fetch(url))
        day, value = max((d, v) for d, v in rows if start <= d <= today.isoformat())
        return {'date':day, 'value':value, 'profile':slug}
    except Exception as exc:
        print(key, type(exc).__name__)
        return None

if __name__ == '__main__':
    dest = Path(sys.argv[1]) / 'calculator-prices.json'
    cached = json.loads(dest.read_text()) if dest.exists() else {}
    with ThreadPoolExecutor(4) as pool:
        for key, row in zip(PROFILES, pool.map(observation, PROFILES)):
            if row and row['date'] >= cached.get(key, {}).get('date',''):
                cached[key] = row
    if not cached:
        raise SystemExit('No reference prices')
    print('Calculator references:', len(cached))
    write_json(dest, cached)
