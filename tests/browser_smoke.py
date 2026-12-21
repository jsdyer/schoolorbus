"""Run offline project-subpath checks, including mocked official responses and failures."""
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT/'browser-checks'
CORS = {'Access-Control-Allow-Origin':'*'}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def city():
    now = datetime.now(timezone.utc)
    forecast = [{'timestamp': (now.replace(minute=0,second=0,microsecond=0)+timedelta(hours=offset)).isoformat(),
                 'condition': {'en':'Rain'}, 'temperature': {'value': {'en':5},'units':{'en':'C'}}}
                for offset in range(1,25)]
    return {'properties': {'lastUpdated':now.isoformat(),'identifier':'ns-19','name':{'en':'Halifax'},
                           'hourlyForecastGroup':{'hourlyForecasts':forecast}}}


def exercise(page, base):
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    card = '<h3><span class="field--name-field-no-cancellations-title">No cancellations</span></h3>'
    def notice(route):
        if not card:
            return route.abort()
        route.fulfill(content_type='text/html',headers=CORS,
                      body='<main><div class="cancellation-content-block">'+card+'</div></main>')
    page.route('https://www.hrce.ca/**',notice)
    page.route('https://api.weather.gc.ca/**',lambda r:r.fulfill(json=city(),headers=CORS))
    def fit(width):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), width
    loc = page.locator
    page.goto(base)
    expect(loc('#query')).to_be_enabled()
    expect(loc('#save')).to_be_disabled()
    page.screenshot(path=SHOTS/'desktop.png',full_page=True)
    page.fill('#query','no matching school')
    expect(loc('#school')).to_be_disabled()
    page.fill('#query','aj smeltzer')
    expect(loc('#family')).to_contain_text('Sackville')
    assert '?province=NS&board=' in page.get_attribute('#compass','href')
    assert page.evaluate("localStorage.getItem('coolcode:schoolorbus:school')") is None
    page.click('#save')
    page.reload()
    expect(loc('#name')).to_contain_text('Smeltzer')
    page.get_by_role('button',name='Forget').click()
    assert page.evaluate("localStorage.getItem('coolcode:schoolorbus:school')") is None
    page.fill('#query','Bedford')
    expect(loc('#detail')).to_be_hidden()
    page.select_option('#school',index=1)
    expect(loc('#profile')).to_have_attribute('href','https://www.hrce.ca/school/'+page.input_value('#school'))

    page.click('#fetch')
    expect(loc('#notice-result')).to_contain_text('undated')
    expect(loc('#classes')).to_have_text('Unverified')
    date = page.evaluate("""new Intl.DateTimeFormat('en-CA',
        {timeZone:'America/Halifax',month:'long',day:'numeric',year:'numeric'}).format(Date.now())""")
    card = f'<h3>Announcement</h3><p>{date}. All HRCE schools are closed for the day.</p>'
    page.click('#fetch')
    expect(loc('#classes')).to_have_text('Closed for the day')
    expect(loc('#checked')).to_contain_text('Issue time unverified')
    expect(loc('#buses')).to_have_text('Check route notices')
    page.click('#wx')
    expect(loc('#forecast .hours')).to_contain_text('5 °C')
    expect(loc('#classes')).to_have_text('Closed for the day')
    page.select_option('#station','ns-40')
    expect(loc('#wx-window')).to_have_attribute('href','/weatherwindow/?place=ns-40')
    expect(loc('#forecast')).to_be_empty()
    page.click('#wx')
    expect(loc('#forecast')).to_contain_text('Forecast unavailable')
    card += '<p>Except Bay View.</p><img src=x onerror="window.injected=true">'
    page.click('#fetch')
    expect(loc('#notice-result')).to_contain_text('needs review')
    expect(loc('#classes')).to_have_text('Unverified')
    expect(loc('#matches')).to_contain_text('Bay View')
    assert not page.evaluate('window.injected')
    card = None
    page.click('#fetch')
    expect(loc('#notice-result')).to_contain_text('Could not verify')
    expect(loc('#excerpt')).to_be_hidden()

    expect(loc('#when')).to_have_text('9:35 am')
    page.fill('#usual','08:05')
    expect(loc('#when')).to_have_text('10:05 am')
    page.select_option('#scenario','early')
    expect(loc('#when')).to_have_text('12:50 pm')
    page.select_option('#travel','walk')
    expect(loc('#when')).to_have_text('11:50 am')
    page.select_option('#scenario','winter')
    expect(loc('#time-box')).to_be_hidden()
    expect(loc('#early')).to_have_text('Unverified')
    page.fill('#date','2026-12-18')
    page.click('#next-date')
    expect(loc('#date')).to_have_value('2026-12-21')
    expect(loc('#cal-note')).to_contain_text('Teacher professional practice')
    page.fill('#date','2027-09-01')
    expect(loc('#cal-note')).to_contain_text('Outside')
    fit(390)
    page.reload()
    expect(loc('#query')).to_be_enabled()
    assert loc('#query').bounding_box()['y'] < 844
    page.get_by_role('button',name='Oxford School').click()
    expect(loc('#family')).to_be_visible()
    page.click('#wx')
    expect(loc('#forecast .hours')).to_be_visible()
    fit(390)
    page.screenshot(path=SHOTS/'mobile.png',full_page=True)
    fit(320)
    page.locator('a[href="./february-2-2026/"]').click()
    expect(loc('#first-result')).to_have_text('Closed for the day')
    expect(loc('#second-result')).to_have_text('Two hours late')
    page.select_option('#second','Bay View')
    expect(loc('#second-result')).to_have_text('Closed for the day')
    page.select_option('#day','2026-02-23')
    expect(loc('#first-result')).to_contain_text('dismissed early')
    expect(loc('#story')).to_contain_text('6:05 am')
    fit(320)
    fit(1120)
    page.screenshot(path=SHOTS/'archive.png',full_page=True)
    page.route('**/schools.json',lambda r:r.abort())
    page.goto(base)
    expect(loc('#results')).to_contain_text('School directory unavailable')
    expect(loc('#query')).to_be_disabled()
    expect(loc('#when')).to_have_text('9:35 am')
    assert not errors, errors


def main():
    SHOTS.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT/'dist',Path(temporary)/'schoolorbus')
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=temporary))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
                page=browser.new_page(viewport={'width':1280,'height':1000},timezone_id='Asia/Tokyo')
                exercise(page,f'http://127.0.0.1:{server.server_port}/schoolorbus/')
                browser.close()
            print('Browser checks passed for directory, save, notices, forecast, calculator, calendar, archive and fallback')
        finally:
            server.shutdown()
            server.server_close()


if __name__ == '__main__':
    main()
