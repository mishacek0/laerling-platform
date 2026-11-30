// Demo-data for yrko. Byttes ut med ekte API senere.
const AREAS = [
  { id: 'sentrum', name: 'Oslo sentrum', lat: 59.9133, lon: 10.7389, map: 'Oslo' },
  { id: 'grunerlokka', name: 'Grünerløkka', lat: 59.9236, lon: 10.7590 },
  { id: 'frogner', name: 'Frogner', lat: 59.9226, lon: 10.7069 },
  { id: 'bjorvika', name: 'Bjørvika', lat: 59.9070, lon: 10.7570 },
  { id: 'nydalen', name: 'Nydalen', lat: 59.9490, lon: 10.7650 },
  { id: 'nordre-aker', name: 'Nordre Aker', lat: 59.9536, lon: 10.7560 },
  { id: 'alna', name: 'Alna', lat: 59.9300, lon: 10.8400, map: 'Alna' },
  { id: 'baerum', name: 'Bærum (Sandvika)', lat: 59.8890, lon: 10.5230, map: 'Sandvika' },
  { id: 'lillestrom', name: 'Lillestrøm', lat: 59.9560, lon: 11.0500, map: 'Lillestrøm' },
  { id: 'ski', name: 'Ski', lat: 59.7190, lon: 10.8350, map: 'Ski' },
];
const LINES = [
  { id: 'elektro', name: 'Elektro og datateknologi' },
  { id: 'it', name: 'Informasjonsteknologi og medieproduksjon' },
  { id: 'bygg', name: 'Bygg- og anleggsteknikk' },
  { id: 'tip', name: 'Teknologi- og industrifag' },
  { id: 'helse', name: 'Helse- og oppvekstfag' },
  { id: 'restaurant', name: 'Restaurant- og matfag' },
  { id: 'salg', name: 'Salg, service og reiseliv' },
  { id: 'frisor', name: 'Frisør, blomster, interiør og eksponeringsdesign' },
];
const COMPANIES = [
  { id: 'nordlys-elektro', name: 'Nordlys Elektro', line: 'elektro', area: 'alna', address: 'Brobekkveien 80, 0582 Oslo', lat: 59.9285, lon: 10.8300, spots: 3, employees: 85, deadline: '1. feb 2027', hue: 262, tags: ['Elinstallasjon', 'Smarthus', 'Solceller'], about: 'Vi installerer strøm, lys og smarthusløsninger i boliger og næringsbygg over hele Oslo. Lærlingene våre jobber i faste team med egen fadder fra første dag.' },
  { id: 'pixelverket', name: 'Pixelverket', line: 'it', area: 'grunerlokka', address: 'Thorvald Meyers gate 40, 0555 Oslo', lat: 59.9245, lon: 10.7580, spots: 2, employees: 24, deadline: '15. jan 2027', hue: 200, tags: ['IT-drift', 'Brukerstøtte', 'Nettverk'], about: 'Et lite IT-selskap som drifter nettverk og maskiner for skoler og kontorer. Du får ansvar tidlig og lærer både kundeservice og teknikk.' },
  { id: 'fjordbygg', name: 'Fjordbygg', line: 'bygg', area: 'baerum', address: 'Sandviksveien 26, 1337 Sandvika', lat: 59.8905, lon: 10.5260, spots: 4, employees: 140, deadline: '1. feb 2027', hue: 28, tags: ['Tømrer', 'Rehabilitering', 'Nybygg'], about: 'Fjordbygg bygger og rehabiliterer boliger i Bærum og Asker. Vi har tatt inn lærlinger hvert år siden 1998.' },
  { id: 'aker-mekaniske', name: 'Aker Mekaniske', line: 'tip', area: 'nydalen', address: 'Nydalsveien 28, 0484 Oslo', lat: 59.9495, lon: 10.7660, spots: 2, employees: 60, deadline: '1. feb 2027', hue: 210, tags: ['CNC', 'Sveising', 'Industrimekaniker'], about: 'Mekanisk verksted som lager deler til energi- og maritim industri. Moderne maskinpark og ryddig opplæringsplan.' },
  { id: 'lindehagen', name: 'Lindehagen Sykehjem', line: 'helse', area: 'nordre-aker', address: 'Kapellveien 12, 0487 Oslo', lat: 59.9545, lon: 10.7530, spots: 5, employees: 110, deadline: '1. mar 2027', hue: 150, tags: ['Helsefagarbeider', 'Eldreomsorg', 'Turnus'], about: 'Et varmt sykehjem med 90 beboere. Som lærling får du veileder, faste møter og variert hverdag på ulike avdelinger.' },
  { id: 'smak-kjokken', name: 'Smak Kjøkken', line: 'restaurant', area: 'sentrum', address: 'Karl Johans gate 12, 0154 Oslo', lat: 59.9130, lon: 10.7400, spots: 2, employees: 35, deadline: '1. feb 2027', hue: 8, tags: ['Kokk', 'Sesongmat', 'Catering'], about: 'Restaurant og catering midt i sentrum. Vi lager alt fra bunnen og lærer deg både à la carte og storkjøkken.' },
  { id: 'bolge-digital', name: 'Bølge Digital', line: 'it', area: 'bjorvika', address: 'Dronning Eufemias gate 16, 0191 Oslo', lat: 59.9075, lon: 10.7600, spots: 3, employees: 72, deadline: '1. feb 2027', hue: 280, tags: ['Mediegrafiker', 'Video', 'Sosiale medier'], about: 'Digitalbyrå som lager kampanjer, film og nettsider. Lærlingene jobber i ekte kundeprosjekter fra uke én.' },
  { id: 'strom-lys', name: 'Strøm & Lys AS', line: 'elektro', area: 'lillestrom', address: 'Storgata 5, 2000 Lillestrøm', lat: 59.9555, lon: 11.0490, spots: 2, employees: 40, deadline: '1. feb 2027', hue: 48, tags: ['Elektriker', 'Service', 'Ladeanlegg'], about: 'Lokal elektroentreprenør på Romerike. Mye service og ladeanlegg for elbil – du får se mange ulike oppdrag.' },
  { id: 'frogner-barnehager', name: 'Frogner Barnehager', line: 'helse', area: 'frogner', address: 'Bygdøy allé 40, 0265 Oslo', lat: 59.9230, lon: 10.7080, spots: 4, employees: 55, deadline: '1. mar 2027', hue: 120, tags: ['Barne- og ungdomsarbeider', 'Lek', 'Friluft'], about: 'Tre barnehager med fokus på lek og friluftsliv. Lærlinger får fast avdeling og tett oppfølging av pedagogisk leder.' },
  { id: 'lunde-sport', name: 'Lunde Sport', line: 'salg', area: 'sentrum', address: 'Torggata 9, 0181 Oslo', lat: 59.9140, lon: 10.7470, spots: 3, employees: 18, deadline: '15. feb 2027', hue: 340, tags: ['Salgsfag', 'Kundeservice', 'Butikkdrift'], about: 'Sportsbutikk med verksted for ski og sykkel. Du lærer salg, varehandel og hvordan en butikk drives.' },
  { id: 'salong-saga', name: 'Salong Saga', line: 'frisor', area: 'grunerlokka', address: 'Markveien 35, 0554 Oslo', lat: 59.9225, lon: 10.7610, spots: 1, employees: 9, deadline: '1. feb 2027', hue: 315, tags: ['Frisør', 'Farge', 'Klipp'], about: 'Liten frisørsalong med faste kunder og kreativt miljø. Du jobber side om side med erfarne frisører.' },
  { id: 'ski-bygg', name: 'Ski Bygg & Tre', line: 'bygg', area: 'ski', address: 'Jernbaneveien 4, 1400 Ski', lat: 59.7195, lon: 10.8360, spots: 2, employees: 30, deadline: '1. feb 2027', hue: 90, tags: ['Tømrer', 'Snekker', 'Trehus'], about: 'Familiebedrift som bygger trehus og hytter i Follo. Trygg arbeidsplass med kort vei fra Ski stasjon.' },
];

