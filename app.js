const stage = document.querySelector("#camera-stage");
const video = document.querySelector("#camera-video");
const photo = document.querySelector("#photo-preview");
const photoInput = document.querySelector("#photo-input");
const tattooMark = document.querySelector("#tattoo-mark");
const tattooSvg = document.querySelector("#tattoo-svg");
const cameraError = document.querySelector("#camera-error");
const trackingStatus = document.querySelector("#tracking-status");
const liveIndicator = document.querySelector("#live-indicator");
const liveLabel = document.querySelector("#live-label");
const startCameraButton = document.querySelector("#start-camera");
const captureButton = document.querySelector("#capture-button");
const flipButton = document.querySelector("#flip-camera");
const placementButtons = [...document.querySelectorAll(".placement-option")];
const designButtons = [...document.querySelectorAll(".design-option")];
const colorButtons = [...document.querySelectorAll(".color-swatch[data-color]")];
const customColorInput = document.querySelector("#custom-color");
const colorHint = document.querySelector("#color-hint");
const blendSelection = document.querySelector("#blend-selection");
const sizeSlider = document.querySelector("#size-slider");
const opacitySlider = document.querySelector("#opacity-slider");

const placements = {
  forehead: [50, 33],
  "left-cheek": [39, 59],
  "right-cheek": [61, 59],
  "under-eye": [39, 49],
  jawline: [57, 76],
};

const designs = {
  flower: `<path d="M59 67C57 81 62 93 57 111" fill="none"/><path d="M57 93C46 78 34 81 30 84c6 12 14 17 27 14m1-16c10-14 22-13 28-10-5 12-14 17-28 14m0 20c-7-10-17-10-23-7 4 10 12 13 23 11"/><g transform="translate(61 47)"><ellipse cy="-14" rx="7.5" ry="15"/><ellipse cy="-14" rx="7.5" ry="15" transform="rotate(45)"/><ellipse cy="-14" rx="7.5" ry="15" transform="rotate(90)"/><ellipse cy="-14" rx="7.5" ry="15" transform="rotate(135)"/><ellipse cy="-14" rx="7.5" ry="15" transform="rotate(180)"/><ellipse cy="-14" rx="7.5" ry="15" transform="rotate(225)"/><ellipse cy="-14" rx="7.5" ry="15" transform="rotate(270)"/><ellipse cy="-14" rx="7.5" ry="15" transform="rotate(315)"/><circle r="9"/><circle r="4" fill="none" stroke-width="1.5"/></g><path d="M31 28c5-6 9-8 15-8m39 8c5-6 9-8 15-8" fill="none"/><circle cx="27" cy="33" r="2"/><circle cx="103" cy="33" r="2"/>`,
  moon: `<path d="M77 13C48 14 28 38 32 65c4 27 30 43 55 32-27-1-45-22-42-47 2-17 15-32 32-37Z"/><path d="m88 34 4 9 10 2-8 7 2 10-8-6-9 5 3-10-7-7 10-1Z"/><path d="m38 21 3 7 8 2-6 5 1 8-6-4-7 4 2-8-6-5 8-1Z"/><circle cx="91" cy="77" r="3"/><circle cx="24" cy="61" r="2"/><path d="M67 110v6m-3-3h6M20 91v6m-3-3h6" fill="none"/>`,
  stars: `<path d="m40 13 9 24 25 2-19 16 6 25-21-14-22 13 8-24L7 38l25-2Z"/><path d="m91 57 6 15 16 1-12 10 4 16-14-9-14 8 5-15-12-11 16-1Z"/><path d="m88 13 4 9 10 1-8 7 2 10-8-6-9 5 3-10-7-7 10-1Z"/><circle cx="21" cy="93" r="3"/><circle cx="105" cy="39" r="2"/><path d="m24 66 2 5 5 1-4 3 1 5-4-3-5 3 2-5-4-3 5-1Z"/>`,
  butterfly: `<path d="M59 55C47 28 24 19 17 34c-7 14 4 33 31 37-23 4-28 22-16 31 11 8 23 0 29-23 6 23 18 31 29 23 12-9 7-27-16-31 27-4 38-23 31-37-7-15-30-6-42 21Z"/><path d="M60 54c-8-18-7-28 0-37 7 9 8 19 0 37Zm0 6v38m-1-38C47 42 37 38 28 40m31 21c12-19 22-23 31-21M40 71c9 2 15 7 20 15m20-15c-9 2-15 7-20 15"/><path d="M54 25c-3-11 0-17 6-22m6 22c3-11 0-17-6-22" fill="none"/><circle cx="28" cy="52" r="4"/><circle cx="92" cy="52" r="4"/><circle cx="36" cy="88" r="3"/><circle cx="84" cy="88" r="3"/>`,
};

