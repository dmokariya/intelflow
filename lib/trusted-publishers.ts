const trustedPublisherDomains = [
  "indiatimes.com",
  "sebi.gov.in",
  "pib.gov.in",
  "trai.gov.in",
  "business-standard.com",
  "businesstoday.in",
  "deccanherald.com",
  "thefederal.com",
  "inc42.com",
  "entrackr.com",
  "yourstory.com",
  "theguardian.com",
  "aljazeera.com",
  "espncricinfo.com",
  "rbi.org.in",
  "amfiindia.com",
  "irdai.gov.in",
  "pfrda.org.in",
  "bbc.com",
  "bbc.co.uk",
  "thehindu.com",
  "indianexpress.com",
  "livemint.com",
  "hindustantimes.com",
  "thehindubusinessline.com",
  "ndtv.com",
  "nytimes.com",
  "federalreserve.gov",
  "sec.gov",
  "npr.org",
  "cnbc.com",
  "nasa.gov",
  "bseindia.com",
  "meity.gov.in",
  "startupindia.gov.in",
  "bcci.tv",
  "who.int",
  "mohua.gov.in",
  "imd.gov.in",
  "mib.gov.in",
];

const publisherNames: Record<string, string> = {
  "indiatimes.com": "Times of India / Economic Times",
  "sebi.gov.in": "SEBI — Official update",
  "pib.gov.in": "Press Information Bureau",
  "trai.gov.in": "TRAI — Official update",
  "business-standard.com": "Business Standard",
  "businesstoday.in": "Business Today",
  "deccanherald.com": "Deccan Herald",
  "thefederal.com": "The Federal",
  "inc42.com": "Inc42",
  "entrackr.com": "Entrackr",
  "yourstory.com": "YourStory",
  "theguardian.com": "The Guardian",
  "aljazeera.com": "Al Jazeera",
  "espncricinfo.com": "ESPNcricinfo",
  "rbi.org.in": "RBI — Official update",
  "amfiindia.com": "AMFI — Official update",
  "irdai.gov.in": "IRDAI — Official update",
  "pfrda.org.in": "PFRDA — Official update",
  "bbc.com": "BBC",
  "bbc.co.uk": "BBC",
  "thehindu.com": "The Hindu",
  "indianexpress.com": "The Indian Express",
  "livemint.com": "Livemint",
  "hindustantimes.com": "Hindustan Times",
  "thehindubusinessline.com": "The Hindu BusinessLine",
  "ndtv.com": "NDTV",
  "nytimes.com": "The New York Times",
  "federalreserve.gov": "US Federal Reserve",
  "sec.gov": "US SEC",
  "npr.org": "NPR",
  "cnbc.com": "CNBC",
  "nasa.gov": "NASA",
  "bseindia.com": "BSE India",
  "meity.gov.in": "MeitY",
  "startupindia.gov.in": "Startup India",
  "bcci.tv": "BCCI",
  "who.int": "WHO",
  "mohua.gov.in": "MoHUA",
  "imd.gov.in": "IMD",
  "mib.gov.in": "Ministry of Information & Broadcasting",
};

export function trustedPublisherUrl(value: string | URL) {
  try {
    const url = value instanceof URL ? value : new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password && (!url.port || url.port === "443")
      && trustedPublisherDomains.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export function trustedPublisherName(value: string | URL) {
  try {
    const url = value instanceof URL ? value : new URL(value);
    if (!trustedPublisherUrl(url)) return "";
    const host = url.hostname.toLowerCase();
    const domain = Object.keys(publisherNames)
      .filter((candidate) => host === candidate || host.endsWith(`.${candidate}`))
      .sort((left, right) => right.length - left.length)[0];
    return domain ? publisherNames[domain] : host.replace(/^www\./, "");
  } catch {
    return "";
  }
}
