(() => {
  'use strict';

  const copyBibtex = document.querySelector('#copy-bibtex');
  const bibtex = document.querySelector('#citation-bibtex');
  const citationStatus = document.querySelector('#citation-status');
  copyBibtex.hidden = false;
  copyBibtex.addEventListener('click', async () => {
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(bibtex.textContent);
        citationStatus.textContent = 'BibTeX copied.';
        return;
      } catch {
        // Select the entry when the browser blocks clipboard access.
      }
    }
    const range = document.createRange();
    range.selectNodeContents(bibtex);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    citationStatus.textContent = 'BibTeX selected. Press Ctrl+C or ⌘C to copy.';
  });

  const media = 'dist/media/';
  const robotMedia = 'media/final/';
  const robotMediaVersion = '?v=20261210-robot-full-frame';
  const robotPairMediaVersion = '?v=20261210-demo-tight';
  const overlay = document.querySelector('#overlay-video');
  const metric = document.querySelector('#metric-video');
  const videos = [overlay, metric];
  const viewButtons = [...document.querySelectorAll('[data-placement-view]')];
  const seek = document.querySelector('#pair-frame');
  const number = document.querySelector('#pair-frame-number');
  const play = document.querySelector('#pair-play');
  const status = document.querySelector('#pair-status');
  const fps = 30;
  const lastFrame = Number(seek.max);
  const sequenceButtons = [...document.querySelectorAll('[data-sequence]')];
  const savedFrames = new Map();
  let sequence = sequenceButtons[0].dataset.sequence;
  let playRequest = 0;

  function markSelected(buttons, selected) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
  }

  function replaceMedia(video, base, version = '') {
    video.pause();
    video.poster = `${base}.webp${version}`;
    video.src = `${base}.mp4${version}`;
  }

  function showFrame(input, output, frame) {
    input.value = frame;
    output.value = `${String(frame).padStart(3, '0')} / ${input.max}`;
  }

  function bindClipTimeline(video, prefix) {
    const play = document.querySelector(`#${prefix}-play`);
    const seek = document.querySelector(`#${prefix}-frame`);
    const number = document.querySelector(`#${prefix}-frame-number`);
    const status = document.querySelector(`#${prefix}-status`);
    video.loop = true;

    async function start() {
      if (!video.paused) return;
      status.textContent = '';
      try {
        await video.play();
      } catch (error) {
        if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') status.textContent = 'The comparison could not play. Try the other example.';
      }
    }
    const playback = watchPlayback(video, start, () => video.pause());

    play.addEventListener('click', () => {
      playback.cancel();
      if (!video.paused) {
        video.pause();
        return;
      }
      start();
    });
    video.addEventListener('play', () => { play.textContent = 'Pause'; });
    video.addEventListener('pause', () => { play.textContent = 'Play'; });
    video.addEventListener('timeupdate', () => {
      if (video.readyState < 2 || video.seeking) return;
      showFrame(seek, number, Math.min(Number(seek.max), Math.floor(video.currentTime * fps)));
    });
    seek.addEventListener('input', () => {
      playback.cancel();
      video.pause();
      video.removeAttribute('poster');
      const frame = Number(seek.value);
      video.currentTime = (frame + .2) / fps;
      showFrame(seek, number, frame);
    });

    return (lastFrame = seek.max) => {
      seek.max = lastFrame;
      play.textContent = 'Play';
      showFrame(seek, number, 0);
      status.textContent = '';
      playback.resume();
    };
  }

  function pausePair() {
    playRequest++;
    videos.forEach(video => video.pause());
    play.textContent = 'Play';
  }

  function seekPair(frame) {
    pausePair();
    const time = (frame + .2) / fps;
    videos.forEach(video => {
      video.removeAttribute('poster');
      video.currentTime = time;
    });
    showFrame(seek, number, frame);
  }

  viewButtons.forEach(button => button.addEventListener('click', () => {
    const showMetric = button.dataset.placementView === 'metric';
    metric.hidden = !showMetric;
    overlay.hidden = showMetric;
    markSelected(viewButtons, button);
  }));
  seek.addEventListener('input', () => {
    pairPlayback.cancel();
    seekPair(Number(seek.value));
  });
  sequenceButtons.forEach(button => button.addEventListener('click', () => {
    if (button.dataset.sequence === sequence) return;
    pausePair();
    savedFrames.set(sequence, Number(seek.value));
    sequence = button.dataset.sequence;
    markSelected(sequenceButtons, button);
    status.textContent = '';
    replaceMedia(overlay, `assets/clip-${sequence}-placement-overlay`);
    replaceMedia(metric, `assets/clip-${sequence}-placement-orbit`);
    const frame = savedFrames.get(sequence) ?? 0;
    if (frame > 0) seekPair(frame);
    else showFrame(seek, number, 0);
    pairPlayback.resume();
  }));

  async function startPair() {
    if (play.textContent === 'Pause') return;
    const request = ++playRequest;
    play.textContent = 'Pause';
    status.textContent = '';
    try {
      await Promise.all(videos.map(video => video.play()));
    } catch (error) {
      if (request !== playRequest) return;
      pausePair();
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') status.textContent = 'The comparison could not play. Try the other sequence.';
    }
  }

  play.addEventListener('click', () => {
    pairPlayback.cancel();
    if (play.textContent === 'Pause') {
      pausePair();
      return;
    }
    startPair();
  });

  overlay.addEventListener('timeupdate', () => {
    if (overlay.readyState < 2 || overlay.seeking) return;
    showFrame(seek, number, Math.min(lastFrame, Math.floor(overlay.currentTime * fps)));
    if (!overlay.paused && !metric.paused && !metric.seeking && Math.abs(overlay.currentTime - metric.currentTime) > 2 / fps) {
      metric.currentTime = overlay.currentTime;
    }
  });
  videos.forEach(video => { video.loop = true; });

  const trackingVideo = document.querySelector('#tracking-video');
  const robotPair = document.querySelector('#robot-pair-video');
  const robotMethods = document.querySelector('#robot-method-video');
  const pipelineVideo = document.querySelector('#pipeline-video');
  const wildVideo = document.querySelector('#wild-video');
  const film = document.querySelector('#film');
  const filmVideo = film.querySelector('video');
  const hero = document.querySelector('.hero-art');
  const heroCards = [...hero.querySelectorAll('.hero-card')];
  const heroTargets = [...hero.querySelectorAll('[data-hero-target]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let heroCard = heroCards[0];
  let heroVideo = heroCard.querySelector('video');
  const autoplayDelay = 500;
  const viewportPlayers = new Map();
  const playbackObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const player = viewportPlayers.get(entry.target);
      player.visible = entry.intersectionRatio >= .2;
      if (player.visible) player.resume();
      else player.pause();
    }
  }, { threshold: .2 });

  function watchPlayback(target, start, pause) {
    let timer;
    const inDialog = target === filmVideo;
    const canPlay = () => player.visible && !document.hidden && film.open === inDialog;
    const player = {
      visible: false,
      cancel() {
        clearTimeout(timer);
      },
      pause() {
        player.cancel();
        pause();
      },
      resume() {
        player.cancel();
        if (canPlay()) {
          timer = setTimeout(() => {
            if (canPlay()) start();
          }, autoplayDelay);
        }
      },
    };
    viewportPlayers.set(target, player);
    playbackObserver.observe(target);
    return player;
  }

  const pairPlayback = watchPlayback(metric.parentElement, startPair, pausePair);
  const heroPlayback = watchPlayback(hero, () => {
    // The poster remains visible if the browser blocks autoplay.
    heroVideo.play().catch(() => {});
  }, () => heroVideo.pause());

  function promoteHero(slot) {
    const next = heroCards.find(card => card.dataset.heroSlot === slot);
    const nextVideo = next.querySelector('video');
    if (!heroCard.classList.contains('hero-robot') && !next.classList.contains('hero-robot')) {
      nextVideo.currentTime = heroVideo.currentTime;
    }
    heroVideo.pause();
    hero.dataset.switched = '';
    const thumbnails = heroCards.filter(card => card !== next);
    heroTargets.forEach((target, index) => {
      const card = thumbnails[index];
      card.dataset.heroSlot = target.dataset.heroTarget;
      target.setAttribute('aria-label', `Show ${card.querySelector('span').textContent}`);
    });
    next.dataset.heroSlot = 'main';
    heroCard = next;
    heroVideo = nextVideo;
    heroPlayback.resume();
  }

  // Stationary hit areas keep the animation from triggering a second swap.
  heroTargets.forEach(target => {
    target.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') promoteHero(target.dataset.heroTarget);
    });
    target.addEventListener('click', event => {
      if (event.pointerType !== 'mouse' || event.detail === 0) promoteHero(target.dataset.heroTarget);
    });
  });

  document.addEventListener('visibilitychange', () => {
    for (const player of viewportPlayers.values()) {
      if (document.hidden) player.pause();
      else player.resume();
    }
  });

  const pipelineSummary = document.querySelector('#pipeline-summary');
  const pipelineStages = {
    association: {
      title: 'Wearer-hand association',
      summary: pipelineSummary.textContent,
      compactHeight: 970,
    },
    stereo: {
      title: 'Stereo-anchored metric reconstruction',
      summary: 'STIER triangulates joints, estimates hand scale, and places the wrist.',
      compactHeight: 1198,
    },
    refinement: {
      title: 'Motion refinement',
      summary: 'An RTS backward pass smooths the UKF wrist estimates. Short gaps are filled in world space.',
      compactHeight: 428,
    },
  };
  const pipelineFigure = document.querySelector('.pipeline-figure');
  const pipelineGroup = pipelineFigure.querySelector('.pipeline-stages');
  const pipelineButtons = [...pipelineGroup.querySelectorAll('button')];
  const pipelineDetail = document.querySelector('#pipeline-detail');
  const pipelineTitle = document.querySelector('#pipeline-title');
  const pipelineStatus = document.querySelector('#pipeline-status');
  const compactPipeline = window.matchMedia('(max-width: 660px)');
  let pipelineHover;
  let hoveredPipelineButton;

  function loadPipelineMedia(stage) {
    const compact = compactPipeline.matches;
    pipelineVideo.width = compact ? 640 : 1440;
    pipelineVideo.height = compact ? pipelineStages[stage].compactHeight : 286;
    replaceMedia(pipelineVideo, `assets/framework-${stage}${compact ? '-compact' : ''}`);
    pipelineStatus.textContent = '';
  }

  const pipelinePlayback = watchPlayback(pipelineVideo, () => {
    if (!pipelineVideo.paused) return;
    const rate = pipelineFigure.dataset.activeStage === 'refinement' ? 1 : 1.5;
    pipelineVideo.defaultPlaybackRate = rate;
    pipelineVideo.playbackRate = rate;
    pipelineVideo.play().catch(error => {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') {
        pipelineStatus.textContent = 'The animation could not play. Try another stage.';
      }
    });
  }, () => pipelineVideo.pause());

  function selectPipelineStage(button) {
    if (button.getAttribute('aria-pressed') !== 'true') {
      const stage = button.dataset.pipeline;
      const { title, summary } = pipelineStages[stage];
      loadPipelineMedia(stage);
      pipelineTitle.textContent = title;
      pipelineSummary.textContent = summary;
      markSelected(pipelineButtons, button);
      pipelineFigure.dataset.activeStage = stage;
      if (!reducedMotion.matches) {
        pipelineVideo.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      }
    }
    pipelinePlayback.resume();
  }

  pipelineButtons.forEach(button => {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      hoveredPipelineButton = button;
      pipelineHover = setTimeout(() => selectPipelineStage(button), 160);
    });
    button.addEventListener('pointerleave', () => {
      if (hoveredPipelineButton !== button) return;
      hoveredPipelineButton = undefined;
      clearTimeout(pipelineHover);
    });
    button.addEventListener('click', () => {
      clearTimeout(pipelineHover);
      selectPipelineStage(button);
    });
  });
  pipelineVideo.addEventListener('ended', () => {
    if (!pipelineVideo.ended) return;
    const currentIndex = pipelineButtons.findIndex(button => button.dataset.pipeline === pipelineFigure.dataset.activeStage);
    selectPipelineStage(hoveredPipelineButton ?? pipelineButtons[(currentIndex + 1) % pipelineButtons.length]);
  });
  if (compactPipeline.matches) loadPipelineMedia(pipelineButtons[0].dataset.pipeline);
  compactPipeline.addEventListener('change', () => {
    const current = pipelineButtons.find(button => button.getAttribute('aria-pressed') === 'true');
    const time = pipelineVideo.currentTime;
    loadPipelineMedia(current.dataset.pipeline);
    if (time > 0) {
      pipelineVideo.removeAttribute('poster');
      pipelineVideo.currentTime = time;
    }
    pipelinePlayback.resume();
  });
  pipelineGroup.hidden = false;
  pipelineDetail.hidden = false;

  const tracking = [
    ['tracking-overlap-wilor-excerpt', 'WiLoR detector', 'Overlapping hands', 127],
    ['tracking-gap-sam-text', 'SAM text', 'Detection gap', 149],
  ];
  const resetTrackingTimeline = bindClipTimeline(trackingVideo, 'tracking');
  const trackingButtons = [...document.querySelectorAll('[data-tracking]')];
  trackingButtons.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const [file, baseline, title, lastFrame] = tracking[Number(button.dataset.tracking)];
    replaceMedia(trackingVideo, `${media}${file}`);
    trackingVideo.setAttribute('aria-label', `${title}, reference, ${baseline}, and STIER frontend`);
    document.querySelector('#tracking-baseline').textContent = baseline;
    markSelected(trackingButtons, button);
    resetTrackingTimeline(lastFrame);
  }));

  const tasks = {
    pick: { title: 'Pick & Place', demonstrationLastFrame: 223, comparisonLastFrame: 253 },
    stack: { title: 'Stack', demonstrationLastFrame: 328, comparisonLastFrame: 262, mediaVersion: '?v=20261210-stack-tabletop' },
    wipe: { title: 'Wipe', demonstrationLastFrame: 168, comparisonLastFrame: 177 },
  };
  const resetRobotPairTimeline = bindClipTimeline(robotPair, 'robot-pair');
  const resetRobotMethodsTimeline = bindClipTimeline(robotMethods, 'robot-method');
  const taskButtons = [...document.querySelectorAll('[data-task]')];
  let task = taskButtons[0].dataset.task;
  taskButtons.forEach(button => button.addEventListener('click', () => {
    if (task === button.dataset.task) return;
    task = button.dataset.task;
    markSelected(taskButtons, button);
    const { title, demonstrationLastFrame, comparisonLastFrame, mediaVersion } = tasks[task];
    replaceMedia(robotPair, `${robotMedia}${task}-human-and-robot`, mediaVersion ?? robotPairMediaVersion);
    replaceMedia(robotMethods, `${robotMedia}${task}-policy-comparison`, mediaVersion ?? robotMediaVersion);
    robotPair.setAttribute('aria-label', `${title} human demonstration and robot execution`);
    robotMethods.setAttribute('aria-label', `${title} rollouts from WiLoR, MINT and STIER`);
    resetRobotPairTimeline(demonstrationLastFrame);
    resetRobotMethodsTimeline(comparisonLastFrame);
  }));

  const resetWildTimeline = bindClipTimeline(wildVideo, 'wild');
  const wildButtons = [...document.querySelectorAll('[data-wild]')];
  wildButtons.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    replaceMedia(wildVideo, `assets/show3d-${button.dataset.wild}-comparison`);
    wildVideo.setAttribute('aria-label', `${button.textContent}, same-frame 3D overlay comparison`);
    markSelected(wildButtons, button);
    resetWildTimeline();
  }));

  filmVideo.loop = true;
  const filmPlayback = watchPlayback(filmVideo, () => {
    if (filmVideo.paused) filmVideo.play().catch(() => {});
  }, () => filmVideo.pause());
  filmVideo.addEventListener('play', () => filmPlayback.cancel());
  document.querySelectorAll('[data-open="film"]').forEach(button => {
    button.addEventListener('click', () => {
      for (const player of viewportPlayers.values()) player.pause();
      film.showModal();
    });
  });
  film.addEventListener('close', () => {
    filmPlayback.pause();
    for (const player of viewportPlayers.values()) player.resume();
  });

  const masthead = document.querySelector('.masthead');
  const desktopNavigation = matchMedia('(min-width: 921px)');
  const citationLink = masthead.querySelector('.nav-citation');
  const citationSection = document.querySelector(citationLink.hash);
  const navigationSections = [...masthead.querySelectorAll('.nav-links a')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  let currentLink;
  let navigationFrame = 0;

  function updateNavigation() {
    navigationFrame = 0;
    if (!desktopNavigation.matches) {
      currentLink?.removeAttribute('aria-current');
      currentLink = undefined;
      return;
    }

    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    const readingLine = Math.max(masthead.offsetHeight + 32, window.innerHeight * .24);
    const atBottom = scrollable > 0 && scrollable - window.scrollY <= 1;
    const currentSection = atBottom
      ? navigationSections.at(-1)
      : navigationSections.findLast(({ section }) => section.getBoundingClientRect().top <= readingLine);
    const atCitation = window.location.hash === citationLink.hash
      && (atBottom || citationSection.getBoundingClientRect().top <= readingLine);
    const nextLink = atCitation ? citationLink : currentSection?.link;
    masthead.style.setProperty('--reading-progress', progress);

    if (currentLink === nextLink) return;
    currentLink?.removeAttribute('aria-current');
    nextLink?.setAttribute('aria-current', 'location');
    currentLink = nextLink;
  }

  function scheduleNavigationUpdate() {
    if (!navigationFrame) navigationFrame = requestAnimationFrame(updateNavigation);
  }

  window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
  window.addEventListener('resize', scheduleNavigationUpdate);
  window.addEventListener('hashchange', scheduleNavigationUpdate);
  window.addEventListener('popstate', () => {
    const target = document.querySelector(':target');
    const heading = target?.matches('.conclusion, .citation') && target.querySelector('h2');
    if (!heading) return;

    requestAnimationFrame(() => {
      const { top, bottom } = heading.getBoundingClientRect();
      const headerBottom = desktopNavigation.matches ? masthead.getBoundingClientRect().bottom : 0;
      if (top < headerBottom || bottom > window.innerHeight) {
        target.scrollIntoView({ behavior: 'instant' });
      }
      target.focus({ preventScroll: true });
      scheduleNavigationUpdate();
    });
  });
  new ResizeObserver(scheduleNavigationUpdate).observe(document.body);
  scheduleNavigationUpdate();

  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('awaiting-reveal');
      reveal.unobserve(target);
    }
  }, { rootMargin: '0px 0px -16px 0px' });
  for (const element of document.querySelectorAll('[data-reveal]')) {
    if (element.getBoundingClientRect().top < window.innerHeight - 16) continue;
    element.classList.add('awaiting-reveal');
    reveal.observe(element);
  }
})();
