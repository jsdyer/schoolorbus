import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from schools import SOURCES, URL, join


def view(name='Maple', group='Forest', second=False):
    head = '<h2 class="school-finder__item"> ' + group + ' </h2>'
    link = '<a href="/school/maple"> ' + name + ' </a>'
    more = '<a href="/school/spruce">Spruce</a>' if second else ''
    return '<a href="/school/ignore">Ignore</a><main>' + head + link + more + '</main>'


class SchoolDirectory(unittest.TestCase):
    def test_join_preserves_each_school_and_its_attributes(self):
        views = {key:view(group=key, second=True) for key in SOURCES}
        self.assertEqual(join(views), [
            dict(name='Maple', id='maple', level='level', family='family', community='community'),
            dict(name='Spruce', id='spruce', level='level', family='family', community='community')])

    def test_reject_incomplete_views_and_changed_markup(self):
        views = {key:view() for key in SOURCES}
        for damaged in [view('Other'),view(group=''),view(second=True),'',view()+view(),
                        view().replace('/school/maple','/school/../maple')]:
            with self.assertRaises(ValueError):
                join({**views, 'level':damaged})
        with self.assertRaises(ValueError):
            join({key:'' for key in SOURCES})

    def test_reviewed_directory(self):
        payload = json.loads((ROOT/'web/schools.json').read_text())
        self.assertEqual(payload['source'], URL)
        self.assertRegex(payload['checked'], r'^\d{4}-\d{2}-\d{2}$')
        rows = payload['schools']
        self.assertGreater(len(rows),100)
        self.assertEqual(len(set(row['id'] for row in rows)),len(rows))
        for row in rows:
            self.assertTrue(all(row[k] for k in SOURCES))
            self.assertRegex(row['id'],r'^[a-z0-9-]+$')
