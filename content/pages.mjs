// Content for the guide pages. scripts/pages.mjs turns these into /guides/* at build
// time, plus sitemap.xml. Style rules: short, plain, no em/en dashes, facts only
// (every claim here was checked against the live cleaner or a cited source).

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

// keep: the part that stays; trackers: [[text, label]]; clean: result; note: small text after it
function anatomy(keep, trackers, clean, note, label = 'Example of a tracked link') {
  const trk = trackers.map(([t, l]) => `<span class="seg trk"><code>${esc(t)}</code><small>${esc(l)}</small></span>`).join('\n      ');
  return `<figure class="anatomy" aria-label="${esc(label)}">
    <div class="anat-url">
      <span class="seg keep">${esc(keep)}</span>
      ${trk}
    </div>
    <div class="anat-clean">${TICK}<code>${esc(clean)}</code><span>${esc(note)}</span></div>
  </figure>`;
}

// rows: [[cell, cell, ...]]; cells are trusted HTML (use <code> for params)
function table(head, rows, caption = '') {
  const th = head.map((h) => `<th scope="col">${h}</th>`).join('');
  const tr = rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n        ');
  return `<div class="tbl"><table>
      <thead><tr>${th}</tr></thead>
      <tbody>
        ${tr}
      </tbody>
    </table></div>${caption ? `\n  <p class="tbl-cap">${caption}</p>` : ''}`;
}

const c = (s) => `<code>${esc(s)}</code>`;

export const PUBLISHED = '2026-10-31';
export const MODIFIED = '2026-11-01';

