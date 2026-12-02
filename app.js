import { chronology, periods, people, places, works, ideas, objects, sources } from './data.js';
import { comparisons } from './comparisons.js';
import { readings } from './readings.js';

const galleryOrder = ['bhagur-wada','fergusson-photo','india-house-photo','cama-rana-photo','tilak-portrait','edition-1857','dhingra-document','cellular-photo'];
const gallery = objects.filter(record => record.image).sort((a,b) => galleryOrder.indexOf(a.id) - galleryOrder.indexOf(b.id));

const sections = {
  chronology: ['THE LIFE','Chronology','Follow the record from his birth in Bhagur to his death in Bombay.','Browse by period or narrow the record by people, places and works.',chronology],
  people: ['FAMILY AND CONNECTIONS','People','Family, collaborators, critics and witnesses in the historical record.','Open a profile to see the events and sources connected with that person.',people],
  places: ['HISTORICAL GEOGRAPHY','Places','Explore the towns, institutions and sites that shaped the chronology.','Historical and present-day place names appear together where they help locate the record.',places],
  works: ['THE READING ROOM','Works','Read summaries, then explore the original texts, translations and archival scans.','The reading links identify the language, edition and available excerpts.',[works.find(work => work.id === 'sagaras'), ...works.filter(work => work.id !== 'sagaras')]],
  ideas: ['POLITICAL AND LITERARY THOUGHT','Ideas','Trace arguments across texts and compare them with contemporary critics and later scholarship.','The date and setting of each text help explain what argument Savarkar was making.',ideas],
  compare: ['READ THE EVIDENCE SIDE BY SIDE','Compare the ideas','Choose a question and examine two records or readings together.','Each comparison links back to the texts or historical records behind it.',comparisons],
  gallery: ['PHOTOGRAPHS AND FACSIMILES','Gallery','Explore portraits, historical sites and pages from the archive.','Open an image to see it in full with its credit, licence and related records.',gallery],
  objects: ['MATERIAL HISTORY','Objects and places of custody','Historical images, personal belongings and the records that locate them.','Each entry identifies an institution, a reported location or a gap in the public record.',objects],
  sources: ['EVIDENCE','Sources and method','Find the records behind the archive and see how they were used.','Primary records, scholarship, institutional records and commemorative accounts carry different kinds of evidence.',sources],
};

const statusNames = {documented:'Documented',qualified:'With caveat',disputed:'Disputed detail'};
const statusClass = {qualified:'status-qual',disputed:'status-disc'};
const fields = ['period','person','place','work','status','kind','type','q'];
const references = new Map(sources.map((source, index) => [source.id,{...source, number:index + 1}]));
const title = document.querySelector('#section-title');
const archive = document.querySelector('#archive');
const featured = document.querySelector('#featured');
const filters = document.querySelector('#filters');
const results = document.querySelector('#results');
const dialog = document.querySelector('#details');
const dialogBody = document.querySelector('#dialog-body');
let active = 'chronology';
let selection = {};
let lastTrigger;
let selectedTopic;
let galleryRecord;
let gallerySequence = [];

function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;',
  })[char]);
}

function searchText(value) {
  return String(value).normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
}

function readRoute() {
  const [route, query = ''] = location.hash.slice(1).split('?');
  const [section, detail] = route.split('/');
  const params = new URLSearchParams(query);
  return {
    section: Object.hasOwn(sections, section) ? section : 'chronology',
    atHome: !section || section === 'home' || section === 'main',
    detail,
    params: Object.fromEntries(fields.map(key => [key, params.get(key) ?? ''])),
  };
}

function updateAddress() {
  const params = new URLSearchParams(fields.filter(key => selection[key]).map(key => [key,selection[key]]));
  history.replaceState(null, '', '#' + active + (params.size ? '?' + params : ''));
}

function selectField(label, key, options, all) {
  return `<div class="field"><label for="filter-${key}">${label}</label><select id="filter-${key}" data-filter="${key}">
    <option value="">${all}</option>${options.map(([value, name]) => `<option value="${escape(value)}">${escape(name)}</option>`).join('')}
  </select></div>`;
}

function searchField() {
  return '<div class="field field-search"><label for="filter-q">Search</label><input id="filter-q" data-filter="q" type="search" placeholder="Search this section"></div>';
}

function facets(records) {
  return [...new Set(records.map(item => item.kind))].sort().map(kind => [kind,kind]);
}

function indexOptions(records, field) {
  const keys = new Set(chronology.flatMap(item => item[field] ?? []));
  return records.filter(record => keys.has(record.id)).map(item => [item.id,item.title]).sort((a,b) => a[1].localeCompare(b[1]));
}

