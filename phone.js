const q = new URLSearchParams(location.search), box = document.querySelector('div'), y = (q.get('y') || '0').split(',');
box.style.cssText = 'display:flex;gap:6px';
setTimeout(() => (q.get('p') || '').split(',').forEach((p, i) => { const f = document.createElement('iframe'); f.width = +(q.get('w') || 375); f.height = 860; f.style.cssText = 'border:1px solid #999;flex:none'; f.src = '/' + (p ? '#/' + p : ''); box.append(f);
  f.onload = () => setTimeout(() => { const d = f.contentDocument.documentElement; f.contentWindow.scrollTo(0, +(y[i] ?? y[0])); f.title = p + ' ' + d.scrollWidth + '/' + d.clientWidth + ' h' + d.scrollHeight; document.title = [...document.querySelectorAll('iframe')].map((x) => x.title).join(', '); }, 1500); }), 5000);
