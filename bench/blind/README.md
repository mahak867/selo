# Blind test set of Goan deeds

320 invented deeds in Portuguese, dated 1930 to 1970: 160 forged (one clear error each, 32 kinds, 5 of each) and 160 genuine (100 ordinary, 60 that look suspicious but are right for their date). All people, notaries and properties are invented; villages, concelhos and comarcas are real. Identity numbers are dummies (runs of zeros, X and Z).

## Files
- `set.json`: the test set. - `make.js`: seeded generator (Node only, same output every run). - `check.js`: checks the finished file and prints its sha256.
- `meta.json`: for each id, the forged kind, `ordinary`, or the sort of tricky genuine deed. For analysis after scoring only.

## How to read a record
- `date` is the date of the paper itself. For the styles `certidao_teor` and `publica_forma` that is the day the copy was issued; the copied deed inside is up to four years older. The error is false for both dates, and for the "dated after" kinds the date is later than the issue date.
- `errors[0].quote` is an exact substring. In the rupee-sign and escudo kinds the same error may be repeated in other sums of the same deed.
- `truth.livro` / `truth.folio` are those of the deed itself, not of an earlier title also cited; "folhas 34 verso" is 34, a span "85 a 87" is 85. null = not stated. `truth.office` is the place in the office's name. `truth.area` is the main property's total, not the lots of a partition.
- Dates later than the deed are right when they are the end of a lease or loan.

