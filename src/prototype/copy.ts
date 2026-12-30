// PROTOTYPE. Approved text from "What is the final copy?" (issue 16). Do not reword here.
import fs from 'node:fs';
export const signup = 'https://app.nembadminton.dk/app/sign-up';
export const login = 'https://app.nembadminton.dk/app/home-redirect';
export const help = 'https://app.nembadminton.dk/app/help';
export const checksGuide = help + '/guides/lav-og-kontroller-den-officielle-holdopstilling';
export const startGuide = help + '/guides/opret-og-klargoer-en-holdrunde';
export const privacy = 'https://app.nembadminton.dk/privatlivspolitik';
export const github = 'https://github.com/dansk-badminton-tech/nembadminton';
export const mail = 'info@nembadminton.dk';

export const lead = 'Nembadminton tjekker rækkefølgen på holdet og mellem klubbens hold, mens du sætter dem. Tjekkene er lavet til DH-turneringen, og det er gratis at bruge.';
export const recCaption = 'Villads står på et for lavt hold. Træneren bytter to spillere, og tjekket er OK. Klub og spillere er opdigtede.';
export const usage = 'Over 40 klubber har oprettet mindst 3 holdrunder i denne sæson';
export const usageDate = 'Opgjort 30. december 2026. Her er nogle af dem:';
export const worry = 'Et sent afbud kan flytte spillere på flere hold, og så skal rækkefølgen passe igen. Nembadminton tjekker opstillingen, hver gang du ændrer den, og viser, hvilke spillere du skal se på.';
export const before = 'Villads står på Hold 2, men er placeret for højt på ranglisten i forhold til Storm på Hold 1.';
export const after = 'De to har byttet plads, og tjekket er OK.';
export const category = 'Nembadminton tjekker også, om spillerne står i den rigtige rækkefølge i hver kategori på holdet.';
export const limitHead = 'Tjekkene er en hjælp, ikke en garanti.';
export const limit = 'De dækker ikke alle regler, og ungdomsspilleres placering skal du selv vurdere. Klubben og træneren har altid ansvaret for opstillingen.';
export const steps = [
  { shot: 'afbud', title: 'Saml afbud', text: 'Del ét link med spillerne, og brug det hele sæsonen. Står en spiller med afbud allerede på et hold, bliver spilleren markeret, så du kan finde en afløser.' },
  { shot: 'players', title: 'Sæt holdene', text: 'Find spillerne med deres ranglistepoint fra badmintonplayer.dk, og sæt dem på holdene. Er du i tvivl om, hvem der kan spille, kan du lave en Plan B ved siden af.' },
  { shot: 'shared', title: 'Del opstillingen', text: 'Send et link, som alle kan åbne uden at logge ind. Ændrer du den officielle opstilling, viser linket altid den nyeste.' },
];
export const story = `Jeg hedder Daniel Fly Nygaard. Jeg er programmør og badmintonentusiast, og i 2020 begyndte jeg at bygge Nembadminton. Jeg synes, at IT skal gøre det nemmere at være træner og frivillig i en badmintonklub. Derfor er Nembadminton gratis, og der er ingen kommercielle interesser bag. Koden ligger åbent på <a href="${github}">GitHub</a>.`;
export const jesper = 'Jesper Kamp har hjulpet med at fortolke reglerne for DH-turneringen.';
export const faq = [
  ['Hvad koster det?', 'Ingenting. Nembadminton bliver drevet af frivillige, og der er ingen kommercielle interesser bag.'],
  ['Passer det til vores klub?', 'Det passer bedst til klubber med flere hold og mindst ét i DH-turneringen. Spiller I kun i regionale serier, kan I også bruge det, men tjekkene følger DH-reglerne, så I skal selv holde øje med jeres egne. Deler I spillere med en anden klub, kan I tilknytte begge klubber.'],
  ['Hvordan kommer vi i gang?', `Opret en bruger, og vælg din klub. Nembadminton henter spillerne fra badmintonplayer.dk, og så kan du oprette din første holdrunde. <a href="${startGuide}">Se vejledningen</a>`],
  ['Hvor kommer spillernes data fra?', 'Fra badmintonplayer.dk. Nembadminton har en databehandleraftale med Badminton Danmark, som leverer data, men ikke har godkendt beregningerne.'],
  ['Skal spillerne have en bruger?', 'Nej. De kan melde afbud og se opstillingen via links uden at logge ind.'],
];

const dir = 'public/prototype-local/';
const order = 'gentofte greve hvidovre hoejbjerg skovshoved vaerloese aalborg-triton esbjerg hilleroed viby kmb2010 bc37-amager gug holbaek dalum-hjallese dragoer fkif aarhus-akademisk nbk-amager valby vejgaard nyborg'.split(' ');
const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
export const logos = order.flatMap((id) => {
  const f = files.find((x) => x.replace(/\.\w+$/, '') === id);
  return f ? [{ id, src: '/prototype-local/' + f }] : [];
});
export const quote = files.includes('quote.txt') ? fs.readFileSync(dir + 'quote.txt', 'utf8') : '';
