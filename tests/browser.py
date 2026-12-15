from playwright.sync_api import sync_playwright
from pathlib import Path
import os, threading, http.server, functools
root=Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'docs')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('LAB_URL',f'http://127.0.0.1:{server.server_port}/')
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-proxy-server','--no-sandbox'])
 p=b.new_page(viewport=dict(width=1440,height=960));p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url);p.wait_for_timeout(400);p.set_default_timeout(6000)
 import math
 p.evaluate('playing=false;frame=.68;paint()')
 p.click('header button');p.fill('#query','centroid');assert p.locator('dt:visible').count()==1;p.keyboard.press('Escape')
 p.evaluate("""async()=>{let c=document.createElement('canvas');c.width=c.height=200;let g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,200,200);g.fillStyle='black';g.fillRect(20,20,44,44);g.fillStyle='white';g.fillRect(22,22,40,40);window.img=c.toDataURL()}""")
 import base64
 p.set_input_files('#pick',dict(name='square.png',mimeType='image/png',buffer=base64.b64decode(p.evaluate('img.split(",")[1]'))))
 p.wait_for_function('document.getElementById("filename").textContent==="square.png"',timeout=10000)
 p.fill('#cal','0.5')
 print(p.evaluate('[cal.value,keybox.open,document.activeElement.id,typeof cal.oninput]'))
 a=p.evaluate('exportsData[0]');print(a)
 assert len(a)==2 and a[1][2]==400 and abs(a[1][3]-40/math.sqrt(math.pi))<1e-6
 p.click('#table input');assert p.evaluate('exportsData[0][1][1]')==False
 p.click('#table input');p.click('#scatter circle');assert p.evaluate('focusID')==1
 p.click('#table input')
 p.evaluate("openPanel('project')")
 p.fill('#sample','Coupon A')
 p.click('text=Pin current field')
 with p.expect_download() as dl:p.click('text=Save project')
 path=dl.value.path()
 p.click('#project .close')
 p.evaluate('demo()')
 assert p.locator('#ft select').count()>0
 p.locator('#ft select').first.select_option('Flagged')
 assert p.evaluate("exportsData[1][1][5]")=='Flagged'
 p.evaluate("openPanel('project')")
 p.set_input_files('#restore',str(path))
 p.wait_for_selector('#project',state='hidden')
 assert p.evaluate("sample.value==='Coupon A'&&!exportsData[0][1][1]&&exportsData[0][1][2]===400")
 for action in ['csv()','csv(true)','snapshot()','save()']:
  with p.expect_download() as dl:p.evaluate(action)
  assert dl.value.path().stat().st_size>20
 p.evaluate("demo();playing=false;frame=.55;paint()")
 p.set_viewport_size(dict(width=390,height=844))
 assert p.evaluate("document.documentElement.scrollWidth<=390"),p.evaluate('document.documentElement.scrollWidth')
 p.set_viewport_size(dict(width=1440,height=960))
 p.evaluate("openPanel('exporter'); window.print=()=>{};printRun()")
 assert len(p.pdf(format='A4'))>10000
 assert not errors,errors
 p.goto(url)
 p.click('text=Wave lab')
 p.wait_for_selector('#speed')
 assert p.inner_text('#speed')=='5047.5 m/s',p.inner_text('#speed')
 p.click('#play'); p.wait_for_timeout(300);p.click('#play')
 assert float(p.input_value('#time'))>520
 p.select_option('#shape','Square')
 for key,lines in [('obj',647),('csv',202)]:
  with p.expect_download() as saved:p.click('#'+key)
  assert len(saved.value.path().read_text().splitlines())==lines
 p.set_viewport_size(dict(width=390,height=844))
 assert p.evaluate('document.documentElement.scrollWidth<=390')
 assert not errors,errors
 for path in ['index.html','waves.html','materials.html']:
  p.goto(url+path)
  assert p.locator('details[open]').count()==0
  p.locator('summary').first.click()
  assert p.locator('details[open]').count()==1
  if path=='index.html':
   p.locator('summary').first.click()
   p.pdf()
   assert not p.locator('details[open]').count()
 assert p.evaluate("document.documentElement.scrollWidth<=390")
 p.set_viewport_size(dict(width=1440,height=950))
 p.click('#reset')
 assert abs(p.evaluate('rows[100][1]')-(20+100*math.exp(-math.pi**2*45*2/(7800*500*.01**2))))<1e-8
 p.click('text=Grain growth')
 p.locator('input').last.fill('60')
 assert abs(p.evaluate('rows[100][1]')-30)<1e-9
 p.locator('input').first.fill('40')
 assert p.is_disabled('#download')
 p.click('text=Two-phase stiffness')
 assert p.evaluate('rows[50][1]')==135
 assert abs(p.evaluate('rows[50][2]')-2/(1/200+1/70))<1e-8
 with p.expect_download() as file:p.click('#download')
 assert len(file.value.path().read_text().splitlines())==102
 assert not errors,errors
 b.close()
 print('All browser checks passed')
