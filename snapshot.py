"""Package the workbook and dashboard rows from the same published snapshot."""
import json
import sys
import urllib.request
import zipfile
from io import BytesIO
from pathlib import Path

SOURCE = 'https://qatar-south-wo-sla.zaid718461.chatgpt.site'
def fetch(path):
    with urllib.request.urlopen(SOURCE+path,timeout=60) as response:
        return response.read(), response.headers.get('ETag')
def main(target):
    for _ in range(3):
        data, version = fetch('/api/latest')
        excel, other = fetch('/report.xlsx')
        if version and version == other:
            break
    else:
        raise RuntimeError('Report changed during download')
    assert isinstance(json.loads(data)['rows'], list)
    with zipfile.ZipFile(BytesIO(excel)) as book:
        assert 'xl/workbook.xml' in book.namelist() and book.testzip() is None
    (target/'latest.json').write_bytes(data)
    (target/'Latest.xlsx').write_bytes(excel)
if __name__=='__main__':
    main(Path(sys.argv[1]))
