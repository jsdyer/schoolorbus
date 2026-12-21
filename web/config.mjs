// Source changes, timeouts and policy reviews belong here. Dates are Atlantic dates.
export const config = {
  reviewed:'2026-12-21',
  notice: 'https://www.hrce.ca/whats-new/school-cancellations',
  forecast: 'https://api.weather.gc.ca/collections/citypageweather-realtime/items/',
  timeoutMs: 16000,
  noticeAgeMinutes: 10,
  weatherAgeMinutes: 180,
  transitionMinutes: 120,
  forecastHours: [7, 11, 15],
  places: [
    ['ns-19','Halifax','44.65,-63.59'],
    ['ns-40','Dartmouth','44.67,-63.58'],
    ['ns-36','DeBaies Cove','44.75,-62.82'],
    ['ns-22','Malay Falls','44.99,-62.48'],
    ['ns-10','Sheet Harbour','44.92,-62.53']
  ],
  examples:['oxford-school','porters-lake-elementary','bicentennial-school'],
  calendarFrom:'2026-09-01', calendarTo:'2027-06-30',
  // Inclusive date range, label and affected levels. 'note' is not a closure.
  calendar:[
    ['2026-09-01','2026-09-01','School organization day','all'],
    ['2026-09-02','2026-09-02','Professional development','all'],
    ['2026-09-03','2026-09-03','First day for students','note'],
    ['2026-09-07','2026-09-07','Labour Day','all'],
    ['2026-09-25','2026-09-25','Professional development','all'],
    ['2026-09-30','2026-09-30','National Day for Truth and Reconciliation','all'],
    ['2026-10-12','2026-10-12','Thanksgiving','all'],
    ['2026-10-23','2026-10-23','Teachers’ conference','all'],
    ['2026-11-11','2026-11-11','Remembrance Day','all'],
    ['2026-11-20','2026-11-20','Evaluation day','junior'],
    ['2026-12-04','2026-12-04','Conferences and professional practice','all'],
    ['2026-12-18','2026-12-18','Last day before winter break','note'],
    ['2026-12-21','2026-12-21','Teacher professional practice day','all'],
    ['2026-12-22','2027-01-03','Winter break','all'],
    ['2027-01-04','2027-01-04','First day back after winter break','note'],
    ['2027-01-26','2027-01-29','High school assessments','note'],
    ['2027-02-01','2027-02-01','Assessment and evaluation','senior'],
    ['2027-02-02','2027-02-02','Second semester begins in high school','note'],
    ['2027-02-15','2027-02-15','Nova Scotia Heritage Day','all'],
    ['2027-03-05','2027-03-05','Assessment and evaluation','junior'],
    ['2027-03-08','2027-03-12','Spring break','all'],
    ['2027-03-26','2027-03-26','Good Friday','all'],
    ['2027-03-29','2027-03-29','Easter Monday','all'],
    ['2027-04-02','2027-04-02','Conferences and professional development','all'],
    ['2027-04-30','2027-04-30','Conferences and professional development','all'],
    ['2027-05-24','2027-05-24','Victoria Day','all'],
    ['2027-06-22','2027-06-25','High school assessments','note'],
    ['2027-06-28','2027-06-28','Assessment and evaluation','senior'],
    ['2027-06-29','2027-06-29','Assessment and evaluation','all'],
    ['2027-06-30','2027-06-30','Last day of school','note']
  ]
};

// Keep winter comparisons fixed if a future directory adds or renames a family.
export const winterFamilies = [
  'Auburn Drive','Bay View','BFEC','Charles P. Allen','Citadel High','Cole Harbour District',
  'Dartmouth High','Eastern Shore','Halifax West','Island View','J.L. Ilsley','Lockview',
  'Marine Drive Academy','Millwood','Musquodoboit Rural','Sackville','West Bedford','Woodlawn'
];
const closed = ['Bay View','Eastern Shore','Marine Drive Academy','Musquodoboit Rural'];
export const archive = [
  {date:'2025-12-15', at:'6:41 am', outlet:'Haligonia', type:'split', closed,
    source:'https://haligonia.ca/hrce-schools-closed-or-delayed-315083/',
    reason:'Overnight snowfall and clearing work affected the morning even though no more snow was forecast that day.'},
  {date:'2026-01-19', at:'5:52 am', outlet:'CityNews Halifax', type:'all',
    source:'https://halifax.citynews.ca/2026/01/19/hrce-cancels-classes-after-storm-hits-nova-scotia/',
    reason:'All HRCE classes were cancelled during a snowstorm. The report does not give individual bus run decisions.'},
  {date:'2026-02-02', at:'6:07 am', outlet:'Haligonia', type:'split', closed,
    source:'https://haligonia.ca/some-schools-open-some-closed-316409/',
    reason:'After a storm, road conditions and clearing work led to two different decisions. Exams moved to the following day across the region.'},
  {date:'2026-02-23', at:'6:05 am', outlet:'Haligonia', type:'early',
    source:'https://haligonia.ca/all-hrce-schools-dismissing-early-feb-23-2026-317011/',
    reason:'The morning notice already called for early dismissal. Snow was forecast to start at noon and conditions were expected to worsen.'}
];
