// Finds the given name in a Malaysian name. `sure` is false when no known pattern fits.
const TITLES = /^(tan sri|puan sri|toh puan|dato['’`]? ?(seri|sri|paduka|wira|hajjah|haji|hj|dr)?|datuk ?(seri|wira|patinggi|haji|dr)?|datin ?(seri|sri|paduka|wira|dr)?|tun|yb|prof|dr|ir|ts|haji|hajah|hajjah|hj|hjh|encik|en|puan|pn|cik|mr|mrs|ms|mdm|madam|miss)\.?\s+/i;
// "son of" and "daughter of" in Malay, Indian and Borneo names. The given name comes before it.
const CHILD_OF = /\s+(bin|binti|binte|bint|bt|bte|bnt|bn|b|anak\s+(?:lelaki|perempuan)|anak|ak|a\s*[/\\]\s*[lpk]|[sd]\s*[/\\]\s*o)\.?\s+(?=\S)/i;
// Romanised Chinese family names common in Malaysia. "Wan" is left out because it is also a Malay name.
const FAMILY = new Set(`ang au aw bong boo chai cham chan chang chau cheah chee chen cheng cheok cheong chew chia chiam chiang chiew chin ching chiu cho chong choo chooi chou chow choy choong chu chua chuah chui chung chong eng er fam fan fong foo foong fung gan goh gooi goon gui guan han hau heng hew hiew ho hoe hoh hong hoo hooi hor hoo how hui hwang kang kee keh khaw kho khong khoo khor khoong kiew ko koay koh kok kong koo kow kua kuan kueh kwan kwek kwok kwong lai lam lau law lau lee leong leow lew liang liao liau liaw liew lim lin ling liong liow liu lo loh loi loke loo looi looh low lu lua lui luk lum mah mak mok moo moy neo neoh ng ngai ngan ngeow ngo ngoh ngu ong ooi oon oh pang peh phang phoon phua poh pong poon pua pui quah quek saw seah see seet seow shee siah siaw siew sim sin siow sit siu soh soo soon soong su sum sung tai tam tan tang tay te tee teh teng teo teoh tew thong thoo tiew tiong toh tok tong tsang tse voon wee wong woo woon wu yam yang yap yau yaw yeap yee yeo yeoh yeong yew yim yin yip yiu yong yoong you young yu yuen yung zhang zhao zheng zhong zhou zhu`.split(/\s+/));

const tidy = (s) => (s === s.toUpperCase() || s === s.toLowerCase()
  ? s.toLowerCase().replace(/(^|[\s\-(.'’])(\p{L})/gu, (m, a, b) => (/['’]/.test(a) ? m : a + b.toUpperCase())) : s);

export function givenName(full) {
  let s = full.replace(/[,]/g, ' ').replace(/\s+/g, ' ').trim();
  for (let t; (t = s.replace(TITLES, '')) !== s && t; ) s = t;
  const done = (name, sure) => ({ name: tidy(name.trim()) || tidy(s), sure });

  const parts = s.split(CHILD_OF);
  let first = parts[0].split('@')[0].trim();
  if (parts.length > 1 && first) return done(first.replace(/\s+(singh|kaur)$/i, ''), true);
  if (/\s(singh|kaur)\b/i.test(first)) return done(first.split(/\s+(?:singh|kaur)\b/i)[0], true);

  const words = first.split(' ');
  if (words.length === 1) return done(first, true);
  if (/^wan$/i.test(words[0])) return done(words.slice(1).join(' '), false); // Malay given name or Chinese family name
  const at = words.findIndex((w) => FAMILY.has(w.toLowerCase()));
  if (at === 0) return done(words.slice(1).join(' '), true); // Tan Wei Ling
  if (at > 0) return done(words.slice(0, at).join(' '), at === 1); // Michelle Tan Wei Ling, Michelle Tan
  return done(words.length > 2 ? words.slice(0, -1).join(' ') : words[0], false);
}
