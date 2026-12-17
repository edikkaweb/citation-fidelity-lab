// Preserve links shared before the split into two server-readable editions.
const url = new URL(location.href);
if (url.searchParams.get('lang')==='en' && document.documentElement.lang==='fr') {
    const next = new URL('index-en.html',url);
    next.hash=url.hash;
    location.replace(next);
}
