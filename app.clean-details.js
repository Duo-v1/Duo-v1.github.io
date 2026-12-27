(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const data = window.DUO;
  const lang = 'en';
  let mediaObserver = null;
  const heroMobile = window.matchMedia('(max-width: 600px)');
  const saveData = navigator.connection?.saveData;
  const heroVideo = $('#hero-video');
  const t = (key) => data.translations[lang][key];
  const time = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`;
  const header = $('.site-header');
  const navigation = $('#primary-navigation');
  const navToggle = $('.nav-toggle');
  const researchVersions = $('#research-versions');
  const researchToggle = researchVersions.querySelector('summary');
  const compactNavigation = window.matchMedia('(max-width: 1000px)');
  function setMenuOpen(open, returnFocus = false) {
    if (!open) researchVersions.open = false;
    navigation.classList.toggle('is-open',open);
    navToggle.setAttribute('aria-expanded',String(open));
    navToggle.querySelector('span').textContent = t(open ? 'closeMenu' : 'menu');
    if (returnFocus) navToggle.focus();
  }
  header.classList.add('nav-ready');
  navToggle.addEventListener('click',() => setMenuOpen(navToggle.getAttribute('aria-expanded') !== 'true'));
  navigation.addEventListener('click',event => {if (event.target.closest('a')) setMenuOpen(false);});
  document.addEventListener('keydown',event => {
    if (event.key !== 'Escape') return;
    if (researchVersions.open) {
      event.preventDefault();
      researchVersions.open = false;
      researchToggle.focus();
    } else if (navToggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();setMenuOpen(false,true);
    }
  });
  document.addEventListener('pointerdown',event => {
    if (!header.contains(event.target)) setMenuOpen(false);
    else if (!researchVersions.contains(event.target)) researchVersions.open = false;
  });
  researchVersions.addEventListener('focusout',event => {
    if (!researchVersions.contains(event.relatedTarget)) researchVersions.open = false;
  });
  header.addEventListener('focusout',event => {if (!header.contains(event.relatedTarget)) setMenuOpen(false);});
  compactNavigation.addEventListener('change',() => {
    const focused = document.activeElement;
    const focusMoves = compactNavigation.matches ? navigation.contains(focused) : focused === navToggle;
    const versionFocusMoves = !compactNavigation.matches && researchVersions.open && researchVersions.contains(focused);
    setMenuOpen(false);
    if (focusMoves) (compactNavigation.matches ? navToggle : navigation.querySelector('a')).focus();
    else if (versionFocusMoves) researchToggle.focus();
  });
  function updateTheme() {
    document.documentElement.dataset.theme = 'dark';
    $('meta[name="theme-color"]').content = '#080b0f';
  }

  function handleTabKeys(event,index,length,select) {
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + length) % length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = length - 1;
    else return;
    event.preventDefault();select(next,true);
  }

  const momentDialog = $('#moment-dialog');
  const momentWatermark = momentDialog.querySelector('.moment-watermark');
  const momentPlayer = $('#moment-player');
  const momentPrev = $('#moment-prev');
  const momentNext = $('#moment-next');
  const momentToggle = $('#moment-toggle');
  const momentPlayerError = $('#moment-player-error');
  const momentPoster = item => `assets/conversation-${item.id}.jpg`;
  const momentSource = item => `media/conversation-${item.id}.mp4`;
  let momentItems = [];
  let momentIndex = 0;

  function setLanguageMark(mark, {language, languageLabel}) {
    mark.lang = language;
    mark.textContent = languageLabel || (language === 'mul' ? '中文 / EN' : language === 'zh' ? '中文' : 'EN');
  }

  function neighborIndex(direction) {
    return (momentIndex + direction + momentItems.length) % momentItems.length;
  }

  function playMoment(index) {
    momentIndex = index;
    const item = momentItems[index];
    setLanguageMark(momentWatermark, item);
    $('#moment-dialog-title').textContent = item[lang].title;
    $('#moment-dialog-description').textContent = item[lang].description;
    $('#moment-dialog-position').textContent = `${index + 1} / ${momentItems.length}`;
    momentDialog.style.setProperty('--moment-ratio', item.width / item.height);
    [[momentPrev, -1, 'prevMoment'], [momentNext, 1, 'nextMoment']].forEach(([button, direction, label]) => {
      button.hidden = momentItems.length < 2;
      if (button.hidden) return;
      const neighbor = momentItems[neighborIndex(direction)];
      button.style.aspectRatio = `${neighbor.width} / ${neighbor.height}`;
      button.querySelector('img').src = momentPoster(neighbor);
      button.setAttribute('aria-label', `${t(label)}: ${neighbor[lang].title}`);
    });
    momentPlayerError.hidden = true;
    $('#moment-player-link').href = momentSource(item);
    momentPlayer.poster = momentPoster(item);
    momentPlayer.src = momentSource(item);
    momentPlayer.play().catch(() => {});
  }

  momentPrev.addEventListener('click', () => playMoment(neighborIndex(-1)));
  momentNext.addEventListener('click', () => playMoment(neighborIndex(1)));
  momentToggle.addEventListener('click', () => {
    if (momentPlayer.paused) momentPlayer.play().catch(() => {});
    else momentPlayer.pause();
  });
  for (const event of ['play', 'pause', 'ended']) {
    momentPlayer.addEventListener(event, () => updatePlayLabel(momentPlayer, momentToggle));
  }
  $('#moment-close').addEventListener('click', () => momentDialog.close());
  momentDialog.addEventListener('keydown', event => {
    if (momentItems.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    playMoment(neighborIndex(event.key === 'ArrowLeft' ? -1 : 1));
  });
  momentDialog.addEventListener('click', event => {
    if (event.target === momentDialog) momentDialog.close();
  });
  momentDialog.addEventListener('close', () => {
    if (momentDialog.open) return;
    momentPlayer.pause();
    momentPlayer.removeAttribute('src');
    momentPlayer.load();
  });
  momentPlayer.addEventListener('error', () => {momentPlayerError.hidden = false;});

  function stopMomentPreview(video) {
    if (!video.hasAttribute('src')) return;
    // Release the download so paused previews don't block the next video.
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.parentElement.classList.remove('is-previewing');
  }

  function createMomentCard(item) {
    const card = document.createElement('article');
    card.className = 'conversation-card';
    card.style.setProperty('--ratio', item.width / item.height);
    const titleId = `conversation-title-${item.id}`;
    card.setAttribute('aria-labelledby',titleId);
    const imageWrap = document.createElement('button');
    imageWrap.className = 'conversation-image';
    imageWrap.type = 'button';
    imageWrap.setAttribute('aria-label',t('playMoment').replace('{title}', item[lang].title));
    imageWrap.setAttribute('aria-haspopup','dialog');
    const poster = document.createElement('img');
    poster.src = momentPoster(item);
    poster.alt = '';
    poster.width = item.width;
    poster.height = item.height;
    poster.loading = 'lazy';
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'none';
    video.setAttribute('aria-hidden','true');
    video.addEventListener('playing', () => imageWrap.classList.toggle('is-previewing', !video.paused));
    video.addEventListener('pause', () => imageWrap.classList.remove('is-previewing'));
    imageWrap.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || momentDialog.open || saveData) return;
      video.src = momentSource(item);
      video.play().catch(() => {});
    });
    imageWrap.addEventListener('pointerleave', () => stopMomentPreview(video));
    imageWrap.addEventListener('click', () => {
      stopMomentPreview(video);
      imageWrap.focus({preventScroll:true});
      momentDialog.showModal();
      playMoment(momentItems.indexOf(item));
    });
    const languageMark = momentWatermark.cloneNode(false);
    setLanguageMark(languageMark, item);
    imageWrap.append(poster,video,languageMark);
    const caption = document.createElement('div');
    caption.className = 'conversation-caption';
    const title = document.createElement('h3');
    title.id = titleId;
    title.textContent = item[lang].title;
    caption.append(title);
    if (item.duration) {
      const duration = document.createElement('time');
      duration.dateTime = `PT${item.duration}S`;
      duration.textContent = time(item.duration);
      caption.append(duration);
    }
    card.append(imageWrap, caption);
    mediaObserver?.observe(video);
    return card;
  }

  function createMomentRows(items) {
    const rows = [];
    // Fit five on one row and split six evenly to avoid a sparse last row.
    for (let start = 0; start < items.length;) {
      const remaining = items.length - start;
      const columns = remaining === 6 ? 3 : remaining <= 5 ? remaining : 4;
      const row = document.createElement('div');
      row.className = 'conversation-row';
      row.append(...items.slice(start, start + columns).map(createMomentCard));
      rows.push(row);
      start += columns;
    }
    return rows;
  }

  function renderConversations() {
    const tabs = $('#conversation-tabs');
    const grid = $('#conversation-grid');
    const groups = data.conversationCategories.map(category => {
      const items = data.conversations.filter(item => item.category === category.id);
      const label = lang === 'zh' ? category.labelZh : category.label;
      return {id: category.id, label, items, rows: createMomentRows(items)};
    }).filter(group => group.items.length);
    // Reuse the same rows for All and each category, including loaded posters.
    groups.unshift({
      id: 'all', label: t('allMoments'),
      items: groups.flatMap(group => group.items),
      rows: groups.flatMap(group => group.rows)
    });

    // Keep the active filter visible on narrow screens without moving the page vertically.
    function revealTab(selected) {
      if (tabs.scrollWidth <= tabs.clientWidth) return;
      const gutter = parseFloat(getComputedStyle(tabs).paddingLeft);
      const strip = tabs.getBoundingClientRect();
      const tab = selected.getBoundingClientRect();
      if (tab.left < strip.left + gutter) tabs.scrollLeft += tab.left - strip.left - gutter;
      if (tab.right > strip.right - gutter) tabs.scrollLeft += tab.right - strip.right + gutter;
    }

    function selectGroup(index, focus = false) {
      const selected = tabs.children[index];
      if (focus) selected.focus({preventScroll: true});
      revealTab(selected);
      const group = groups[index];
      if (momentItems === group.items) return;
      for (const tab of tabs.children) {
        tab.setAttribute('aria-selected', String(tab === selected));
        tab.tabIndex = tab === selected ? 0 : -1;
      }
      grid.querySelectorAll('video[src]').forEach(stopMomentPreview);
      momentItems = group.items;
      grid.setAttribute('aria-labelledby', selected.id);
      grid.replaceChildren(...group.rows);
    }

    tabs.replaceChildren(...groups.map((group, index) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.id = `moments-${group.id}`;
      tab.textContent = group.label;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', grid.id);
      tab.addEventListener('click', () => selectGroup(index));
      tab.addEventListener('keydown', event => handleTabKeys(event, index, groups.length, selectGroup));
      return tab;
    }));

    // Keep links to the former category headings working.
    const linkedGroup = () => groups.findIndex(group => location.hash === `#moments-${group.id}`);
    selectGroup(Math.max(0, linkedGroup()));
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => revealTab(tabs.querySelector('[aria-selected=true]'))).observe(tabs);
    }
    window.addEventListener('hashchange', () => {
      const index = linkedGroup();
      if (index >= 0) selectGroup(index);
    });
  }

  function applyContent() {
    $('meta[name="description"]').content = $('meta[property="og:description"]').content = t('pageDescription');
    $$('[data-i18n]').forEach(el => {el.textContent = t(el.dataset.i18n);});
    $$('[data-i18n-html]').forEach(el => {el.innerHTML = t(el.dataset.i18nHtml);});
    for (const attribute of ['aria-label', 'alt', 'title']) {
      const key = `data-i18n-${attribute}`;
      $$(`[${key}]`).forEach(el => el.setAttribute(attribute, t(el.getAttribute(key))));
    }
    $$('[data-resource]').forEach(link => {link.href = data.resources[link.dataset.resource];});
    navToggle.querySelector('span').textContent = t(navigation.classList.contains('is-open') ? 'closeMenu' : 'menu');
    updatePlayLabel(momentPlayer, momentToggle);
    updateTheme();
    renderConversations();
  }
  const citationDetails = $('#citation-details');
  const citationScroll = citationDetails.querySelector('pre');
  const copyCitation = $('#copy-citation');
  const citationStatus = $('#citation-status');
  let citationScrollTimer;
  function hideCitationScrollbar() {
    clearTimeout(citationScrollTimer);
    citationScroll.classList.remove('is-scrolling');
  }
  citationScroll.addEventListener('scroll', () => {
    if (!citationDetails.open) return;
    clearTimeout(citationScrollTimer);
    citationScroll.classList.add('is-scrolling');
    citationScrollTimer = setTimeout(hideCitationScrollbar, 800);
  }, {passive: true});

  let copyTimer;
  function resetCopyFeedback() {
    clearTimeout(copyTimer);
    copyCitation.classList.remove('is-copied');
    citationStatus.classList.add('sr-only');
    citationStatus.textContent = '';
  }
  copyCitation.addEventListener('click', async () => {
    const code = $('#citation-code');
    resetCopyFeedback();
    try {
      await navigator.clipboard.writeText(code.textContent.trim());
      if (!citationDetails.open) return;
      copyCitation.classList.add('is-copied');
      citationStatus.textContent = t('citationCopied');
      copyTimer = setTimeout(resetCopyFeedback, 1800);
    } catch {
      if (!citationDetails.open) return;
      const range = document.createRange();range.selectNodeContents(code);
      const selection = window.getSelection();selection.removeAllRanges();selection.addRange(range);
      citationStatus.classList.remove('sr-only');
      citationStatus.textContent = t('citationSelected');
    }
  });
  citationDetails.addEventListener('toggle', () => {
    if (!citationDetails.open) {
      hideCitationScrollbar();
      resetCopyFeedback();
    }
  });
  function pauseOtherVideos(except) {$$('video').forEach(v => {if (v !== except) v.pause();});}
  function updatePlayLabel(video, toggle) {
    toggle.setAttribute('aria-label', t(video.paused || video.ended ? 'playVideo' : 'pauseVideo'));
  }
  function syncHeroSource(load = false) {
    const source = heroVideo.querySelector('source');
    const small = heroMobile.matches;
    heroVideo.poster = small ? heroVideo.dataset.posterMobile : heroVideo.dataset.posterDesktop;
    const src = small ? source.dataset.srcMobile : source.dataset.src;
    if (load && source.getAttribute('src') !== src) {source.src = src;heroVideo.load();}
  }
  function loadHero() {syncHeroSource(true);}
  let heroInView = !('IntersectionObserver' in window);
  function playHero() {
    if (!heroInView || document.hidden || momentDialog.open) return;
    if ($$('video').some(video => video !== heroVideo && !video.closest('.conversation-image') && !video.paused && !video.ended)) return;
    heroVideo.muted = true;
    heroVideo.defaultMuted = true;
    loadHero();
    heroVideo.play().catch(() => {});
  }
  syncHeroSource();
  heroMobile.addEventListener('change',() => {
    syncHeroSource(heroVideo.querySelector('source').hasAttribute('src'));
    playHero();
  });
  heroVideo.addEventListener('canplay', playHero);
  window.addEventListener('pageshow', playHero);
  window.addEventListener('focus', playHero);
  document.addEventListener('pointerdown', playHero, {passive:true});
  document.addEventListener('keydown', playHero);
  document.addEventListener('play',event => {
    if (event.target instanceof HTMLVideoElement && !event.target.closest('.conversation-image')) pauseOtherVideos(event.target);
  },true);

  if ('IntersectionObserver' in window) {
    mediaObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.target === heroVideo) heroInView = entry.isIntersecting;
      if (!entry.isIntersecting) entry.target.pause();
      else if (entry.target === heroVideo) playHero();
    }),{threshold:.25});
    $$('video:not(#moment-player)').forEach(video => mediaObserver.observe(video));
  }
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) $$('video').forEach(video => video.pause());
    else playHero();
  });
  if (!('IntersectionObserver' in window)) playHero();
  applyContent();
})();
