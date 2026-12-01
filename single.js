(() => {
  const viewer = document.querySelector("#comparisons .viewer:not(.placement-demo)");
  const baseline = viewer.querySelector("#baseline");
  const baselineImage = viewer.querySelector("#baseline-image");
  const stierImage = viewer.querySelector("#stier-image");
  const baselineName = viewer.querySelector("#baseline-name");
  const reference = viewer.querySelector("#keyframe-reference");
  const selected = { dataset: "hot3d", view: "metric" };

  function showComparison() {
    const method = baseline.selectedOptions[0].textContent;
    const dataset = selected.dataset === "hot3d" ? "HOT3D-Quest" : "UmeTrack";
    const view = selected.view === "metric" ? "shared metric view" : "image overlay";
    baselineImage.src = `dist/assets/${selected.dataset}-${baseline.value}-${selected.view}.webp`;
    stierImage.src = `dist/assets/${selected.dataset}-stier-${selected.view}.webp`;
    baselineImage.alt = `${method}, ${dataset} ${view}`;
    stierImage.alt = `STIER, ${dataset} ${view}`;
    baselineName.textContent = method;
    reference.hidden = selected.view !== "metric";
  }

  viewer.querySelectorAll(".segments").forEach(group => {
    group.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      Object.assign(selected, button.dataset);
      group.querySelectorAll("button").forEach(option => {
        option.setAttribute("aria-pressed", option === button);
      });
      showComparison();
    });
  });
  baseline.addEventListener("change", showComparison);

  document.querySelectorAll("[data-panels]").forEach(group => {
    const buttons = [...group.querySelectorAll("button")];
    group.addEventListener("click", event => {
      const active = event.target.closest("button");
      if (!active) return;
      buttons.forEach(button => {
        const panel = document.getElementById(button.getAttribute("aria-controls"));
        panel.hidden = button !== active;
        button.setAttribute("aria-pressed", button === active);
        if (panel.hidden) panel.querySelectorAll("video").forEach(video => video.pause());
      });
    });
  });

  const videos = [...document.querySelectorAll("main video")];
  videos.forEach(video => {
    const frame = document.createElement("div");
    frame.className = "media-frame";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "poster-play";
    const title = video.getAttribute("aria-label");
    play.setAttribute("aria-label", `Play ${title}`);
    video.before(frame);
    frame.append(video, play);
    frame.hidden = video.hidden;
    video.hidden = false;
    video.controls = false;
    play.addEventListener("click", () => {
      video.controls = true;
      video.focus({ preventScroll: true });
      play.hidden = true;
      video.play().catch(() => {});
    });
    video.addEventListener("play", () => {
      if (!video.paused) videos.filter(other => other !== video).forEach(other => other.pause());
    });
  });

  const supplement = document.getElementById("video");
  supplement.addEventListener("toggle", () => {
    if (!supplement.open) supplement.querySelector("video").pause();
  });

  const stage = document.querySelector("#placement-stage");
  const placementVideos = [...stage.querySelectorAll("video")];
  const frameRange = document.querySelector("#placement-frame");
  const frameLabel = document.querySelector(".placement-timeline output");
  const lastFrame = Number(frameRange.max);
  const savedFrames = new Map();
  let activeVideo = placementVideos[0];
  const placementSelection = { ...activeVideo.dataset };

  function currentFrame() {
    return Math.min(lastFrame, Math.floor(activeVideo.currentTime * 30));
  }

  function showFrameNumber(frame) {
    frameRange.value = frame;
    frameLabel.value = `${frame} / ${lastFrame}`;
  }

  function seekFrame(frame) {
    if (activeVideo.hasAttribute("poster")) {
      activeVideo.removeAttribute("poster");
      // Leave the initial poster state before seeking to a paused frame.
      activeVideo.play().catch(() => {});
    }
    activeVideo.pause();
    activeVideo.currentTime = (frame + 0.25) / 30;
    showFrameNumber(frame);
  }

  frameRange.addEventListener("input", () => seekFrame(Number(frameRange.value)));
  placementVideos.forEach(video => {
    video.addEventListener("timeupdate", () => {
      if (video === activeVideo) showFrameNumber(currentFrame());
    });
  });
  document.querySelectorAll(".placement-controls .segments").forEach(group => {
    const buttons = [...group.querySelectorAll("button")];
    group.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || button.getAttribute("aria-pressed") === "true") return;
      activeVideo.pause();
      savedFrames.set(placementSelection.clip, currentFrame());
      activeVideo.parentElement.hidden = true;
      Object.assign(placementSelection, button.dataset);
      activeVideo = placementVideos.find(video =>
        video.dataset.clip === placementSelection.clip && video.dataset.view === placementSelection.view
      );
      activeVideo.parentElement.hidden = false;
      buttons.forEach(option => option.setAttribute("aria-pressed", option === button));
      const target = savedFrames.get(placementSelection.clip) ?? 0;
      if (target !== currentFrame()) seekFrame(target);
      else showFrameNumber(target);
    });
  });
})();
