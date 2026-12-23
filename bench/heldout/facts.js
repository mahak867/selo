/*
 * What changed in Goa and when, as the writer of this benchmark found it, before seeing any of Selo's
 * rules. Each entry names a page that was opened on 2026-12-23. This list is the answer key: do not use
 * it to write rules, or the published numbers stop meaning anything.
 */
'use strict';

const SOURCES = {
  escudo: { title: 'Portuguese Indian escudo, Wikipedia', url: 'https://en.wikipedia.org/wiki/Portuguese_Indian_escudo' },
  rupia: { title: 'Portuguese Indian rupia, Wikipedia', url: 'https://en.wikipedia.org/wiki/Portuguese_Indian_rupia' },
  rbi: { title: 'Indo-Portuguese issues, Reserve Bank of India', url: 'https://rbi.org.in/SCRIPTs/pm_indoportuguese.aspx' },
  rupee: { title: 'History of the rupee, Wikipedia', url: 'https://en.wikipedia.org/wiki/History_of_the_rupee' },
  sign: { title: 'Indian rupee sign, Wikipedia', url: 'https://en.wikipedia.org/wiki/Indian_rupee_sign' },
  pakistan: { title: 'Dominion of Pakistan, Wikipedia', url: 'https://en.wikipedia.org/wiki/Dominion_of_Pakistan' },
  dominion: { title: 'Dominion of India, Wikipedia', url: 'https://en.wikipedia.org/wiki/Dominion_of_India' },
  tanzania: { title: 'Tanzania, Wikipedia', url: 'https://en.wikipedia.org/wiki/Tanzania' },
  kenya: { title: 'Kenya, Wikipedia', url: 'https://en.wikipedia.org/wiki/Kenya' },
  mumbai: { title: 'Mumbai, Wikipedia', url: 'https://en.wikipedia.org/wiki/Mumbai' },
  karnataka: { title: 'Karnataka, Wikipedia', url: 'https://en.wikipedia.org/wiki/Karnataka' },
  maputo: { title: 'Maputo, Wikipedia', url: 'https://en.wikipedia.org/wiki/Maputo' },
  territory: { title: 'Goa, Daman and Diu, Wikipedia', url: 'https://en.wikipedia.org/wiki/Goa,_Daman_and_Diu' },
  annexation: { title: 'Annexation of Goa, Wikipedia', url: 'https://en.wikipedia.org/wiki/Annexation_of_Goa' },
  north: { title: 'North Goa district, Wikipedia', url: 'https://en.wikipedia.org/wiki/North_Goa_district' },
  dharbandora: { title: 'Dharbandora taluka, Wikipedia', url: 'https://en.wikipedia.org/wiki/Dharbandora_taluka' },
  tiswadi: { title: 'Tiswadi taluka, Wikipedia', url: 'https://en.wikipedia.org/wiki/Tiswadi_taluka' },
  comunidades: { title: 'Comunidades of Goa, Wikipedia', url: 'https://en.wikipedia.org/wiki/Comunidades_of_Goa' },
  court: { title: 'Bombay High Court, Wikipedia', url: 'https://en.wikipedia.org/wiki/Bombay_High_Court' },
  commissioner: { title: "Judicial Commissioner's Court (Declaration as High Court) Act, 1964", url: 'https://www.latestlaws.com/mobile/app/bare-acts/51283' },
  code: { title: 'Portuguese Civil Code, Wikipedia', url: 'https://en.wikipedia.org/wiki/Portuguese_Civil_Code' },
  noronha: { title: 'Elgar Noronha, A aplicação do Código Civil de 1867 em Goa (University of Lisbon)', url: 'https://www.fd.ulisboa.pt/wp-content/uploads/2014/12/Noronha-Elgar-A-aplicacao-do-Codigo-Civil-de-1867-em-Goa.pdf' },
  extended: { title: 'Goa, Daman and Diu (Laws) No. 2 Regulation, 1963', url: 'https://www.latestlaws.com/mobile/app/bare-acts/102986' },
  revenue: { title: 'Goa, Daman and Diu Land Revenue Code, 1968', url: 'https://www.latestlaws.com/wp-content/uploads/2015/07/Goa-Daman-and-Diu-Land-Revenue-Code-Act-1968.pdf' },
  survey: { title: 'Official Gazette of Goa, 31 July 2025: certificate form on the original survey plans', url: 'https://www.goa.gov.in/wp-content/uploads/2025/10/Circular-16-11-90-RD-PF-2527-dated-24-07-2025.pdf' },
  concordat: { title: 'Concordat of 1940, Wikipedia', url: 'https://en.wikipedia.org/wiki/Concordat_of_1940' },
  pin: { title: 'Postal Index Number, Wikipedia', url: 'https://en.wikipedia.org/wiki/Postal_Index_Number' },
  pan: { title: 'Permanent account number, Wikipedia', url: 'https://en.wikipedia.org/wiki/Permanent_account_number' },
  aadhaar: { title: 'Aadhaar, Wikipedia', url: 'https://en.wikipedia.org/wiki/Aadhaar' },
  cartao: { title: 'Citizen Card (Portugal), Wikipedia', url: 'https://en.wikipedia.org/wiki/Citizen_Card_(Portugal)' },
  university: { title: 'Goa University, Wikipedia', url: 'https://en.wikipedia.org/wiki/Goa_University' },
  dabolim: { title: 'Dabolim Airport, Wikipedia', url: 'https://en.wikipedia.org/wiki/Dabolim_Airport' },
  bridge: { title: 'Mandovi Bridge, Wikipedia', url: 'https://en.wikipedia.org/wiki/Mandovi_Bridge' },
  sbi: { title: 'State Bank of India, Wikipedia', url: 'https://en.wikipedia.org/wiki/State_Bank_of_India' },
  spelling: { title: 'Reforms of Portuguese orthography, Wikipedia', url: 'https://en.wikipedia.org/wiki/Reforms_of_Portuguese_orthography' },
  revision: { title: 'F. T. Pimenta, O Estado Novo português e a reforma do Estado colonial em Angola (História, 2014)', url: 'https://www.redalyc.org/pdf/2210/221032780012.pdf' },
  majority: { title: 'Decreto-Lei n.º 513-X/79, preamble (vLex)', url: 'https://vlex.pt/vid/decreto-lei-dezembro-33064201' },
  gazette62: { title: 'Government Gazette of Goa, Daman and Diu, Series II No. 28, July 1962', url: 'https://archive.org/stream/in.goa.egaz.6263-28.SII/6263-28-SII-OG_djvu.txt' },
  gazette66: { title: 'Government Gazette of Goa, Daman and Diu, Series III No. 25, 22 September 1966', url: 'https://archive.org/download/in.goa.egaz.6667-25.SIII/6667-25-SIII-OG_text.pdf' },
  coffee: { title: 'Free Press Journal, on forged papers and the age of false landowners', url: 'https://www.freepressjournal.in/goa/goa-probe-reveals-how-land-grab-accused-forged-documents-used-coffee-liquid-to-give-them-an-original-look' },
  calendar: { title: 'Gregorian calendar (arithmetic, no source needed)', url: '' }
};