function renderControls() {
  if (active === 'chronology') {
    filters.innerHTML = `<div class="periods" role="group" aria-label="Life period">
      ${[['','All periods','1883–1966'], ...periods].map(([id, name, date]) => `<button type="button" class="pill" data-period="${id}">${name}<span class="period-year">${date}</span></button>`).join('')}
      </div><div class="filter-grid">${searchField()}
      ${selectField('Person','person',indexOptions(people, 'people'),'All people')}
      ${selectField('Place','place',indexOptions(places, 'places'),'All places')}
      ${selectField('Work','work',indexOptions(works, 'works'),'All works')}
      ${selectField('Evidence','status',Object.entries(statusNames),'All evidence')}
      </div>`;
  } else if (active === 'compare') {
    filters.innerHTML = `<nav class="comparison-nav" aria-label="Comparison topics">${comparisons.map(({id,label}) =>
      `<a href="#compare/${id}" class="pill" ${id === selectedTopic.id ? 'aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav>`;
  } else if (active === 'gallery') {
    filters.innerHTML = `<div class="filter-grid compact">${searchField()}${selectField('Image type','kind',[
      ['People','People'],['Places','Places'],['Documents','Documents'],
    ],'All images')}</div>`;
  } else if (active === 'sources') {
    const types = [...new Set(sources.map(source => source.type))];
    filters.innerHTML = `<div class="method"><h3>How to read the evidence</h3>
      <p><span class="status">Documented</span> means the cited record supports the core claim.
      <span class="status status-qual">With caveat</span> points to limits such as a later recollection or an incomplete catalogue.
      <span class="status status-disc">Disputed detail</span> signals disagreement on a specific point, explained in the record.</p>
      <p>A court record establishes the proceedings and findings within its remit. A memoir gives the author’s account. The ABVP article, Lok Sabha tribute and Savarkar.org chronology help trace how Savarkar has been remembered. Where they differ from other records, their claims are attributed and compared.</p>
      <p>Poem meanings are short editorial readings. Object locations name the most specific verified collection or the source of a reported display. Image credits appear beside each reproduction.</p></div>
      <div class="source-controls" role="group" aria-label="Source type">${['',...types].map(type => `<button type="button" class="source-filter" data-type="${escape(type)}">${escape(type || 'All sources')}</button>`).join('')}</div>
      <div class="filter-grid compact" style="margin-top:.75rem">${searchField()}</div>`;
  } else {
    const records = sections[active][4];
    const labels = {people:'Connection',places:'Role',works:'Genre',ideas:'Theme',objects:'Object type'};
    filters.innerHTML = `<div class="filter-grid compact">${searchField()}${selectField(labels[active],'kind',facets(records),'All types')}</div>`;
  }
}

function syncControls() {
  filters.querySelectorAll('[data-filter]').forEach(node => {
    if (node.value !== (selection[node.dataset.filter] ?? '')) node.value = selection[node.dataset.filter] ?? '';
  });
  filters.querySelectorAll('[data-period], [data-type]').forEach(node => {
    const key = 'period' in node.dataset ? 'period' : 'type';
    node.setAttribute('aria-pressed', String(node.dataset[key] === (selection[key] ?? '')));
  });
}

function getFiltered() {
  const needles = searchText(selection.q ?? '').trim().split(/\s+/).filter(Boolean);
  return sections[active][4].filter(record => {
    if (active === 'chronology' && (
      (selection.period && record.period !== selection.period) ||
      (selection.person && !record.people?.includes(selection.person)) ||
      (selection.place && !record.places?.includes(selection.place)) ||
      (selection.work && !record.works?.includes(selection.work)) ||
      (selection.status && (record.status ?? 'documented') !== selection.status)
    )) return false;
    if (selection.kind && (record.category ?? record.kind) !== selection.kind) return false;
    if (selection.type && record.type !== selection.type) return false;
    const related = [...(record.people ?? []), ...(record.places ?? []), ...(record.works ?? [])]
      .map(id => [...people, ...places, ...works].find(item => item.id === id)?.title);
    const haystack = searchText([record.title,record.date,record.summary,record.detail,record.place,record.note,record.author,record.kind,record.category,record.credit,...(record.aliases ?? []),...related].join(' '));
    return needles.every(term => haystack.includes(term));
  });
}

function statusBadge(record) {
  const status = record.status ?? 'documented';
  return `<span class="status ${statusClass[status] ?? ''}">${statusNames[status]}</span>`;
}

function citationButtons(record) {
  return record.refs.map(id => {
    const source = references.get(id);
    return `<button type="button" class="citation" data-cite="${id}" title="${escape(source.title)}" aria-label="Source ${source.number}, ${escape(source.title)}">[${source.number}]</button>`;
  }).join('');
}

function recordCard(record) {
  const chronological = active === 'chronology';
  const image = record.image ? `<img loading="lazy" class="object-thumb ${record.kind === 'Book or document' ? 'book' : ''}" src="${record.image}" alt="${escape(record.imageAlt)}">` : '';
  const date = `<div class="record-date">${escape(record.date)}${record.place ? `<span class="record-place">${escape(record.place)}</span>` : ''}</div>`;
  const body = `<div class="record-head"><h3>${escape(record.title)}</h3>${chronological || record.status ? statusBadge(record) : ''}</div>
    <p>${escape(record.summary)}</p>`;
  const actions = active === 'works'
    ? `<button class="pill read-work" type="button" data-record="${record.id}" data-reading aria-label="Read work: ${escape(record.title)}">Read work</button>
       <button class="detail-button" type="button" data-record="${record.id}" aria-label="Summary: ${escape(record.title)}">Summary</button>`
    : `<button class="detail-button" type="button" data-record="${record.id}" aria-label="Read record for ${escape(record.title)}">Read record</button>`;
  const foot = `<div class="record-foot">${actions}${citationButtons(record)}</div>`;
  return `<article class="record" id="record-${record.id}">${image}${date}${chronological ? `<div>${body}${foot}</div>` : body + foot}</article>`;
}

function sourceItem(record) {
  const {number} = references.get(record.id);
  return `<li><div class="source-meta">[${number}] · ${escape(record.type)} · ${escape(record.date)}</div>
    <h3 class="source-title"><a href="${escape(record.url)}" target="_blank" rel="noopener noreferrer">${escape(record.title)}</a></h3>
    <div class="source-meta">${escape(record.author)}</div><p>${escape(record.note)}</p></li>`;
}

function comparisonPanel(record) {
  return `<article class="comparison" aria-labelledby="comparison-title">
    <div class="comparison-heading"><h3 id="comparison-title">${escape(record.title)}</h3><p>${escape(record.intro)}</p></div>
    <div class="comparison-sides">${record.sides.map(side => `<section class="comparison-side">
      <p class="eyebrow">${escape(side.tag)}</p><h4>${escape(side.title)}</h4><p>${escape(side.text)}</p>
      <div class="record-foot" aria-label="Citations">${citationButtons(side)}</div>
    </section>`).join('')}</div>
    <div class="comparison-reflection"><p class="eyebrow">A QUESTION TO CONSIDER</p><p class="reflect-question">${escape(record.question)}</p>
      <details><summary>Read an interpretation</summary><p>${escape(record.reading)}</p></details>
      <div class="related">${record.links.map(([section,id,label]) =>
        `<a class="related-button" href="#${section}/${id}">${escape(label)}</a>`).join('')}</div>
    </div></article>`;
}

function galleryCard(record) {
  return `<article class="gallery-card"><button type="button" data-gallery="${record.id}" aria-label="View ${escape(record.title)}">
    <span class="gallery-image ${record.category === 'Places' ? '' : 'gallery-document'}">
      <img src="${record.image}" alt="${escape(record.imageAlt)}" loading="lazy">
    </span><span class="gallery-copy"><span class="gallery-title">${escape(record.title)}</span><span class="gallery-credit">${escape(record.credit)}</span></span>
  </button></article>`;
}

function renderResults() {
  if (active === 'compare') {
    results.innerHTML = comparisonPanel(selectedTopic);
    return;
  }
  const filtered = getFiltered();
  const label = {chronology:'event',sources:'source',gallery:'image',works:'work'}[active] ?? 'record';
  const clear = fields.some(key => selection[key]);
  const heading = `<div class="results-bar"><span id="match-count" role="status" aria-live="polite" aria-atomic="true">${filtered.length} ${label}${filtered.length === 1 ? '' : 's'}</span><button type="button" class="reset" data-reset ${clear ? '' : 'hidden'}>Clear filters</button></div>`;
  let list;
  if (active === 'sources') list = `<ol class="source-list">${filtered.map(sourceItem).join('')}</ol>`;
  else if (active === 'gallery') list = `<div class="gallery-grid">${filtered.map(galleryCard).join('')}</div>`;
  else list = `<div class="${active === 'chronology' ? 'record-list timeline' : 'cards'}">${filtered.map(recordCard).join('')}</div>`;
  results.innerHTML = heading + (filtered.length ? list : '<p class="empty">No records match. Change a filter or clear them to see all records.</p>');
}

function sourceLink(id) {
  const source = references.get(id);
  return `<li><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">[${source.number}] ${escape(source.title)}</a>
    <small>${escape(source.author)} · ${escape(source.date)} · ${escape(source.type)}</small>
    <small>${escape(source.note)}</small></li>`;
}

function showDialog(markup, trigger) {
  if (!dialog.open) lastTrigger = trigger;
  dialogBody.innerHTML = markup;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('[data-close]').focus({preventScroll:true});
}

function closeButton() {
  return '<button type="button" aria-label="Close record" class="close" data-close>×</button>';
}

function openCitation(id, trigger) {
  const source = references.get(id);
  if (!source) return;
  galleryRecord = null;
  showDialog(`<div class="dialog-top"><p class="eyebrow">SOURCE ${source.number} · ${escape(source.type)}</p>${closeButton()}</div>
    <h2 id="detail-title">${escape(source.title)}</h2><p>${escape(source.author)} · ${escape(source.date)}</p>
    <p>${escape(source.note)}</p><h3><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">Open original source</a></h3>`, trigger);
}

function relatedItems(record, section) {
  const items = [];
  for (const key of ['people','places','works']) {
    const lookup = sections[key][4];
    for (const id of record[key] ?? []) {
      const target = lookup.find(item => item.id === id);
      if (target) items.push([key,target]);
    }
  }
  if (record.object) items.push(['objects', objects.find(item => item.id === record.object)]);
  if (['people','places','works'].includes(section)) {
    const related = chronology.filter(event => event[section]?.includes(record.id));
    for (const event of related) items.push(['chronology', event]);
  }
  return items;
}

function workReader(record, startReading) {
  const {summary, editions, marathiTitle, opening, stanzas} = readings[record.id];
  return `<h3>Summary</h3><p>${escape(summary)}</p><p class="works-subtitle">${escape(record.detail)}</p>
    <details class="reading-panel" ${startReading ? 'open' : ''}>
      <summary>Read the work</summary>
      ${opening ? `<blockquote class="poem-opening" lang="mr"><cite>${escape(marathiTitle)}</cite><p>${escape(opening)}</p></blockquote>` : ''}
      <ul class="reading-editions">${editions.map(edition => `<li>
        <a href="${escape(edition.url)}" target="_blank" rel="noopener noreferrer">${escape(edition.label)}</a>
        <small>${escape(edition.format)}</small>
      </li>`).join('')}</ul>
    </details>
    ${stanzas ? `<details class="reading-panel"><summary>Stanza-by-stanza meaning</summary>
      <ol class="poem-stanzas">${stanzas.map(([label, meaning]) => `<li><strong>${escape(label)}</strong><p>${escape(meaning)}</p></li>`).join('')}</ol>
    </details>` : ''}`;
}

function openRecord(record, section, trigger, imageSequence = [], startReading = false) {
  galleryRecord = section === 'gallery' ? record : null;
  if (galleryRecord) gallerySequence = imageSequence;
  const related = relatedItems(record,section).filter(([,item]) => item);
  const image = record.image ? `<figure><img src="${record.image}" alt="${escape(record.imageAlt)}"><figcaption class="dialog-caption">${escape(record.caption)} <a href="${escape(record.rights)}" target="_blank" rel="noopener noreferrer">Rights record</a></figcaption></figure>` : '';
  const links = related.length ? `<h3>Related records</h3><div class="related">${related.map(([key,item]) => `<a class="related-button" href="#${key}/${item.id}" data-related="${key}/${item.id}">${escape(item.title)}</a>`).join('')}</div>` : '';
  const filterKeys = {people:'person',places:'place',works:'work'};
  const filterLink = filterKeys[section] && chronology.some(item => item[section]?.includes(record.id))
    ? `<p><a href="#chronology?${filterKeys[section]}=${record.id}">Filter chronology by this record</a></p>` : '';
  showDialog(`<div class="dialog-top"><p class="eyebrow">${escape(record.date)}</p>${closeButton()}</div>
    <h2 id="detail-title">${escape(record.title)}</h2>
    ${image}${galleryRecord ? `<div class="gallery-pager" aria-label="Browse images">
      <button type="button" class="pill" data-gallery-step="-1" ${gallerySequence.length < 2 ? 'disabled' : ''}>Previous image</button>
      <span>${gallerySequence.indexOf(record) + 1} of ${gallerySequence.length}</span>
      <button type="button" class="pill" data-gallery-step="1" ${gallerySequence.length < 2 ? 'disabled' : ''}>Next image</button>
    </div>` : ''}${section === 'works' ? workReader(record, startReading) : `<p>${escape(record.summary)}</p><p>${escape(record.detail)}</p>`}
    ${record.status ? `<div class="note">${statusBadge(record)}</div>` : ''}
    <h3>Citations</h3><ol class="detail-sources">${record.refs.map(sourceLink).join('')}</ol>
    ${links}${filterLink}`, trigger);
}

function browseImage(step) {
  if (!galleryRecord || gallerySequence.length < 2) return;
  const index = (gallerySequence.indexOf(galleryRecord) + step + gallerySequence.length) % gallerySequence.length;
  openRecord(gallerySequence[index], 'gallery', undefined, gallerySequence);
  dialog.querySelector(`[data-gallery-step="${step}"]`).focus({preventScroll:true});
}

function showRoute(initial = false) {
  const route = readRoute();
  const switchingTopic = !initial && active === 'compare' && route.section === 'compare';
  active = route.section;
  selection = route.params;
  if (active === 'compare') selectedTopic = comparisons.find(item => item.id === route.detail) ?? comparisons[0];
  featured.hidden = !route.atHome;
  const [kicker, heading, description, aside, records] = sections[active];
  document.querySelector('#section-kicker').textContent = kicker;
  title.textContent = heading;
  document.querySelector('#section-description').textContent = description;
  document.querySelector('#section-aside').textContent = aside;
  for (const link of document.querySelectorAll('#nav a')) {
    if (!route.atHome && link.hash === '#' + active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  renderControls();
  syncControls();
  renderResults();
  if (switchingTopic) {
    filters.querySelector('[aria-current]').focus({preventScroll:true});
  } else if (!route.atHome) {
    archive.scrollIntoView({block:'start',behavior:'instant'});
    if (!initial && !route.detail) title.focus({preventScroll:true});
  }
  if (route.detail && active !== 'compare') {
    const record = records.find(item => item.id === route.detail);
    if (record && active === 'sources') openCitation(record.id);
    else if (record && active === 'gallery') openRecord(record,active,undefined,gallery);
    else if (record) openRecord(record,active);
    else if (dialog.open) dialog.close();
  } else if (dialog.open) {
    lastTrigger = null;
    dialog.close();
  }
}

function applyFilters() {
  syncControls();
  renderResults();
  updateAddress();
}

filters.addEventListener('input', event => {
  if (event.target.matches('input[data-filter]')) {
    selection[event.target.dataset.filter] = event.target.value;
    applyFilters();
  }
});

filters.addEventListener('change', event => {
  if (event.target.matches('select[data-filter]')) {
    selection[event.target.dataset.filter] = event.target.value;
    applyFilters();
  }
});

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-period],[data-type]');
  if (!button) return;
  const key = 'period' in button.dataset ? 'period' : 'type';
  selection[key] = button.dataset[key];
  applyFilters();
});

