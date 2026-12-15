from pathlib import Path
import re
from base64 import b64encode
root = Path(__file__).resolve().parent
for page, target in [('classic.html', 'Tidepool-classic.html'), ('survival.html', 'Tidepool-v2.html'), ('index.html', 'Tidepool.html')]:
    html = (root / page).read_text()
    html = re.sub(r'<script src="(.+?\.js)"></script>', lambda m: '<script>\n' + (root / m[1]).read_text() + '\n</script>',html)
    html = re.sub(r'<link rel="stylesheet" href="(.+?\.css)">',lambda m:'<style>\n' + (root / m[1]).read_text() + '\n</style>',html)
    if page == 'index.html':
        icon = b64encode((root / 'icon.svg').read_bytes()).decode()
        html = html.replace('href="icon.svg"', f'href="data:image/svg+xml;base64,{icon}"')
    html = html.replace('href="classic.html"', 'href="Tidepool-classic.html"').replace('href="survival.html"', 'href="Tidepool-v2.html"')
    (root.parent / target).write_text(html)