let stream;
let selectedDesign = "flower";
let selectedPlacement = "forehead";
let selectedColors = ["#322a37"];
let colorMode = "single";
let customBlendIndex = -1;
let mirrored = true;
let photoUrl;
let opacity = 0.85;
let faceLandmarker;
let faceLandmarkerPromise;
let trackingFrame;
let lastDetectionTime = 0;
let missedFaceFrames = 0;
let trackedFace;
let placementOffset = { x: 0, y: 0 };

function setColors(colors) {
  selectedColors = colors;
  const first = colors[0] || "#322a37";
  const second = colors[1] || first;
  const paint = colors.length > 1 ? "url(#tattoo-gradient)" : first;
  const stops = colors.map((color, index) => `<stop offset="${colors.length === 1 ? 0 : index / (colors.length - 1) * 100}%" stop-color="${color}"/>`).join("");
  const gradient = `<linearGradient id="tattoo-gradient" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>`;
  const aura = `<radialGradient id="tattoo-aura"><stop stop-color="${first}" stop-opacity="0"/><stop offset="58%" stop-color="${second}" stop-opacity=".2"/><stop offset="100%" stop-color="${first}" stop-opacity="0"/></radialGradient>`;
  const feather = `<filter id="tattoo-feather" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="blur"/><feComponentTransfer in="blur" result="soft"><feFuncA type="linear" slope=".34"/></feComponentTransfer><feMerge><feMergeNode in="soft"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  tattooSvg.innerHTML = `<defs>${gradient}${aura}${feather}</defs><ellipse cx="60" cy="60" rx="48" ry="49" fill="url(#tattoo-aura)" filter="url(#tattoo-feather)"/><g fill="${paint}" fill-opacity=".96" stroke="${paint}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" filter="url(#tattoo-feather)">${designs[selectedDesign]}</g>`;
  tattooSvg.style.opacity = opacity;
  colorButtons.forEach((button) => button.setAttribute("aria-pressed", String(colors.includes(button.dataset.color))));
  blendSelection.hidden = colorMode !== "blend";
  blendSelection.textContent = colorMode === "blend" ? `${colors.length} colors selected · choose up to 3` : "";
}

function choosePlacement(name) {
  const position = placements[name];
  if (!position) return;
  selectedPlacement = name;
  placementOffset = { x: 0, y: 0 };
  const [x, y] = position;
  stage.style.setProperty("--tattoo-x", `${x}%`);
  stage.style.setProperty("--tattoo-y", `${y}%`);
  stage.style.setProperty("--tattoo-angle", "0deg");
  placementButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.placement === name)));
  if (trackedFace) positionTrackedTattoo(trackedFace);
  stage.classList.add("show-guide");
  window.setTimeout(() => stage.classList.remove("show-guide"), 650);
}

function setTrackingStatus(message, state = "") {
  trackingStatus.textContent = message;
  trackingStatus.classList.toggle("tracking", state === "tracking");
  trackingStatus.classList.toggle("searching", state === "searching");
}

function stagePoint(point, sourceWidth, sourceHeight, isVideo) {
  const bounds = stage.getBoundingClientRect();
  const factor = Math.max(bounds.width / sourceWidth, bounds.height / sourceHeight);
  const drawnWidth = sourceWidth * factor;
  const drawnHeight = sourceHeight * factor;
  let x = point.x * drawnWidth + (bounds.width - drawnWidth) / 2;
  const y = point.y * drawnHeight + (bounds.height - drawnHeight) / 2;
  if (isVideo && mirrored) x = bounds.width - x;
  return { x, y };
}

function buildTrackedFace(landmarks, sourceWidth, sourceHeight, isVideo) {
  const point = (index) => {
    const landmark = landmarks[index];
    return landmark ? stagePoint(landmark, sourceWidth, sourceHeight, isVideo) : null;
  };
  const midpoint = (first, second) => first && second
    ? { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
    : first || second;
  const eyeA = point(33);
  const eyeB = point(263);
  if (!eyeA || !eyeB) return null;
  const eyeDistance = Math.hypot(eyeB.x - eyeA.x, eyeB.y - eyeA.y);
  if (eyeDistance < 8) return null;
  let angle = Math.atan2(eyeB.y - eyeA.y, eyeB.x - eyeA.x);
  if (angle > Math.PI / 2) angle -= Math.PI;
  if (angle < -Math.PI / 2) angle += Math.PI;
  const underEye = midpoint(point(145), point(374));
  if (underEye) underEye.y += eyeDistance * 0.08;
  const forehead = midpoint(point(10), point(168));
  if (forehead) forehead.y -= eyeDistance * 0.05;
  return {
    landmarks,
    sourceWidth,
    sourceHeight,
    isVideo,
    eyeDistance,
    angle,
    anchors: {
      forehead,
      "left-cheek": point(454),
      "right-cheek": point(234),
      "under-eye": underEye,
      jawline: point(152),
    },
  };
}

function positionTrackedTattoo(face) {
  const anchor = face.anchors[selectedPlacement];
  if (!anchor) return;
  stage.style.setProperty("--tattoo-x", `${anchor.x + placementOffset.x * face.eyeDistance}px`);
  stage.style.setProperty("--tattoo-y", `${anchor.y + placementOffset.y * face.eyeDistance}px`);
  stage.style.setProperty("--tattoo-angle", `${face.angle * 180 / Math.PI}deg`);
  stage.style.setProperty("--tattoo-size", `${Math.max(28, face.eyeDistance * 0.52 * Number(sizeSlider.value) / 100)}px`);
}

function updateTrackedFace(landmarks, sourceWidth, sourceHeight, isVideo) {
  if (!landmarks) {
    missedFaceFrames += 1;
    if (!isVideo || missedFaceFrames > 4) {
      trackedFace = undefined;
      stage.classList.add("face-lost");
      setTrackingStatus(isVideo ? "MOVE INTO FRAME" : "NO FACE · DRAG TO PLACE", "searching");
    }
    return;
  }
  const face = buildTrackedFace(landmarks, sourceWidth, sourceHeight, isVideo);
  if (!face) return;
  missedFaceFrames = 0;
  trackedFace = face;
  stage.classList.remove("face-lost");
  setTrackingStatus("FACE TRACKED", "tracking");
  positionTrackedTattoo(face);
}

function refreshTrackedFace() {
  if (!trackedFace) return;
  const face = buildTrackedFace(trackedFace.landmarks, trackedFace.sourceWidth, trackedFace.sourceHeight, trackedFace.isVideo);
  if (face) {
    trackedFace = face;
    positionTrackedTattoo(face);
  }
}

async function loadFaceLandmarker() {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = (async () => {
      const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm");
      const wasm = await vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
      const options = {
        runningMode: "VIDEO",
        numFaces: 1,
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        },
      };
      try {
        return await vision.FaceLandmarker.createFromOptions(wasm, { ...options, baseOptions: { ...options.baseOptions, delegate: "GPU" } });
      } catch {
        return vision.FaceLandmarker.createFromOptions(wasm, { ...options, baseOptions: { ...options.baseOptions, delegate: "CPU" } });
      }
    })();
  }
  try {
    faceLandmarker = await faceLandmarkerPromise;
    return faceLandmarker;
  } catch (error) {
    faceLandmarkerPromise = undefined;
    throw error;
  }
}

async function startVideoTracking() {
  setTrackingStatus("LOADING FACE TRACKER", "searching");
  try {
    const landmarker = await loadFaceLandmarker();
    if (!stream) return;
    await landmarker.setOptions({ runningMode: "VIDEO" });
    if (!stream) return;
    setTrackingStatus("FINDING YOUR FACE", "searching");
    missedFaceFrames = 0;
    const detectFrame = (timestamp) => {
      if (!stream) return;
      if (video.readyState >= 2 && timestamp - lastDetectionTime >= 45) {
        lastDetectionTime = timestamp;
        try {
          const result = landmarker.detectForVideo(video, timestamp);
          updateTrackedFace(result.faceLandmarks?.[0], video.videoWidth, video.videoHeight, true);
        } catch (error) {
          stopTracking();
          setTrackingStatus("MANUAL MODE");
          showCameraError(`Face tracking stopped: ${error.message || "The camera frame could not be analyzed."} Your camera stays on this device; use the placement buttons to continue.`);
        }
      }
      if (stream) trackingFrame = requestAnimationFrame(detectFrame);
    };
    trackingFrame = requestAnimationFrame(detectFrame);
  } catch {
    setTrackingStatus("MANUAL MODE");
    showCameraError("Face tracking couldn't load. The camera still works; choose a placement or drag the design. Check your connection and try again.");
  }
}

async function trackPhotoFace() {
  setTrackingStatus("LOADING FACE TRACKER", "searching");
  try {
    const landmarker = await loadFaceLandmarker();
    await landmarker.setOptions({ runningMode: "IMAGE" });
    const result = landmarker.detect(photo);
    updateTrackedFace(result.faceLandmarks?.[0], photo.naturalWidth, photo.naturalHeight, false);
  } catch {
    setTrackingStatus("MANUAL MODE");
    showCameraError("Face tracking couldn't load. Your photo stays on this device; choose a placement or drag the design.");
  }
}

function stopTracking() {
  if (trackingFrame) cancelAnimationFrame(trackingFrame);
  trackingFrame = undefined;
  trackedFace = undefined;
  stage.classList.remove("face-lost");
}

function chooseDesign(name) {
  if (!designs[name]) return;
  selectedDesign = name;
  designButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.design === name)));
  setColors(selectedColors);
}

function updateCameraState() {
  const active = Boolean(stream);
  liveIndicator.classList.toggle("active", active);
  liveLabel.textContent = active ? "LIVE PREVIEW" : stage.classList.contains("has-photo") ? "PHOTO PREVIEW" : "READY WHEN YOU ARE";
  startCameraButton.innerHTML = active ? '<span aria-hidden="true">◌</span> Stop camera' : '<span aria-hidden="true">◎</span> Start camera';
  startCameraButton.disabled = false;
  flipButton.disabled = !active;
  captureButton.disabled = !active && !stage.classList.contains("has-photo");
  if (!active && !stage.classList.contains("has-photo")) setTrackingStatus("CAMERA OFF");
}

async function startCamera() {
  cameraError.hidden = true;
  if (!navigator.mediaDevices?.getUserMedia) {
    showCameraError("Camera access isn't available here. Open this page over HTTPS, or upload a photo instead.");
    return;
  }
  try {
    stopCamera();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "user" }, width: { ideal: 1280 }, height: { ideal: 960 } },
    });
    video.srcObject = stream;
    stage.classList.add("has-camera");
    stage.classList.remove("has-photo");
    photo.removeAttribute("src");
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = undefined;
    updateCameraState();
    startVideoTracking();
  } catch (error) {
    stream = undefined;
    updateCameraState();
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      showCameraError("Camera permission was declined. Allow access in your browser settings, or upload a photo to keep trying designs.");
    } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      showCameraError("No camera was found on this device. Upload a photo to try on your design.");
    } else {
      showCameraError("We couldn't start the camera. Check that it's connected and not in use, or upload a photo instead.");
    }
  }
}

function stopCamera() {
  stopTracking();
  if (stream) stream.getTracks().forEach((track) => track.stop());
  stream = undefined;
  video.srcObject = null;
}

function showCameraError(message) {
  cameraError.textContent = message;
  cameraError.hidden = false;
}

function openPhotoPicker() {
  photoInput.click();
}

async function loadPhoto(file) {
  if (!file || !file.type.startsWith("image/")) return;
  const nextUrl = URL.createObjectURL(file);
  const candidate = new Image();
  const loaded = new Promise((resolve) => {
    candidate.onload = resolve;
    candidate.onerror = resolve;
  });
  candidate.src = nextUrl;
  await loaded;
  if (!candidate.naturalWidth) {
    URL.revokeObjectURL(nextUrl);
    showCameraError("That photo couldn't be opened. Try a different image file.");
    return;
  }
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = nextUrl;
  photo.src = nextUrl;
  stopCamera();
  stage.classList.remove("has-camera");
  stage.classList.add("has-photo");
  cameraError.hidden = true;
  updateCameraState();
  trackPhotoFace();
}

function setTattooSize(value) {
  document.querySelector("#size-value").value = `${value}%`;
  const baseSize = window.innerWidth <= 430 ? 82 : window.innerWidth <= 700 ? 96 : 106;
  if (trackedFace) positionTrackedTattoo(trackedFace);
  else stage.style.setProperty("--tattoo-size", `${baseSize * Number(value) / 100}px`);
}

function setTattooOpacity(value) {
  opacity = Number(value) / 100;
  document.querySelector("#opacity-value").value = `${value}%`;
  tattooSvg.style.opacity = opacity;
}

function drawCover(context, image, width, height, flip = false) {
  const sourceWidth = image.videoWidth || image.naturalWidth;
  const sourceHeight = image.videoHeight || image.naturalHeight;
  if (!sourceWidth || !sourceHeight) throw new Error("Preview image is not ready.");
  const ratio = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * ratio;
  const drawHeight = sourceHeight * ratio;
  context.save();
  if (flip) {
    context.translate(width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
  context.restore();
}

async function savePreview() {
  const width = stage.clientWidth * 2;
  const height = stage.clientHeight * 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const source = stream ? video : photo;
  if (!source || (stream && video.readyState < 2)) {
    showCameraError("The preview is still loading. Try saving again in a moment.");
    return;
  }
  try {
    drawCover(context, source, width, height, Boolean(stream && mirrored));
    const svgBlob = new Blob([new XMLSerializer().serializeToString(tattooSvg)], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);
    try {
      const markImage = new Image();
      await new Promise((resolve, reject) => {
        markImage.onload = resolve;
        markImage.onerror = reject;
        markImage.src = svgUrl;
      });
      const bounds = tattooMark.getBoundingClientRect();
      const stageBounds = stage.getBoundingClientRect();
      const x = (bounds.left - stageBounds.left + bounds.width / 2) * 2;
      const y = (bounds.top - stageBounds.top + bounds.height / 2) * 2;
      const markWidth = tattooMark.offsetWidth * 2;
      context.save();
      context.translate(x, y);
      context.rotate(Number.parseFloat(getComputedStyle(tattooMark).getPropertyValue("--tattoo-angle")) * Math.PI / 180 || 0);
      context.drawImage(markImage, -markWidth / 2, -markWidth / 2, markWidth, markWidth);
      context.restore();
      const link = document.createElement("a");
      link.download = "inked-preview.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  } catch {
    showCameraError("We couldn't save this preview. Your live try-on is still available.");
  }
}

function attachPlacementDrag() {
  let startX = 0;
  let startY = 0;
  let originX = 0;
  let originY = 0;
  tattooMark.addEventListener("pointerdown", (event) => {
    if (!stage.classList.contains("has-camera") && !stage.classList.contains("has-photo")) return;
    const bounds = stage.getBoundingClientRect();
    startX = event.clientX;
    startY = event.clientY;
    const markBounds = tattooMark.getBoundingClientRect();
    originX = markBounds.left - bounds.left + markBounds.width / 2;
    originY = markBounds.top - bounds.top + markBounds.height / 2;
    tattooMark.setPointerCapture(event.pointerId);
  });
  tattooMark.addEventListener("pointermove", (event) => {
    if (!tattooMark.hasPointerCapture(event.pointerId)) return;
    const bounds = stage.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((originX + event.clientX - startX) / bounds.width) * 100));
    const y = Math.max(4, Math.min(96, ((originY + event.clientY - startY) / bounds.height) * 100));
    const face = trackedFace;
    if (face?.anchors[selectedPlacement]) {
      const anchor = face.anchors[selectedPlacement];
      placementOffset = { x: (x / 100 * bounds.width - anchor.x) / face.eyeDistance, y: (y / 100 * bounds.height - anchor.y) / face.eyeDistance };
      positionTrackedTattoo(face);
    } else {
      stage.style.setProperty("--tattoo-x", `${x}%`);
      stage.style.setProperty("--tattoo-y", `${y}%`);
    }
    placementButtons.forEach((button) => button.setAttribute("aria-pressed", "false"));
  });
}

document.querySelector("#start-camera").addEventListener("click", () => {
  if (stream) {
    stopCamera();
    stage.classList.remove("has-camera");
    updateCameraState();
  } else {
    startCamera();
  }
});
document.querySelector("#upload-trigger").addEventListener("click", openPhotoPicker);
document.querySelector("#upload-toolbar").addEventListener("click", openPhotoPicker);
photoInput.addEventListener("change", (event) => {
  loadPhoto(event.target.files?.[0]);
  event.target.value = "";
});
flipButton.addEventListener("click", () => {
  mirrored = !mirrored;
  video.style.transform = mirrored ? "scaleX(-1)" : "none";
  refreshTrackedFace();
});
captureButton.addEventListener("click", savePreview);
placementButtons.forEach((button) => button.addEventListener("click", () => choosePlacement(button.dataset.placement)));
designButtons.forEach((button) => button.addEventListener("click", () => chooseDesign(button.dataset.design)));

document.querySelectorAll(".color-mode button").forEach((button) => {
  button.addEventListener("click", () => {
    colorMode = button.dataset.mode;
    customBlendIndex = -1;
    document.querySelectorAll(".color-mode button").forEach((modeButton) => {
      modeButton.setAttribute("aria-pressed", String(modeButton === button));
    });
    colorHint.textContent = colorMode === "blend" ? "Select up to three colors for your blend." : "Pick one, or make your own.";
    if (colorMode === "single" && selectedColors.length > 1) setColors([selectedColors[0]]);
    setColors(selectedColors);
  });
});

colorButtons.forEach((button) => button.addEventListener("click", () => {
  customBlendIndex = -1;
  const color = button.dataset.color;
  if (colorMode === "single") {
    setColors([color]);
    return;
  }
  if (selectedColors.includes(color)) {
    if (selectedColors.length > 1) setColors(selectedColors.filter((value) => value !== color));
  } else if (selectedColors.length < 3) {
    setColors([...selectedColors, color]);
  } else {
    colorHint.textContent = "Your blend can have up to three colors.";
    window.setTimeout(() => { colorHint.textContent = "Select up to three colors for your blend."; }, 1800);
  }
}));

customColorInput.addEventListener("input", () => {
  const color = customColorInput.value;
  if (colorMode === "single") {
    customBlendIndex = -1;
    setColors([color]);
  } else if (customBlendIndex >= 0) {
    const colors = [...selectedColors];
    colors[customBlendIndex] = color;
    setColors(colors);
  } else if (selectedColors.length < 3) {
    customBlendIndex = selectedColors.length;
    setColors([...selectedColors, color]);
  } else {
    customBlendIndex = 2;
    setColors([selectedColors[0], selectedColors[1], color]);
  }
});

sizeSlider.addEventListener("input", () => setTattooSize(sizeSlider.value));
opacitySlider.addEventListener("input", () => setTattooOpacity(opacitySlider.value));
window.addEventListener("resize", () => {
  if (trackedFace) refreshTrackedFace();
  else setTattooSize(sizeSlider.value);
});
window.addEventListener("beforeunload", () => {
  stopCamera();
  if (photoUrl) URL.revokeObjectURL(photoUrl);
});

attachPlacementDrag();
choosePlacement("forehead");
setColors(selectedColors);
setTattooOpacity(opacitySlider.value);
setTattooSize(sizeSlider.value);
updateCameraState();
