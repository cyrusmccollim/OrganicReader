import { detectLanguage } from '../src/services/tts/LanguageDetector';

const SAMPLES: Record<string, string> = {
  en: 'In this proposal we describe an app that runs in a browser. It is built in an afternoon, and in an ideal world people die less often from boredom. Students in an introductory class will use it in teams, in an hour or less, and hand in an outline.',
  de: 'Der Hund und die Katze sind in dem Garten. Ich habe das Buch auf den Tisch gelegt, und sie wird es mit einem Freund lesen. Wir sind auch von der Schule gekommen.',
  fr: 'Le chat est dans la maison et les enfants jouent sur la terrasse. Nous avons vu une voiture qui passe dans la rue, et il ne sait pas où elle va.',
  es: 'El libro que tiene mi hermana está sobre la mesa, pero no puede leerlo porque trabaja hasta muy tarde. Después vamos por el parque con los amigos para hablar del viaje.',
  it: 'Il libro della ragazza è sul tavolo, anche se lei non può leggerlo. Dopo la scuola sono andato con gli amici per vedere questo film che hanno fatto. Quando torni, tutto è come prima.',
  pt: 'O livro que ela tem é muito bom, mas ele não quer ler porque também tem uma prova. Depois vamos com você para a praia, quando já for mais tarde. Isso é como uma festa.',
  nl: 'De kinderen hebben hun boeken gelezen, maar zij moeten ook nog heel veel leren. Mensen kunnen misschien een week wachten, want het jaar is lang en we zijn eigenlijk gewoon moe. Dat heeft hij gezegd.',
  pl: 'To jest książka, która leży na stole, ale nie wiem, czy może ją czytać. Dla niego jest to więcej niż praca, tak jak przez lata. Oraz po szkole idzie do domu.',
};

it.each(Object.entries(SAMPLES))('recognizes %s', (language, text) => {
  expect(detectLanguage(text)).toBe(language);
});

it('falls back to English when there is too little to go on', () => {
  expect(detectLanguage('Hello')).toBe('en');
});