## Kinds of error
| kind | could exist or be true from | why | deeds dated | source opened |
|---|---|---|---|---|
| pakistan_before_1947 | 14 August 1947 | Pakistan came into being on 14 August 1947 | 1931-1945 | https://en.wikipedia.org/wiki/Pakistan |
| karnataka_before_1973 | 1 November 1973 | Mysore State was renamed Karnataka on 1 November 1973 | 1933-1970 | https://en.wikipedia.org/wiki/Karnataka |
| maharashtra_before_1960 | 1 May 1960 | the State of Maharashtra was created on 1 May 1960 | 1932-1958 | https://en.wikipedia.org/wiki/Maharashtra |
| tanzania_before_1964 | 29 October 1964 | the name Tanzania was adopted on 29 October 1964 | 1932-1962 | https://en.wikipedia.org/wiki/Tanzania |
| mumbai_before_1995 | November 1995 | Bombay was officially renamed Mumbai in November 1995 | 1933-1970 | https://en.wikipedia.org/wiki/Mumbai |
| north_south_goa_district | 30 May 1987 | Goa was one district until it was split into North Goa and South Goa on 30 May 1987 | 1932-1970 | https://en.wikipedia.org/wiki/North_Goa_district |
| dharbandora_taluka | 4 April 2011 | Dharbandora became a taluka of its own on 4 April 2011; before that these villages were in Sanguem | 1932-1970 | https://en.wikipedia.org/wiki/Dharbandora_taluka |
| rupee_sign | 2010 | the rupee sign was adopted in 2010 | 1933-1970 | https://en.wikipedia.org/wiki/Indian_rupee_sign |
| escudo_before_1959 | 1 January 1959 | the money of Portuguese India was the rupia until the escudo replaced it on 1 January 1959 | 1932-1956 | https://en.wikipedia.org/wiki/Portuguese_Indian_escudo |
| rbi_500_note | 1987 | the 500-rupee note was introduced in 1987 | 1962-1970 | https://en.wikipedia.org/wiki/Indian_500-rupee_note |
| sbi_before_1955 | 1 July 1955 | the Imperial Bank of India became the State Bank of India on 1 July 1955 | 1932-1954 | https://en.wikipedia.org/wiki/State_Bank_of_India |
| civil_code_1966_early | approved November 1966, in force 1 June 1967 | the new Portuguese Civil Code was approved in November 1966 and came into force on 1 June 1967 | 1932-1965 | https://en.wikipedia.org/wiki/Portuguese_Civil_Code |
| mundkar_act_1975 | Act of 1975, in force 12 March 1976 | the Mundkars (Protection from Eviction) Act is of 1975, in force from 12 March 1976 | 1934-1970 | https://www.casemine.com/act/in/5a9ccc5b4a9326534781217b |
| bombay_high_court_goa_bench | 30 October 1982 | the Bombay High Court has had a bench at Panaji only since 30 October 1982 | 1934-1970 | https://en.wikipedia.org/wiki/Bombay_High_Court |
| indian_sub_registrar_before_1961 | Regulation 11 of 1963 | the Indian Registration Act was extended to Goa only by Regulation 11 of 1963; under Portuguese rule Goa had no Indian Sub-Registrar | 1932-1960 | https://indiacode.nic.in/bitstream/123456789/18876/1/a1908-16.pdf |
| governor_general_after_1961 | office abolished 19 December 1961 | the office of Governor-General of the Estado da Índia ended on 19 December 1961 | 1963-1970 | https://en.wikipedia.org/wiki/List_of_governors_of_Portuguese_India |
| konkan_railway | corporation 19 July 1990; line opened 1998 | the Konkan Railway dates from 1990 and its line through Goa opened in the later 1990s | 1932-1970 | https://en.wikipedia.org/wiki/Guntakal%E2%80%93Vasco_da_Gama_section |
| dabolim_airport_before_1955 | 1955 | Dabolim airport was built in 1955 | 1932-1952 | https://en.wikipedia.org/wiki/Dabolim_Airport |
| saint_joseph_vaz | beatified 1995, canonised 14 January 2015 | Joseph Vaz was beatified in 1995 and canonised on 14 January 2015 | 1932-1970 | https://en.wikipedia.org/wiki/Joseph_Vaz |
| goa_university | law signed 1 December 1984, opened 1985 | Goa University was set up in 1984-85 | 1933-1970 | https://en.wikipedia.org/wiki/Goa_University |
| aadhaar | first number September 2010 | the first Aadhaar number was issued in September 2010 | 1934-1970 | https://en.wikipedia.org/wiki/Aadhaar |
| pan | 1972 | the Permanent Account Number was first issued in 1972 | 1934-1970 | https://en.wikipedia.org/wiki/Permanent_account_number |
| pin_code | 15 August 1972 | the six-digit postal PIN code was introduced on 15 August 1972 | 1934-1970 | https://en.wikipedia.org/wiki/Postal_Index_Number |
| mobile_phone | 15 August 1995 | mobile telephone service began in India on 15 August 1995 | 1934-1970 | https://en.wikipedia.org/wiki/Telecommunications_in_India |
| gps_coordinates | project 1973, civilian use 1988 | the GPS project began in 1973 and was opened to civilians in 1988 | 1934-1970 | https://en.wikipedia.org/wiki/Global_Positioning_System |
| coastal_regulation_zone | February 1991 | Coastal Regulation Zones were first notified in February 1991 | 1934-1970 | https://en.wikipedia.org/wiki/Coastal_Regulation_Zone |
| regional_plan | under the 1974 Act, in force December 1986 | the first Regional Plan for Goa was made under the 1974 planning Act and applied from December 1986 | 1934-1970 | https://www.rgplan.com/articles/Regional%20Plan%20of%20GOA%202001%20A.D..pdf |
| birth_after_deed | (contradiction with the deed's own date) | the party is said to have been born after the date of the deed | 1932-1970 | https://en.wikipedia.org/wiki/Birth_certificate |
| marriage_after_deed | (contradiction with the deed's own date) | the deed cites a marriage that took place after the date of the deed | 1932-1970 | https://en.wikipedia.org/wiki/Marriage_certificate |
| title_after_deed | (contradiction with the deed's own date) | the title by which the owner holds the land is dated after the deed that disposes of it | 1932-1970 | https://en.wikipedia.org/wiki/Nemo_dat_quod_non_habet |
| power_after_deed | (contradiction with the deed's own date) | the agent acts under a power of attorney dated after the deed | 1932-1970 | https://en.wikipedia.org/wiki/Power_of_attorney |
| impossible_day | (contradiction with the deed's own date) | the calendar has no such day | 1934-1970 | https://en.wikipedia.org/wiki/Gregorian_calendar |

For the date contradictions the source only explains the document or rule; the error is plain from the deed itself.

## Tricky genuine deeds (3 of each)
- big_number_receipt
- dabolim_airport_after_1955
- east_pakistan_after_1956
- escudo_after_1959
- indian_rupees_and_paise
- judicial_commissioner_after_1963
- karachi_after_1947
- kenya_republic_after_1964
- leap_day_birth
- lieutenant_governor_after_1962
- long_lease_ending_later
- maharashtra_after_1960
- nineteenth_century_title
- old_place_names_recited
- old_rupia_debt_recited
- rbi_hundred_notes
- sbi_after_1955
- tanzania_after_1964
- telephone_and_city_zone_number
- tenancy_act_after_1965

Dates behind the genuine content were opened at: https://en.wikipedia.org/wiki/Portuguese_Indian_rupia , https://en.wikipedia.org/wiki/Portuguese_Indian_escudo , https://en.wikipedia.org/wiki/Indian_paisa , https://en.wikipedia.org/wiki/Imperial_Bank_of_India , https://en.wikipedia.org/wiki/Bombay_State , https://en.wikipedia.org/wiki/East_Pakistan , https://en.wikipedia.org/wiki/Tanganyika_(territory) , https://en.wikipedia.org/wiki/Kenya , https://en.wikipedia.org/wiki/Goa,_Daman_and_Diu , https://en.wikipedia.org/wiki/Annexation_of_Goa , https://en.wikipedia.org/wiki/Goa_Medical_College , https://en.wikipedia.org/wiki/Banco_Nacional_Ultramarino , https://en.wikipedia.org/wiki/Bombay_High_Court ; https://pt.wikipedia.org/wiki/C%C3%B3digo_Civil_Portugu%C3%AAs ; https://wiki.fibis.org/w/West_of_India_Portuguese_Railway ; https://www.goa.gov.in/wp-content/uploads/2021/12/CitizensCharterArchives.pdf (notarial records of some talukas run on after 1961).

## How it was made
- 16 styles, each its own text, not one skeleton: arrendamento, certidao_teor, doacao, extracto_registo, habilitacao, hipoteca, partilha, procuracao, promessa_particular, publica_forma, quitacao, testamento, troca, venda_apos_1961, venda_moderna, venda_saibam. Dates, sums, areas, book and folio appear in words, figures or both. Some deeds of 1930-1944 use older spellings. Lengths run from about 120 to 445 words.
- Every error fills a slot (residence, payment, boundary, office, law, title and so on) that genuine deeds fill with content right for their date. Each ordinary genuine deed shadows a forged kind: same slot, same span of dates, same villages. So date, place and slot do not give the label away.
- The generator never tests a draw for how easy it is to detect; a draw is repeated only when its length is outside 120-448 words.
- Periods of change (December 1958 to June 1959, December 1961 to June 1962) are avoided for the deed's own date.

## Limits
- The author had not seen the checker, its rules or its repository. A short project note in the author's context did mention two terms the project had been unsure about ("Nova Goa / Panaji" and "Forms I and XIV"); neither was used as a kind of error.
- The wording is modelled on notarial Portuguese, not copied from scanned Goan deeds, and there is no scanning noise.
- The Konkan railway had been talked of before 1990; the deeds cite the corporation, its line or land taken for it. "Mumbai" was a local-language name before 1995; it is an error here because a Portuguese deed uses it as the city's name.
- The number of the 1966 Civil Code decree (47 344) was seen in search results for the Diário da República and vLex, not on the Wikipedia page.