// ---------------------------------------------------------------- article helpers
// Every fact in the article below was checked against the linked source (verbatim quotes on file).
const SRC = {
  webkit2020: ['WebKit: Full third-party cookie blocking and more (2020)', 'https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/'],
  mozilla2022: ['Mozilla: Total Cookie Protection by default (2022)', 'https://blog.mozilla.org/en/mozilla/firefox-rolls-out-total-cookie-protection-by-default-to-all-users-worldwide/'],
  appleAtt: ['Apple Support: If an app asks to track your activity', 'https://support.apple.com/en-us/102420'],
  webkit2019: ['WebKit: Intelligent Tracking Prevention 2.2 (2019)', 'https://webkit.org/blog/8828/intelligent-tracking-prevention-2-2/'],
  apple2023: ['Apple Newsroom: new privacy features, June 2023', 'https://www.apple.com/newsroom/2023/06/apple-announces-powerful-new-privacy-and-security-features'],
  firefoxStrip: ['Firefox source docs: Query parameter stripping', 'https://firefox-source-docs.mozilla.org/toolkit/components/antitracking/anti-tracking/query-stripping/index.html'],
  iccl: ['ICCL: The biggest data breach (2022, PDF)', 'https://www.iccl.ie/wp-content/uploads/2022/05/Mass-data-breach-of-Europe-and-US-data-1.pdf'],
  icclPage: ['ICCL: Report on the scale of real time bidding data broadcasts', 'https://www.iccl.ie/digital-data/iccl-report-on-the-scale-of-real-time-bidding-data-broadcasts-in-the-u-s-and-europe/'],
  ftcPress: ['FTC: press release on the data broker report (2014)', 'https://www.ftc.gov/news-events/news/press-releases/2014/05/ftc-recommends-congress-require-data-broker-industry-be-more-transparent-give-consumers-greater'],
  ftcReport: ['FTC: Data Brokers, A Call for Transparency and Accountability (2014, PDF)', 'https://www.ftc.gov/system/files/documents/reports/data-brokers-call-transparency-accountability-report-federal-trade-commission-may-2014/140527databrokerreport.pdf'],
  kochava: ['FTC sues Kochava (2022)', 'https://www.ftc.gov/news-events/news/press-releases/2022/08/ftc-sues-kochava-selling-data-tracks-people-reproductive-health-clinics-places-worship-other'],
  xmode: ['FTC order against X-Mode Social (2024)', 'https://www.ftc.gov/news-events/news/press-releases/2024/01/ftc-order-prohibits-data-broker-x-mode-social-outlogic-selling-sensitive-location-data'],
  solove: ["Daniel Solove: \"I've Got Nothing to Hide\" and Other Misunderstandings of Privacy (2007)", 'https://digital.sandiego.edu/sdlr/vol44/iss4/5'],
  snowden: ['Mic: Edward Snowden on privacy (2015)', 'https://www.mic.com/articles/119602/in-one-quote-edward-snowden-summed-up-why-our-privacy-is-worth-fighting-for'],
  rocher: ['Rocher, Hendrickx and de Montjoye, Nature Communications (2019)', 'https://www.nature.com/articles/s41467-019-10933-3'],
  montjoye: ['de Montjoye et al., Unique in the Crowd, Scientific Reports (2013)', 'https://www.nature.com/articles/srep01376'],
  likes: ['Youyou, Kosinski and Stillwell, PNAS (2015)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4313801/'],
  target: ['Forbes: How Target figured out a teen girl was pregnant (2012)', 'https://www.forbes.com/sites/kashmirhill/2012/02/16/how-target-figured-out-a-teen-girl-was-pregnant-before-her-father-did'],
  pillar: ['The Guardian: Church official resigns after location data report (2021)', 'https://www.theguardian.com/us-news/2021/jul/21/church-official-resigns-grindr-use-location-data-obtained-the-pillar'],
  orbitz: ['BBC: Orbitz shows Mac users pricier hotels (2012)', 'https://www.bbc.com/news/technology-18595347'],
  krebs: ['Krebs on Security: National Public Data breach (2024)', 'https://krebsonsecurity.com/2024/08/nationalpublicdata-com-hack-exposes-a-nations-data/'],
  cnbc: ['CNBC: Billions of records and Social Security numbers stolen (2024)', 'https://www.cnbc.com/2024/08/15/billions-records-social-security-numbers-and-data-stolen-allegedly.html'],
  gravy: ['TechCrunch: Gravy Analytics breach (2025)', 'https://techcrunch.com/2025/01/13/gravy-analytics-data-broker-breach-trove-of-location-data-threatens-privacy-millions/'],
};
const cited = [];
// numbered citation, in order of first use
const ref = (...keys) => keys.map((k) => {
  if (!SRC[k]) throw new Error(`unknown source ${k}`);
  let n = cited.indexOf(k) + 1;
  if (!n) n = cited.push(k);
  return `<sup class="ref"><a href="#src-${n}" aria-label="Source ${n}">${n}</a></sup>`;
}).join('');
const sourceList = () => `<details class="sources-box" id="sources"><summary>Sources (${cited.length})</summary>
  <ol class="sources">
    ${cited.map((k, i) => `<li id="src-${i + 1}"><a href="${SRC[k][1]}" rel="noopener">${esc(SRC[k][0])}</a></li>`).join('\n    ')}
  </ol></details>`;

