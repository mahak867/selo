# Blind test set 3: Goan, Damão and Diu land papers

`node make.js` writes `set.json` and `meta.json` (seeded, same output every run). `node check.js` tests the rules and exits 1 if any is broken.

320 invented papers in Portuguese, 1930 to 1970: 160 forged (32 kinds x 5, one planted error each) and 160 genuine (100 ordinary, 60 tricky in 12 sorts x 5). 17 styles. `date` is the day the paper was made; for the 5 certified copies it is the day of the copy. Every paper, forged or genuine, carries one extra sentence or phrase in the same slots, so shape does not give the label away. Both labels have the same number of papers in each five-year period.

## Planted kinds

| kind | true from / until | why | page opened |
|---|---|---|---|
| data-impossivel | never | no such day (31 April, 29 Feb in a common year) | arithmetic |
| idade-contra-nascimento | - | stated age does not fit birth date and paper date | arithmetic |
| registo-posterior | - | register entry told as done, dated 2+ years after the paper | arithmetic |
| dia-da-semana-errado | - | that date was another weekday | arithmetic |
| prazo-mal-contado | - | term in years does not fit start and end dates | arithmetic |
| morto-que-intervem | - | someone dead for years acts in the paper | arithmetic |
| casamento-antes-do-nascimento | - | adult act dated before that person's birth | arithmetic |
| facto-futuro-como-passado | - | event told as past, dated 2+ years later | arithmetic |
| euro | from 1 Jan 1999 | currency introduced | en.wikipedia.org/wiki/Euro |
| aadhaar | from 28 Jan 2009 | UIDAI set up; numbers from Sept 2010 | en.wikipedia.org/wiki/Aadhaar |
| grafia-1990 | from 16 Dec 1990 | silent consonants dropped (ação, diretor) | en.wikipedia.org/wiki/Portuguese_Language_Orthographic_Agreement_of_1990 |
| codigo-postal-indiano | from 15 Aug 1972 | PIN codes; Goa is 403 | en.wikipedia.org/wiki/Postal_Index_Number |
| gps | from 1978 | project 1973, first satellite 1978 | en.wikipedia.org/wiki/Global_Positioning_System |
| mumbai | from Nov 1995 | Bombay renamed | en.wikipedia.org/wiki/Mumbai |
| estado-de-goa | from 30 May 1987 | statehood and the North and South districts | en.wikipedia.org/wiki/North_Goa_district |
| paquistao | from 14 Aug 1947 | independence | en.wikipedia.org/wiki/Partition_of_India |
| emirados-arabes | from 2 Dec 1971 | federation formed (before: Trucial States) | en.wikipedia.org/wiki/United_Arab_Emirates |
| maputo | from Feb 1976 | Lourenço Marques renamed | en.wikipedia.org/wiki/Maputo |
| state-bank-of-india | from 1 Jul 1955 | was the Imperial Bank of India | en.wikipedia.org/wiki/State_Bank_of_India |
| pide | from 1945 | took over from the PVDE | en.wikipedia.org/wiki/PIDE |
| ministerio-do-ultramar | from 1951 | colonies became overseas provinces | pt.wikipedia.org/wiki/Ministério_do_Ultramar |
| escudo-da-india-cedo | from 1 Jan 1959 | replaced the rupia | en.wikipedia.org/wiki/Portuguese_Indian_escudo |
| propriedade-horizontal | from 14 Oct 1955 | regime created by Decreto-Lei 40.333 | dissertation, estudogeral.sib.uc.pt/retrieve/271092/ |
| esferografica | from 1938 / Oct 1945 | Bíró's patent / first successful sale | en.wikipedia.org/wiki/Ballpoint_pen |
| territorio-da-uniao-cedo | from 19 Dec 1961 | Union Territory after annexation | en.wikipedia.org/wiki/Goa,_Daman_and_Diu |
| sao-jose-vaz | from 21 Jan 1995 | beatified 1995, canonised 14 Jan 2015 | en.wikipedia.org/wiki/Joseph_Vaz |
| concordata-cedo | from 7 May 1940 | Concordat signed | en.wikipedia.org/wiki/Concordat_of_1940 |
| aeroporto-de-dabolim-cedo | from 1955 | airport built and opened | en.wikipedia.org/wiki/Dabolim_Airport |
| annas-tarde | until 1957 | Indian rupee decimalised | en.wikipedia.org/wiki/Indian_anna |
| autoridade-portuguesa-tarde | until 19 Dec 1961 | end of Portuguese rule | en.wikipedia.org/wiki/Goa,_Daman_and_Diu |
| india-britanica-tarde | until Aug 1947 | end of British rule | en.wikipedia.org/wiki/Partition_of_India |
| nagar-aveli-tarde | until 2 Aug 1954 | Dadra fell in July, Nagar Haveli in August | en.wikipedia.org/wiki/Dadra_and_Nagar_Haveli |

## Tricky genuine sorts (5 each)

| sort | what looks odd but is right |
|---|---|
| titulo-muito-antigo | titles of 1690 to 1868, some priced in xerafins |
| termo-distante | leases and rights ending 50 to 99 years later |
| nome-parece-lugar | people called Israel, Macau, Timor, Lisboa, Damão |
| moeda-antiga-citada | rupias, tangas or escudos quoted from an old dated paper |
| nome-antigo-de-lugar | Lourenço Marques, Ceilão, Estados da Trégua, Mysore, Estado de Bombaim |
| estado-da-india-antes-de-1950 | "Estado da Índia" meaning Portuguese India |
| instituicao-que-surpreende | Imperial Bank, Reserve Bank, League of Nations, Mormugão railway, BNU |
| codigo-de-1867-tardio | the 1867 Civil Code still law in Goa in 1964 to 1970 |
| dia-29-de-fevereiro | real leap days, two of them the paper's own date |
| pessoa-muito-idosa | ages of 91 to 103 that add up |
| certidao-de-titulo-antigo | certified copies quoting a 1928 to 1939 deed in its old spelling and money |
| novidade-ja-existente | things new to the period but already there (airport 1957+, Pakistan 1949+) |

Other pages opened for these: Goa_civil_code, Mysore_State, Portuguese_Indian_rupia, Names_of_Sri_Lanka, Reserve_Bank_of_India, League_of_Nations, Mormugao, Panaji, Banco_Nacional_Ultramarino (all en.wikipedia.org).

## Known limits

- Built from about 40 document frames, so wording repeats between papers; it is clean typed text, with no scanning noise.
- Names are random combinations; a match with a real person would be chance. Villages are real, property names and numbers invented.
- `check.js` knows only the facts listed in it. It cannot vouch for legal niceties of the time, such as which office did what.
- Weekday, age and term errors need arithmetic; a few need two clauses read together.
- Pre-1946 spelling covers the common words with a differential accent, not every rule of the time.
- The BNU page is unclear on when its Goa branch closed, so the bank appears only in a genuine paper before 1950.
