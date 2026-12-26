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
  cs: 'Kniha je na stole, ale nikdo ji nečte, protože se všichni dívají na film. Když přišel domů, jeho sestra už spala. Jsou to lidé, které znám více než deset let, a také jejich přátelé.',
  sk: 'Kniha je na stole, ale nikto ju nečíta, lebo sa všetci pozerajú na film. Keď prišiel domov, jeho sestra už spala. Bol to deň, ako keby sa nič nestalo, a my sme boli radi, že sme spolu alebo aspoň blízko.',
  ro: 'Cartea este pe masă, dar nu o citește nimeni pentru că toți se uită la un film. Când a ajuns acasă, sora lui dormea. Sunt oameni pe care îi cunosc de mai mult de zece ani, din orașul acesta.',
  hu: 'A könyv az asztalon van, de senki nem olvassa, mert mindenki egy filmet néz. Amikor hazaért, a nővére már aludt. Azt mondta, hogy ez volt az a nap, amikor minden megváltozott, és nem csak neki.',
  sv: 'Boken ligger på bordet, men ingen läser den för att alla tittar på en film. När han kom hem hade hans syster redan somnat. Det är människor som jag har känt i mer än tio år, och de är inte från staden.',
  no: 'Boken ligger på bordet, men ingen leser den fordi alle ser på en film. Da han kom hjem, hadde søsteren hans allerede sovnet. Det er folk som jeg har kjent i mer enn ti år, og de er ikke fra byen.',
  fi: 'Kirja on pöydällä, mutta kukaan ei lue sitä, koska kaikki katsovat elokuvaa. Kun hän tuli kotiin, hänen siskonsa oli jo nukahtanut. Se oli päivä, jolloin kaikki muuttui, ja niin me vain olemme olleet täällä. Joka ilta on sama.',
  tr: 'Kitap masanın üzerinde ama kimse okumuyor çünkü herkes bir film izliyor. Eve geldiğinde kız kardeşi uyumuştu. Bu insanlar benim için çok önemli ve onlar daha iyi bir hayat istiyor. Her gün biraz daha gibi.',
  ca: 'El llibre és a la taula, però ningú no el llegeix perquè tots miren una pel·lícula. Quan va arribar a casa, la seva germana ja dormia. Són persones que conec de fa més de deu anys, amb els seus amics del poble.',
  vi: 'Quyển sách ở trên bàn nhưng không ai đọc vì mọi người đang xem phim. Khi anh ấy về đến nhà, em gái đã ngủ rồi.',
  hi: 'किताब मेज़ पर है, लेकिन कोई उसे नहीं पढ़ रहा है क्योंकि सब लोग फ़िल्म देख रहे हैं। वह घर में आया और उसकी बहन सो चुकी थी।',
  ne: 'किताब टेबुलमा छ, तर कसैले पढिरहेको छैन किनभने सबैजना फिल्म हेरिरहेका छन्। उनीहरूलाई यो घर मन पर्छ।',
  uk: 'Книга лежить на столі, але ніхто її не читає, бо всі дивляться фільм.',
  ru: 'Книга лежит на столе, но никто её не читает, потому что все смотрят фильм.',
  ar: 'الكتاب على الطاولة ولكن لا أحد يقرأه لأن الجميع يشاهدون فيلما.',
  ka: 'წიგნი მაგიდაზე დევს, მაგრამ არავინ კითხულობს.',
  zh: '书在桌子上，但是没有人看，因为大家都在看电影。',
};

it.each(Object.entries(SAMPLES))('recognizes %s', (language, text) => {
  expect(detectLanguage(text)).toBe(language);
});

it('falls back to English when there is too little to go on', () => {
  expect(detectLanguage('Hello')).toBe('en');
});