// Photo captions per company (img/<id>-1..4.jpg)
const PHOTO_CAPS = {
 "nordlys-elektro": [
  "Elektriker på jobb",
  "Sikringsskap",
  "Solcellepaneler",
  "Solceller på bygg"
 ],
 "strom-lys": [
  "Ladestasjon for elbil",
  "Ladepunkt",
  "Service på anlegg",
  "Sikringsskap og brytere"
 ],
 "pixelverket": [
  "Nettverkskabler",
  "Brukerstøtte",
  "Oppsett av maskiner",
  "Nettverk"
 ],
 "fjordbygg": [
  "Byggeplassen",
  "Måling og vater",
  "Rehabilitering",
  "Tømrer i arbeid"
 ],
 "ski-bygg": [
  "Hytte i skogen",
  "Snekkerverkstedet",
  "Kapping av trevirke",
  "Høvelspon"
 ],
 "aker-mekaniske": [
  "Sveising",
  "Sveiseverkstedet",
  "Arbeidsbenken",
  "Verktøy"
 ],
 "lindehagen": [
  "Omsorg for beboere",
  "Helsefagarbeider",
  "Hjelp med rullestol",
  "Aktivitet ute"
 ],
 "smak-kjokken": [
  "Restaurantkjøkkenet",
  "Varm mat",
  "Kokk ved grytene",
  "Anretning"
 ],
 "bolge-digital": [
  "Koding",
  "Filmopptak",
  "Skisser og idéer",
  "Arbeidsplassen"
 ],
 "frogner-barnehager": [
  "Lek i barnehagen",
  "Leker",
  "Bygge med klosser",
  "Lekeplassen"
 ],
 "lunde-sport": [
  "Langrenn",
  "Sykkelverkstedet",
  "Ski i fjellet",
  "På tur"
 ],
 "salong-saga": [
  "Klipp",
  "Styling",
  "Kam og saks",
  "Verktøyet"
 ]
};