results.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if ('reset' in button.dataset) {
    selection = {};
    applyFilters();
    filters.querySelector('input')?.focus();
  }
  if (button.dataset.cite) openCitation(button.dataset.cite,button);
  if (button.dataset.gallery) {
    const filtered = getFiltered();
    const record = filtered.find(item => item.id === button.dataset.gallery);
    if (record) openRecord(record,'gallery',button,filtered);
  }
  if (button.dataset.record) {
    const record = sections[active][4].find(item => item.id === button.dataset.record);
    if (record) openRecord(record,active,button,undefined,'reading' in button.dataset);
  }
});

dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  const pager = event.target.closest('[data-gallery-step]');
  if (pager) browseImage(Number(pager.dataset.galleryStep));
  const link = event.target.closest('[data-related]');
  if (link && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) {
    event.preventDefault();
    const [section, id] = link.dataset.related.split('/');
    const record = sections[section][4].find(item => item.id === id);
    if (record) openRecord(record,section);
  }
});

dialog.addEventListener('keydown', event => {
  if (!galleryRecord || !['ArrowLeft','ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  browseImage(event.key === 'ArrowLeft' ? -1 : 1);
});

dialog.addEventListener('close', () => {
  if (readRoute().detail && active !== 'compare') updateAddress();
  galleryRecord = null;
  if (lastTrigger?.isConnected) lastTrigger.focus({preventScroll:true});
  else title.focus({preventScroll:true});
  lastTrigger = null;
});

window.addEventListener('hashchange', () => showRoute());
showRoute(true);