/*
 * One entry for each kind of planted error. `from` (or `until`) is the first (or last) day the thing fits.
 * `weak` marks errors a careful historian could argue about; `why` says how.
 * `seen` finds the thing in a deed, so the tests can prove genuine deeds are free of it.
 */
const KINDS = {
  'cur-escudo-early': { family: 'currency', from: '1959-01-01', years: ['1930-06-01', '1958-06-30'], src: ['escudo', 'rbi'], seen: /escudos?\b|\d\$\d/ },
  'cur-escudo-late': { family: 'currency', until: '1962-05-15', years: ['1963-01-01', '1970-12-31'], src: ['escudo'], seen: /escudos?\b|\d\$\d/ },
  'cur-paise-early': { family: 'currency', from: '1957-04-01', years: ['1930-06-01', '1956-10-31'], src: ['rupee', 'rupia'], seen: /\bpaise\b/ },
  'cur-rupee-sign': { family: 'currency', from: '2010-07-15', years: ['1930-06-01', '1970-12-31'], skip: ['1959-01-01', '1962-05-31'], src: ['sign'], seen: /₹/ },
  'cur-rupia-late': { family: 'currency', until: '1959-12-31', years: ['1960-06-01', '1961-11-30'], src: ['escudo', 'rupia'], weak: true, why: 'People went on counting in rupias after the change of 1959.', seen: /\btangas?\b/ },
  'place-pakistan': { family: 'places', from: '1947-08-14', years: ['1930-06-01', '1947-02-28'], src: ['pakistan'], seen: /Paquistão/ },
  'place-union-of-india': { family: 'places', from: '1947-08-15', years: ['1930-06-01', '1947-02-28'], src: ['dominion'], seen: /União Indiana/ },
  'place-tanzania': { family: 'places', from: '1964-10-29', years: ['1931-01-01', '1964-03-31'], src: ['tanzania'], seen: /Tanzânia/ },
  'place-kenya-republic': { family: 'places', from: '1964-12-12', years: ['1931-01-01', '1963-10-31'], src: ['kenya'], seen: /República do Quénia/ },
  'place-maharashtra': { family: 'places', from: '1960-05-01', years: ['1931-01-01', '1959-10-31'], src: ['mumbai'], seen: /Maharashtra/ },
  'place-karnataka': { family: 'places', from: '1973-11-01', years: ['1931-01-01', '1970-12-31'], src: ['karnataka'], seen: /Karnataka/ },
  'place-mumbai': { family: 'places', from: '1995-11-01', years: ['1931-01-01', '1970-12-31'], src: ['mumbai'], seen: /Mumbai\b/ },
  'place-maputo': { family: 'places', from: '1976-02-01', years: ['1931-01-01', '1970-12-31'], src: ['maputo'], seen: /Maputo/ },
  'admin-union-territory': { family: 'administration', from: '1961-12-19', years: ['1930-06-01', '1961-05-31'], src: ['territory', 'annexation'], seen: /Território da União/ },
  'admin-state-of-goa': { family: 'administration', from: '1987-05-30', years: ['1930-06-01', '1970-12-31'], src: ['territory', 'north'], seen: /Estado de Goa/ },
  'admin-north-south': { family: 'administration', from: '1987-05-30', years: ['1930-06-01', '1970-12-31'], src: ['north'], seen: /Goa (Norte|Sul)/ },
  'admin-dharbandora': { family: 'administration', from: '2011-04-04', years: ['1930-06-01', '1970-12-31'], src: ['dharbandora'], seen: /(taluka|concelho) de Dharbandor/ },
  'admin-panchayat': { family: 'administration', from: '1961-12-19', years: ['1930-06-01', '1961-05-31'], src: ['comunidades'], seen: /Panchayat/ },
  'admin-portuguese-late': { family: 'administration', until: '1961-12-19', years: ['1963-01-01', '1970-12-31'], src: ['annexation'], seen: /Governador-Geral do Estado da Índia/ },
  'admin-province-early': { family: 'administration', from: '1951-06-01', years: ['1934-01-01', '1950-12-31'], src: ['revision'], weak: true, why: '"Província ultramarina" was the usual term before 1930, and older habits lasted.', seen: /província ultramarina/ },
  'admin-tiswadi': { family: 'administration', from: '1961-12-19', years: ['1930-06-01', '1961-05-31'], src: ['tiswadi'], weak: true, why: 'No opened source dates the change of name, and Tiswadi is an old local name.', seen: /Tiswadi/ },
  'admin-mamlatdar': { family: 'administration', from: '1961-12-19', years: ['1930-06-01', '1961-05-31'], src: ['gazette66'], weak: true, why: 'The 1966 gazette shows the office, but no opened source says when it began.', seen: /Mamlatdar/ },
  'court-bombay-bench': { family: 'courts and laws', from: '1982-10-30', years: ['1935-01-01', '1970-12-31'], src: ['court'], seen: /Tribunal Superior de Bombaim/ },
  'court-commissioner': { family: 'courts and laws', from: '1963-12-01', years: ['1935-01-01', '1963-06-30'], src: ['commissioner'], seen: /Comissário Judicial/ },
  'law-code-1966': { family: 'courts and laws', from: '1966-11-25', years: ['1935-01-01', '1966-05-31'], src: ['code'], seen: /Código Civil (de|aprovado)[^.]{0,30}(\.\d{3}, de 25 de Novembro de )?(1966|sessenta e seis)/ },
  'law-indian-acts': { family: 'courts and laws', from: '1963-01-26', years: ['1935-01-01', '1961-11-30'], src: ['noronha', 'extended'], seen: /Transfer of Property|Indian Registration/ },
  'law-revenue-code': { family: 'courts and laws', from: '1969-09-04', years: ['1938-01-01', '1968-06-30'], src: ['revenue'], seen: /Land Revenue Code/ },
  'law-comunidades-1961': { family: 'courts and laws', from: '1961-04-15', years: ['1935-01-01', '1960-10-31'], src: ['comunidades'], seen: /Legislativo n\.º 2/ },
  'law-tenancy-1964': { family: 'courts and laws', from: '1964-01-01', years: ['1935-01-01', '1963-06-30'], src: ['comunidades'], seen: /Tenancy Act/ },
  'law-concordat': { family: 'courts and laws', from: '1940-05-07', years: ['1931-01-01', '1939-10-31'], src: ['concordat'], seen: /Concordata/ },
  'law-majority-18': { family: 'courts and laws', from: '1977-11-25', years: ['1935-01-01', '1970-12-31'], src: ['majority'], weak: true, why: 'Emancipation at eighteen existed, so the wording could be loose rather than wrong.', seen: /maior(es)? por ter(em)? completado dezoito anos/ },
  'land-survey-form': { family: 'land records', from: '1969-09-04', years: ['1935-01-01', '1968-12-31'], src: ['revenue', 'survey'], seen: /Form I|Survey/ },
  'land-chalta': { family: 'land records', from: '1969-09-04', years: ['1935-01-01', '1968-12-31'], src: ['survey'], seen: /Chalta/ },
  'id-pin': { family: 'codes and papers', from: '1972-08-15', years: ['1931-01-01', '1970-12-31'], src: ['pin'], seen: /\b403 ?\d{3}\b/ },
  'id-pan': { family: 'codes and papers', from: '1972-01-01', years: ['1931-01-01', '1970-12-31'], src: ['pan'], seen: /\bPAN\b/ },
  'id-aadhaar': { family: 'codes and papers', from: '2010-09-01', years: ['1931-01-01', '1970-12-31'], src: ['aadhaar'], seen: /Aadhaar/ },
  'id-citizen-card': { family: 'codes and papers', from: '2006-06-01', years: ['1931-01-01', '1970-12-31'], src: ['cartao'], seen: /cartão de cidadão/ },
  'inst-university': { family: 'institutions', from: '1984-12-01', years: ['1932-01-01', '1970-12-31'], src: ['university'], seen: /Universidade de Goa/ },
  'inst-airport': { family: 'institutions', from: '1955-01-01', years: ['1931-01-01', '1953-12-31'], src: ['dabolim'], seen: /aeroporto/ },
  'inst-bridge': { family: 'institutions', from: '1970-01-01', years: ['1935-01-01', '1968-12-31'], src: ['bridge'], seen: /ponte (nova )?sobre o rio Mandovi/ },
  'inst-state-bank': { family: 'institutions', from: '1955-07-01', years: ['1931-01-01', '1954-12-31'], src: ['sbi'], seen: /State Bank/ },
  'spell-1990': { family: 'spelling', from: '2009-01-01', years: ['1932-01-01', '1970-12-31'], src: ['spelling'], weak: true, why: 'Brazil dropped these letters long before, and typists make mistakes.', seen: /\b(ato|ação|direto|objeto)\b/ },
  'chron-later-title': { family: 'chronology', years: ['1931-01-01', '1970-12-31'], src: ['calendar'] },
  'chron-birth': { family: 'chronology', years: ['1931-01-01', '1970-12-31'], src: ['calendar', 'coffee'] },
  'chron-impossible-day': { family: 'chronology', years: ['1931-01-01', '1970-12-31'], src: ['calendar'] }
};

module.exports = { SOURCES, KINDS };