const ARTICLE = {
  path: '/guides/why-being-tracked-matters',
  lang: 'en',
  title: "So what if I'm tracked? Why it still matters",
  description: 'Every link you share can say who you are and who gets paid. What that data reveals, where it goes, and why "I have nothing to hide" misses the point.',
  card: 'What a shared link gives away, where that data ends up, and why "nothing to hide" misses the point.',
  intro: `<p class="lead">You send a friend a link to some sneakers. This is what goes with it.</p>
  <div class="xr">
    <div class="xr-top">The link you shared</div>
    <div class="xr-url">amazon.com/dp/B0CK1RUN42<span class="hl c-pay">?tag=example-20</span><span class="hl c-where">&amp;ascsubtag=ig_story</span><span class="hl c-click">&amp;gclid=sample…</span></div>
    <ul class="xr-keys">
      <li class="c-pay"><i class="dot"></i><span><b>Who gets paid</b> if your friend buys</span></li>
      <li class="c-where"><i class="dot"></i><span><b>Where it was posted</b>, an Instagram story</span></li>
      <li class="c-click"><i class="dot"></i><span><b>The Google ad you clicked</b> to find them</span></li>
    </ul>
    <div class="xr-clean"><code>amazon.com/dp/B0CK1RUN42</code><span>Same sneakers. Nothing attached.</span></div>
  </div>
  <p class="punch">One link says little. <span>Thousands of them describe your life.</span></p>
  <div class="strip">
    <div><b>747<small> times</small></b><span><strong>a day, your data is put up for auction.</strong> What you read and where you are goes out to ad companies bidding for your attention, every single day.${ref('iccl')}</span></div>
    <div><b>99.98%</b><span><strong>of people can be named from "anonymous" data.</strong> A few details like age, postcode and gender are enough to connect the pieces. Removing your name doesn't make you anonymous.${ref('rocher')}</span></div>
    <div><b>4</b><span><strong>location snapshots are enough to find you.</strong> A snapshot is where your phone was at one moment, like home at 11 p.m. or the office at 9 a.m. Apps and phone networks collect these all day. In a study of 1.5 million people, just 4 of them picked out 95%, so your location history leads straight back to you.${ref('montjoye')}</span></div>
  </div>`,
  body: `<h2>"I have nothing to hide."</h2>
  <p>Privacy was never about hiding crimes. It's about who gets to know your habits, your health and where you go, and what they do with it.</p>
  <blockquote>"Arguing that you don't care about the right to privacy because you have nothing to hide is no different than saying you don't care about free speech because you have nothing to say."${ref('snowden')}<cite>Edward Snowden</cite></blockquote>

  <h2>What "nothing to hide" misses</h2>
  <ul class="points">
    <li><b>They know more than you told them.</b> From 300 Facebook Likes, a computer judged people's personality better than their own spouse could.${ref('likes')} Target gave shoppers a pregnancy score from about 25 products they bought.${ref('target')}</li>
    <li><b>Your location is for sale.</b> The FTC sued a data broker, alleging its data could reveal visits to reproductive health clinics, places of worship and shelters.${ref('kochava')}</li>
    <li><b>It can go public.</b> A top US church official resigned after a news site used commercially available app data showing he used Grindr and visited gay bars.${ref('pillar')}</li>
    <li><b>It leaks.</b> In 2024, 2.9 billion rows of personal records from one data broker were put up for sale.${ref('krebs')}</li>
    <li><b>It changes what you see.</b> Orbitz showed Mac users different, and in many cases pricier, hotels.${ref('orbitz')}</li>
    <li><b>It isn't only yours.</b> When a friend taps the link you sent, their click is tracked too, and tied back to your share.</li>
  </ul>

  <h2>Why there's more of it now</h2>
  <p>Browsers started blocking tracking cookies, so the tracking moved into the links you share.${ref('webkit2019')} Apple now strips it from links in Messages and Mail.${ref('apple2023')}</p>

  <h2>Why companies do it</h2>
  <p>Money. The more they know about you, the more your attention sells for. Real time bidding alone is an industry worth over $117 billion.${ref('icclPage')}</p>

  <h2>Before you share</h2>
  <ul class="points">
    <li>Clean the link. Paste it in the box above.</li>
    <li>Tap "Ask App Not to Track" when an app asks.</li>
    <li>Give apps your location only while you use them.</li>
  </ul>
  <p class="kicker">Every clean link is one less thread back to you.</p>
  ${sourceList()}`,
};


