# Blind test set of invented Goan land deeds

320 deeds in Portuguese, dated 1930 to 1970: 160 forged (32 kinds, 5 each, one planted error per deed) and 160 genuine (100 ordinary, 60 tricky in 12 sorts of 5). All people, properties and register numbers are invented.
`node make.js` writes `set.json` and `meta.json` (same output each run). `node check.js` checks them.

## Kinds of planted error

W = https://en.wikipedia.org/wiki/

| kind | first date it could be true | why | source opened |
|---|---|---|---|
| union_territory | 20 Dec 1961 | Union territory after annexation | W Twelfth_Amendment_of_the_Constitution_of_India ; W Goa,_Daman_and_Diu |
| state_of_goa | 30 May 1987 | Statehood | W Goa,_Daman_and_Diu |
| bangladesh | 26 Mar 1971 | Independence | W Bangladesh |
| pakistan | 14 Aug 1947 | Creation of the dominion | W Dominion_of_Pakistan |
| maharashtra | 1 May 1960 | State formed from Bombay State | W Maharashtra |
| karnataka | 1 Nov 1973 | Mysore State renamed | W Karnataka |
| mumbai | Nov 1995 | Bombay renamed | W Mumbai |
| republic_of_india | 26 Jan 1950 | Republic replaced the dominion | W Dominion_of_India |
| state_bank | 1 Jul 1955 | Imperial Bank became State Bank | W State_Bank_of_India |
| reserve_bank | 1 Apr 1935 | Bank established | W Reserve_Bank_of_India |
| high_court_bench | 30 Oct 1982 | Permanent bench at Panaji | W Bombay_High_Court |
| ministerio_ultramar | 1951 | Before that, Ministério das Colónias (1911 to 1951) | https://pt.wikipedia.org/wiki/Ministério_do_Ultramar |
| governor_after_end | ended 19 Dec 1961 | Office and Portuguese rule ended | W List_of_governors_of_Portuguese_India |
| tenancy_act | 16 Dec 1964 | Act 7 of 1964 | https://www.casemine.com/act/in/5a9ccc584a9326534781215d |
| mundkar_act | 12 Mar 1976 (Act of 1975) | Act 1 of 1976 | https://www.casemine.com/act/in/5a9ccc5b4a9326534781217b |
| land_revenue_code | 31 Jul 1969 (Code of 1968) | Assent; Act 9 of 1969 | https://www.indiacode.nic.in/bitstream/123456789/22117/1/land_revenue_code%2c_1968_%28amended_upto_feb.%2c2026%29_1771238942_6992f61ed7457.pdf |
| comunidades_code_1961 | 15 Apr 1961 | Diploma Legislativo 2070 | W Comunidades_of_Goa |
| goa_escudo_early | 1 Jan 1959 | Rupia replaced at 6 escudos | W Portuguese_Indian_escudo |
| portuguese_money_late | ended 15 May 1962 | Escudo withdrawn | W Portuguese_Indian_escudo |
| naye_paise | 1957 (to 1 Jun 1964) | Indian decimal coinage | W Indian_paisa |
| postal_pin | 15 Aug 1972 | PIN introduced | W Postal_Index_Number |
| voter_photo_card | 1993 | EPIC introduced | W Voter_ID_(India) |
| xerox | 1949 (Model A), 1959 (914) | First commercial xerographic copiers | W Xerox_914 |
| gps | 1978 (first satellite) | Project began in 1973 | W Global_Positioning_System |
| dabolim_airport | 1955 | Built and opened | W Dabolim_Airport |
| mandovi_bridge | Jul 1971 | First bridge opened | W Mandovi_bridge_collapse |
| modern_spelling | signed 1990, law in Portugal 2008 | Silent c and p dropped | W Portuguese_Language_Orthographic_Agreement_of_1990 |
| impossible_day | never | 31 April, 30 February and the like | calendar |
| later_record | after the deed | Title, tax receipt, judgment or plan dated 3 or more calendar years later | the deed's own date |
| later_family_event | after the deed | Death or marriage told as past, dated later | the deed's own date |
| later_public_event | 1945, 1947, 1955, 1961, 1964 | Event told as past before it happened | W World_War_II ; W Dominion_of_India ; W Annexation_of_Goa ; W Jawaharlal_Nehru |
| age_birth_mismatch | never | Stated age and birth date differ by 17 years or more | arithmetic |

## Tricky genuine deeds

| sort | why it is right |
|---|---|
| old_name_estado_da_india | Name and offices in use until Dec 1961, or named as extinct afterwards (W Portuguese_India) |
| far_future_end_date | A lease, servitude or instalment end, in the future tense |
| person_named_like_place | Surnames such as Punekar, Karnataki, Lisboa |
| indian_institution_in_its_time | Used only from 1963 on (tenancy law from 1967) |
| older_institution_than_expected | Medical school 1842 (W Goa_Medical_College), Relação until Dec 1963, railway 1886 (W Mormugao), Reserve Bank from 1935, Imperial Bank before 1955 |
| very_old_title | Titles of 1595 to 1874, xerafins and old spelling in quotation marks (W Portuguese_Indian_rupia) |
| very_old_person | Ages of 88 to 94 that agree with the birth dates |
| leap_day | 29 February in real leap years |
| country_names_of_the_time | Paquistão, Paquistão Oriental, Ceilão (W Dominion_of_Ceylon), Índia Britânica, Estado de Bombaim (W Bombay_State), each in its years |
| change_of_money | Old rupia sums told as past, 12 rupias = 72 escudos, tangas before 1958, novos paisas in 1962 and 1963 |
| public_event_rightly_past | Wars, 1947, December 1961 and May 1964 told after they happened |
| office_or_law_in_its_time | Ministério das Colónias to 1950, Ultramar 1953 to 1961, Civil Code of 1867 and decree of 1880 still applied (W Goa_civil_code) |

Money: rupias to 1958, escudos 1959 to 1961, Indian rupees after. Deeds before 1946 use the circumflex forms (êste, sôbre, fôro) that the 1945 agreement ended (https://pt.wikipedia.org/wiki/Acordo_Ortográfico_de_1945). No deed is dated December 1961 to August 1962.

## Known limits

- Template text: 12 document styles with 1 to 3 openings each and shared ordinary sentences. It is not real notarial writing and no jurist or native speaker has read it.
- The planted error is mostly a sentence of its own, not woven into a longer clause. In 15 deeds it is in the price.
- Ordinary genuine deeds seldom name an institution or law; the tricky ones do. Report the two groups apart.
- Forged deeds are somewhat earlier on average, because most kinds need a date before the fact.
- Some facts have only a year in the source (EPIC, Dabolim, Ministério do Ultramar); deeds keep at least two years clear of them.
- Most sources are encyclopaedia pages, not the gazettes themselves.
- Names of village properties, and the seats of notaries and registries in the smaller concelhos, are plausible, not checked. The surname sort was not checked against a source.
- Postal codes are real codes of the towns named.
