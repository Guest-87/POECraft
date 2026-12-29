"""Cache the display fonts from their original providers for offline WebView use."""
from io import BytesIO
from pathlib import Path
import os
import re
import shutil
from urllib.request import Request, urlopen
from urllib.parse import urljoin
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'web' / 'fonts-cache'
CACHE.mkdir(parents=True, exist_ok=True)
FONTIN_PAGE = 'https://www.exljbris.com/fontin.html'
NOTO_ROOT = 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstc/'
FONTIN_NAMES = ['Fontin-Regular.ttf', 'Fontin-SmallCaps.ttf', 'Fontin-Bold.ttf', 'ReadMe.txt']


def download(url):
    with urlopen(Request(url, headers={'User-Agent': 'POECraft/0.1'}), timeout=45) as response:
        return response.read()


def main():
    if not all((CACHE / name).is_file() for name in FONTIN_NAMES):
        page = download(FONTIN_PAGE).decode('utf-8', 'replace')
        link = re.search(r'href=["\']([^"\']*fontin2_pc\.zip)["\']', page, re.I)
        if not link:
            raise RuntimeError('Fontin 官方下載網址已變更')
        url = urljoin(FONTIN_PAGE, link.group(1)).replace('http://', 'https://', 1)
        with ZipFile(BytesIO(download(url))) as package:
            for name in FONTIN_NAMES:
                (CACHE / name).write_bytes(package.read(name))
    noto = CACHE / 'NotoSansTC.ttf'
    if not noto.is_file():
        installed = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts' / 'NotoSansTC-VF.ttf'
        if installed.is_file():
            shutil.copyfile(installed, noto)
        else:
            noto.write_bytes(download(NOTO_ROOT + 'NotoSansTC%5Bwght%5D.ttf'))
    license_file = CACHE / 'NotoSansTC-OFL.txt'
    if not license_file.is_file():
        license_file.write_bytes(download(NOTO_ROOT + 'OFL.txt'))
    for name in FONTIN_NAMES[:3] + ['NotoSansTC.ttf']:
        path = CACHE / name
        with path.open('rb') as font:
            if font.read(4) not in (b'\x00\x01\x00\x00', b'OTTO', b'ttcf'):
                raise RuntimeError(f'字型格式無效: {name}')
    print('離線字型已備妥: Fontin、Fontin SmallCaps、Noto Sans TC')


if __name__ == '__main__':
    main()