export const PAGES = [
  ARTICLE,
  // ---------------------------------------------------------------- English
  {
    path: '/guides/what-does-s-20-mean-on-x',
    lang: 'en',
    title: 'What does ?s=20 mean in X links?',
    seoTitle: 'What does ?s=20 mean in X links? What it tells X about you',
    description: 'X adds s=, t= and similar codes to every link you copy. Learn what each one records, which parts of the link you need, and how to remove them for free.',
    modified: '2026-11-08',
    card: 'The share code X adds to every copied post, and what each number means.',
    intro: `<p class="lead">It's a share code. When you copy or share a post, X adds ${c('s=')} to the link to record which device and which share button you used. ${c('s=20')} means the link was copied with Copy link on X's website. The post opens the same without it.</p>
  ${anatomy('x.com/jack/status/20', [['?s=20', 'device and button'], ['&t=sample…', 'share token']], 'x.com/jack/status/20', 'Same post. Nothing attached.')}`,
    body: `<h2>Common s= codes</h2>
  ${table(['Code', 'Where the link came from'], [
    [c('19'), 'Android app, Copy link'],
    [c('20'), 'X website, Copy link'],
    [c('21'), 'iOS app, Copy link'],
    [c('46'), 'iPhone app, Copy link'],
    [c('08'), 'Android app, shared to WhatsApp'],
    [c('24'), 'iOS app, shared to WhatsApp'],
    [c('28'), 'iOS app, shared to Telegram'],
    [c('35'), 'Android app, shared to Telegram'],
    [c('09'), 'Android app, shared to another app'],
    [c('12'), 'iOS app, shared to another app'],
  ], 'Codes come from the code of X\'s own website, as listed by the open source <a href="https://github.com/obsidianforensics/unfurl/blob/main/unfurl/parsers/parse_twitter.py" rel="noopener">Unfurl</a> project. There are 71 in total.')}
  <h2>What about t= and a=?</h2>
  <p>Older links also carry ${c('t=')}, newer ones ${c('a=')}. X doesn't document either. The value changes from share to share, so it works like an ID for that one share and can lead back to the account that shared it. The post doesn't need either one to open.</p>
  <h2>How to clean it</h2>
  <p>Paste the link in the link cleaner above. You get the plain link back, ready to copy.</p>`,
  },
  {
    path: '/guides/youtube-si-parameter',
    lang: 'en',
    title: 'What is ?si= in YouTube links?',
    seoTitle: 'What is ?si= in YouTube links? What it tells YouTube about you',
    description: 'YouTube adds si to every link you share. Learn what this share ID records, which parts of the link you need, and how to remove it for free.',
    modified: '2026-11-08',
    card: 'The share ID YouTube adds when you tap Share, and which parts of the link to keep.',
    intro: `<p class="lead">It's a share ID. Since September 2023, YouTube adds ${c('si=')} to every link made with the Share button, with a new value each time. The video doesn't need it. Because every share gets its own ID, a click on your link can be traced back to your share.</p>
  ${anatomy('youtu.be/dQw4w9WgXcQ?t=42', [['&si=SampleShare', 'share ID']], 'youtu.be/dQw4w9WgXcQ?t=42', 'Same video, same start time.')}`,
    body: `<h2>What to keep and what to drop</h2>
  ${table(['Part', 'What it does', 'Needed?'], [
    [c('v='), 'The video, on youtube.com/watch links', 'Yes'],
    [c('t='), 'Where the video starts', 'Yes'],
    [`${c('list=')} ${c('index=')}`, 'The playlist and the position in it', 'Yes'],
    [c('si='), 'Share ID', 'No'],
    [c('pp='), 'Extra data YouTube adds when you open a video from search', 'No'],
    [c('feature='), 'Which YouTube button made the link', 'No'],
  ])}
  <p>Spotify uses the same name, ${c('si')}, for the same job on shared songs and playlists.</p>
  <h2>How to clean it</h2>
  <p>Paste the link in the link cleaner above. You get the plain link back, ready to copy.</p>`,
  },
  {
    path: '/guides/remove-tracking-from-tiktok-links',
    lang: 'en',
    title: 'How to remove tracking from TikTok links',
    seoTitle: 'TikTok link cleaner: remove tracking from TikTok links',
    description: 'TikTok share links carry tags like _t, _r and sender_device. What they mean, and a free link cleaner that gives you a plain video link.',
    card: 'What _t, _r and sender_device mean, and how to get a plain video link.',
    intro: `<p class="lead">Tap Share on TikTok and you get a short link like ${c('vt.tiktok.com/ZS…')}, made fresh for that share. When it opens, it turns into the video address plus tags such as ${c('_t')}, ${c('_r')}, ${c('sender_device')} and ${c('is_from_webapp')}. The video only needs the part before the ${c('?')}.</p>
  ${anatomy('tiktok.com/@creator/video/7312…', [['?_t=ZS-8x…', 'share token'], ['&_r=1', 'share flag'], ['&sender_device=pc', 'device']], 'tiktok.com/@creator/video/7312…', 'Same video. Nothing attached.')}`,
    body: `<h2>What the tags mean</h2>
  ${table(['Tag', 'What it records'], [
    [c('_t'), 'A token for that share'],
    [c('_r'), 'A flag TikTok adds to shared links'],
    [`${c('is_from_webapp')} ${c('sender_device')}`, 'Whether it was shared from the website or the app, and on what device'],
  ], 'TikTok adds several more share tags.')}
  <h2>How to clean it</h2>
  <p>Paste the link in the link cleaner above. You get the plain link back, ready to copy.</p>`,
  },
  {
    path: '/guides/remove-affiliate-from-shopee-links',
    lang: 'en',
    title: 'How to remove the affiliate from a Shopee link',
    seoTitle: 'Shopee link cleaner: remove the affiliate from a link',
    description: "Shopee affiliate links carry the affiliate's ID, an_ followed by a number. How to spot it, and a free link cleaner for a plain product link.",
    card: 'How to spot the affiliate ID (an_ plus a number) and get a plain product link.',
    intro: `<p class="lead">Affiliate links on Shopee (${c('s.shopee.co.id/…')}, ${c('shope.ee/…')}) open the product with the affiliate's ID attached. It's written as ${c('an_')} plus a number, in ${c('utm_source')} and ${c('mmp_pid')}. That account earns a commission if you buy. You don't need any of these tags to see the product.</p>
  ${anatomy('shopee.co.id/opaanlp/123/456', [['?utm_source=an_12…', 'affiliate ID'], ['&mmp_pid=an_12…', 'affiliate ID'], ['&uls_trackid=…', 'who shared it']], 'shopee.co.id/opaanlp/123/456', 'Same product. No affiliate.')}`,
    body: `<h2>What the tags mean</h2>
  ${table(['Tag', 'What it is'], [
    [`${c('utm_source=an_…')} ${c('mmp_pid=an_…')}`, "Affiliate ID. The number is the affiliate's account."],
    [c('uls_trackid'), 'Share ID for the person who sent the link'],
    [c('utm_…'), 'Details of the affiliate campaign'],
  ], 'Shopee adds about ten tags to an affiliate link.')}
  <h2>How to clean it</h2>
  <p>Paste the link in the link cleaner above. You get the plain link back, ready to copy.</p>
  <p>One catch: some affiliate links come with a seller voucher. A clean link drops it too, so if you want the voucher, use the original link. The same goes for supporting the person who shared it.</p>`,
  },
  {
    path: '/guides/remove-amazon-affiliate-tag',
    lang: 'en',
    title: 'How to remove the affiliate tag from Amazon links',
    seoTitle: 'Amazon link cleaner: remove the affiliate tag',
    description: 'On Amazon the affiliate ID is the tag= value, like name-20. How to find it, what linkCode and ascsubtag do, and a free link cleaner to remove it.',
    card: 'Where the tag= affiliate ID hides, and what the other Amazon tags do.',
    intro: `<p class="lead">On Amazon the affiliate ID is the ${c('tag=')} value. On amazon.com it ends in ${c('-20')}, which Amazon adds to every Associates ID. The tag doesn't change the price. It decides who gets the commission.</p>
  ${anatomy('amazon.com/dp/B0DKHZ1JLG', [['?tag=name-20', 'affiliate ID'], ['&linkCode=ogi', 'affiliate link'], ['&ascsubtag=…', 'sub ID']], 'amazon.com/dp/B0DKHZ1JLG', 'Same product. No affiliate.')}`,
    body: `<h2>What the tags mean</h2>
  ${table(['Tag', 'What it is'], [
    [c('tag'), 'Affiliate ID (Amazon Associates)'],
    [`${c('linkCode')} ${c('linkId')}`, 'How the affiliate link was made'],
    [c('ascsubtag'), "The affiliate's own sub ID, often one per post or video"],
    [`${c('ref=')} ${c('crid')} ${c('qid')} ${c('sr')}`, 'Where on Amazon you clicked, and the search you came from'],
  ])}
  <p>Other Amazon stores work the same way. Their tags end differently, like ${c('-21')} on amazon.co.uk.</p>
  <h2>How to clean it</h2>
  <p>Paste the link in the link cleaner above. You get the plain link back, ready to copy.</p>`,
  },
];

export const INDEX = {
  path: '/guides/',
  title: 'Link cleaner guides: tracking in shared links',
  description: 'Short guides to the tracking and affiliate tags in YouTube, TikTok, X, Shopee and Amazon links, and a free link cleaner to remove them.',
  h1: 'Guides',
  lead: 'What the extra bits in shared links mean, platform by platform, and how to get rid of them.',
};
