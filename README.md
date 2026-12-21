# School or Bus?

[Open the Halifax tool](https://coolcode.ca/schoolorbus/) · [Compare four winter decisions](https://coolcode.ca/schoolorbus/february-2-2026/)

<!-- coolcode:guide -->
Search a school or community to find its HRCE family. Check the regional notice and follow BusPlanner for a specific run. A missing or undated notice leaves the decision unverified. Save a school on this browser to bring it back next time.

For a delayed opening, enter the usual morning pickup. For an early dismissal by bus, start with the school dismissal time. The result is pickup at school. The trip home takes additional time. The winter archive lets you compare two families on the same morning.
<!-- /coolcode:guide -->

## Sources and limits

- The [HRCE directory](https://www.hrce.ca/families/school-finder/all-schools) has 141 listings, 18 families and 39 communities in the December 21, 2026 review. The [family](https://www.hrce.ca/families/school-finder/all-schools/family), [area](https://www.hrce.ca/families/school-finder/all-schools/area) and [type](https://www.hrce.ca/families/school-finder/all-schools/type) views share a school link. We join the four views on that link. Campuses may have separate entries. Use HRCE for placement and eligibility.
- The [school calendar](https://www.hrce.ca/families/calendars/list-significant-dates-2026-27) and [operating guidelines](https://www.hrce.ca/families/cancellations) were reviewed December 21, 2026. Dates and check times use America/Halifax. We show which levels a break affects. No listed break does not establish that a school is open.
- **Check HRCE now** requests the [HRCE announcement](https://www.hrce.ca/whats-new/school-cancellations) on demand. Only an explicit regional statement with today's full date and recognized wording changes the decision labels. The check expires after ten minutes or at local midnight. The device check time and an available source timestamp are distinct. A missing date, vague scope, multiple notices, exceptions, format changes or a failed request require a direct check. Read the original and check [BusPlanner](https://hrcetransportation.mybusplanner.ca/Alerts) for school and individual route alerts. There is no route feed here.
- **Get forecast** uses [Environment and Climate Change Canada City Page Weather](https://open.canada.ca/data/dataset/1f864766-7f7f-4be7-8292-295065c65c78) via GeoMet, adapted under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). We show available hours at 7 am, 11 am and 3 pm in the next 24 hours with the city page update time. Pages over three hours old are excluded. Forecasts never determine operating status.
- The archive uses reports published [December 15](https://haligonia.ca/hrce-schools-closed-or-delayed-315083/), [January 19](https://halifax.citynews.ca/2026/01/19/hrce-cancels-classes-after-storm-hits-nova-scotia/), [February 2](https://haligonia.ca/some-schools-open-some-closed-316409/) and [February 23](https://haligonia.ca/all-hrce-schools-dismissing-early-feb-23-2026-317011/). Times refer to publication. The archive page explains matching historical family names to the reviewed directory. These selected examples cannot predict future closures.

## Privacy and links

Search text, entered times and scenarios stay in this tab. Save school stores only the public school slug under `coolcode:schoolorbus:school` in browser local storage. Forget removes it. No account is required. The regional check sends no school data. The weather request sends a forecast location code. Both services receive ordinary connection information. Follow a school link to open its public HRCE page or a School Compass search for the school name and board. Weather Window takes the selected place code. The shared CoolCode navigation and counting scripts use the tool identifier.

## Expand or customize

1. Run `python3 scripts/schools.py` with network access. Review `git diff -- web/schools.json` against HRCE and update the coverage note above. Duplicate slugs, mismatched views, empty results or a large coverage drop stop replacement. The published directory stays in git history. No scheduled collection runs.
2. Edit `web/config.mjs` to change school example slugs, ECCC place IDs, official names and coordinates, forecast hours, timeouts or expiry limits. Check each changed place with GeoMet and Weather Window. Review HRCE guidance before changing the two-hour rule, example labels or timing text. Replace calendar ranges from the applicable school year, update the review date, year labels, official links and tests. Keep the archive family list fixed to its reviewed edition. Add reports with their date, publication time, outlet, URL, decision type, exceptions and summary. Update the reading list and mappings in `common-pages/february-2-2026.html`.
3. Keep the announcement parser in `web/app.mjs` and the decision rules in `web/model.mjs` conservative. Verify new wording against a dated regional announcement before expanding recognition. Cover both accepted and conflicting statements in tests.
4. Install Chromium for the browser test once, then run the offline checks and inspect the preview.

```sh
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

5. Review the finder, notice failure path, actual HRCE and ECCC responses, calculator, links and archive on desktop and phone. Stage reviewed changes with `git add web scripts tests common-pages README.md tool.json`. Commit as Jeffrey Dyer and verify author and committer both use `911357+jsdyer@users.noreply.github.com` with `git log -1 --format='%ae %ce'`. Push the tested branch with `git push origin HEAD:main`. The existing Pages workflow rebuilds and runs Chromium before deploying. Keep generated `dist/` and screenshots out of git.
6. Verify both public routes and [sitemap](https://coolcode.ca/schoolorbus/sitemap.xml). Follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for the hub registration, guide sync, sitemap, audits, navigation and monitoring. Keep the final navigation pass after all page generation.
