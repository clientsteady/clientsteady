const byId = id => document.getElementById(id);
const text = (id, value) => { byId(id).textContent = value; };
const themes = ['lake', 'rustic', 'coastal'];

function httpsURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function setImage(element, photo, sizes) {
  element.alt = photo.alt;
  element.width = photo.width;
  element.height = photo.height;
  element.sizes = sizes;
  element.srcset = photo.small ? `${photo.small} ${photo.smallWidth}w, ${photo.src} ${photo.width}w` : '';
  element.src = photo.src;
}

function setupGallery(photos) {
  let index = 0;
  const figure = byId('photo');
  const previous = byId('prev');
  const next = byId('next');
  const show = () => {
    const photo = photos[index];
    setImage(figure, photo, '(min-width: 1432px) 1260px, 88vw');
    text('caption', `${photo.caption || photo.alt} · ${index + 1} of ${photos.length}`);
  };
  const change = step => {
    index = (index + step + photos.length) % photos.length;
    show();
  };
  previous.hidden = next.hidden = photos.length < 2;
  previous.addEventListener('click', () => change(-1));
  next.addEventListener('click', () => change(1));
  show();
}

function setupAnalytics(id) {
  const key = `property-analytics:${id}`;
  const disabled = `ga-disable-${id}`;
  let enabled = false;
  let loaded = false;
  let preference;
  try { preference = localStorage.getItem(key); } catch { /* storage can be blocked */ }

  function apply(allow) {
    enabled = allow;
    window[disabled] = !allow;
    if (!allow || loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : ''
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  const toggle = byId('consent-toggle');
  const options = byId('analytics-options');
  const setOpen = open => {
    options.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };

  byId('consent').hidden = false;
  setOpen(!preference);
  toggle.addEventListener('click', () => setOpen(options.hidden));
  for (const choice of ['allow', 'decline']) {
    byId(choice).addEventListener('click', () => {
      try { localStorage.setItem(key, choice); } catch { /* still applies on this page */ }
      apply(choice === 'allow');
      setOpen(false);
      text('consent-status', enabled ? 'Analytics enabled.' : 'Analytics disabled.');
      toggle.focus();
    });
  }

  apply(preference === 'allow');
  return event => {
    if (enabled && loaded) window.gtag('event', event, { transport_type: 'beacon' });
  };
}

function configureLinks(property, live) {
  if (property.demo !== false) return;

  text('notice', 'Property website preview');
  byId('photo-credit').hidden = true;
  byId('byline').hidden = true;
  const privacy = httpsURL(property.privacy);
  if (privacy) {
    const link = byId('privacy');
    link.href = privacy.href;
    link.hidden = false;
  }
  text('bookingnote', 'Booking is unavailable on this website.');

  if (!live) return;
  byId('notice').closest('aside').hidden = true;

  const tour = httpsURL(property.tour);
  if (tour) {
    byId('tourlink').href = tour.href;
    byId('tour').hidden = false;
  }

  if (property.reviews?.length) {
    byId('reviews').hidden = false;
    for (const review of property.reviews) {
      const quote = document.createElement('blockquote');
      quote.textContent = `${review.quote} — ${review.author}`;
      byId('quotes').append(quote);
    }
  }

  const track = privacy && /^G-[A-Z0-9]+$/.test(property.ga4 || '')
    ? setupAnalytics(property.ga4) : null;

  const booking = httpsURL(property.booking);
  if (booking && /(^|\.)vrbo\.com$/.test(booking.hostname)) {
    const link = byId('bookinglink');
    link.href = booking.href;
    link.hidden = false;
    text('bookingnote', 'Check current rates and book on the property’s Vrbo listing.');
    link.addEventListener('click', () => track?.('booking_referral_click'));
  }
}

async function init() {
  const requested = new URLSearchParams(location.search).get('theme');
  const theme = themes.includes(requested) ? requested : 'lake';
  const response = await fetch(`properties/${theme}.json`);
  if (!response.ok) throw new Error('Property configuration unavailable.');
  const property = await response.json();
  const live = property.demo === false && location.protocol === 'https:' &&
    property.productionHost === location.hostname;
  document.body.dataset.theme = theme;
  document.querySelector(`.preview a[href="?theme=${theme}"]`).setAttribute('aria-current', 'page');

  document.title = `${property.name} | ${property.location}`;
  for (const [selector, value] of [
    ['meta[name="description"]', property.description],
    ['meta[property="og:title"]', document.title],
    ['meta[property="og:description"]', property.description]
  ]) document.querySelector(selector).content = value;

  for (const id of ['name', 'location', 'headline', 'description']) text(id, property[id]);
  text('brand', property.name);
  text('footername', property.name);
  text('gallery-title', property.gallery);

  for (const [label, value] of Object.entries(property.stats)) {
    const item = document.createElement('div');
    const term = document.createElement('dt');
    const definition = document.createElement('dd');
    term.textContent = label;
    definition.textContent = value;
    item.append(term, definition);
    byId('stats').append(item);
  }

  for (const amenity of property.amenities) {
    const item = document.createElement('li');
    item.textContent = amenity;
    byId('features').append(item);
  }

  const [hero, ...detailPhotos] = property.photos;
  setImage(byId('hero'), hero, '100vw');
  setupGallery([...detailPhotos, hero]);
  configureLinks(property, live);
  byId('property').hidden = false;
}

init().catch(() => {
  text('error', 'This property preview could not load. Try another theme or reload the page.');
});
