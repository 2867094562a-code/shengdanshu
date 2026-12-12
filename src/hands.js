import { TAU, clamp } from './math.js';
export function hands({
  getQuality,
  zoomSpring,
  yawSpring,
  camVideo,
  camOverlay,
  camOverlayCtx,
  gestureStatusEl,
  cameraLabel,
  cameraPip,
  btnCamera,
  showToast,
  setShapeWithEffect,
}) {
  let cameraActive = false;
  let cameraStream = null;
  let handLandmarker = null;
  let handLoadPromise = null;
  let gestureRaf = null;
  let lastVideoTime = -1;
  let gestureStableCandidate = null;
  let gestureStableFrames = 0;

  const dist2D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function classifyHands(hands) {
    if (!hands || hands.length === 0) return null;
    if (hands.length >= 2) {
      const h1 = hands[0];
      const h2 = hands[1];
      if (
        dist2D(h1[8], h2[8]) < 0.16 &&
        dist2D(h1[4], h2[4]) < 0.18 &&
        h1[8].y < h1[4].y + 0.06 &&
        h2[8].y < h2[4].y + 0.06
      ) {
        return 'heart';
      }
    }
    for (const lm of hands) {
      const wrist = lm[0];
      const palmSize = Math.max(0.08, dist2D(wrist, lm[9]));
      const indexExt = dist2D(lm[8], wrist) > dist2D(lm[6], wrist) * 1.12;
      const middleExt = dist2D(lm[12], wrist) > dist2D(lm[10], wrist) * 1.12;
      const ringExt = dist2D(lm[16], wrist) > dist2D(lm[14], wrist) * 1.12;
      const pinkyExt = dist2D(lm[20], wrist) > dist2D(lm[18], wrist) * 1.12;
      const thumbExt = dist2D(lm[4], lm[17]) > palmSize * 0.95;

      const extendedCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;
      if (extendedCount === 4 && thumbExt && dist2D(lm[8], lm[20]) / palmSize > 0.72) {
        return 'star';
      }

      const indexCurled = dist2D(lm[8], wrist) < dist2D(lm[6], wrist) * 1.06;
      const middleCurled = dist2D(lm[12], wrist) < dist2D(lm[10], wrist) * 1.08;
      const ringCurled = dist2D(lm[16], wrist) < dist2D(lm[14], wrist) * 1.08;
      const pinkyCurled = dist2D(lm[20], wrist) < dist2D(lm[18], wrist) * 1.08;
      const pinchRatio = dist2D(lm[4], lm[8]) / palmSize;

      // 单手比心：拇指与食指指尖轻捏且未收进掌心，其余三指收拢
      if (
        pinchRatio < 0.42 &&
        middleCurled &&
        ringCurled &&
        pinkyCurled &&
        dist2D(lm[8], wrist) > palmSize * 0.92
      ) {
        return 'heart';
      }

      // 握拳：四指完全收拢且大拇指扣紧，恢复圣诞树形态
      if (indexCurled && middleCurled && ringCurled && pinkyCurled && !thumbExt) {
        return 'tree';
      }
    }
    return null;
  }

  function drawHandSkeleton(hands, detected) {
    const w = camOverlay.width;
    const h = camOverlay.height;
    camOverlayCtx.clearRect(0, 0, w, h);
    if (!hands || hands.length === 0) return;
    const color =
      detected === 'heart'
        ? '#ff85c0'
        : detected === 'star'
          ? '#ffd36b'
          : detected === 'tree'
            ? '#7ef0a8'
            : 'rgba(255,255,255,0.75)';
    const connections = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [5, 9],
      [9, 10],
      [10, 11],
      [11, 12],
      [9, 13],
      [13, 14],
      [14, 15],
      [15, 16],
      [13, 17],
      [17, 18],
      [18, 19],
      [19, 20],
      [0, 17],
    ];
    camOverlayCtx.strokeStyle = color;
    camOverlayCtx.lineWidth = 1.6;
    camOverlayCtx.fillStyle = '#ffffff';
    for (const lm of hands) {
      for (const [a, b] of connections) {
        camOverlayCtx.beginPath();
        camOverlayCtx.moveTo(lm[a].x * w, lm[a].y * h);
        camOverlayCtx.lineTo(lm[b].x * w, lm[b].y * h);
        camOverlayCtx.stroke();
      }
      for (let i = 0; i < lm.length; i++) {
        camOverlayCtx.beginPath();
        camOverlayCtx.arc(lm[i].x * w, lm[i].y * h, i === 4 || i === 8 ? 3 : 1.8, 0, TAU);
        camOverlayCtx.fill();
      }
    }
  }

  async function fetchBinaryWithTimeout(url, timeoutMs = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'force-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.byteLength < 100000) throw new Error('Invalid model binary');
      return buf;
    } finally {
      clearTimeout(timer);
    }
  }

  async function ensureHandLandmarker() {
    if (handLandmarker) return handLandmarker;
    if (handLoadPromise) return handLoadPromise;

    gestureStatusEl.textContent = '正在加载手势模型...';

    const MODEL_REMOTE_URL =
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
    const SOURCES = [
      {
        moduleUrl: './vendor/mediapipe/vision_bundle.mjs',
        wasmRoot: './vendor/mediapipe/wasm',
        modelUrls: ['./vendor/mediapipe/hand_landmarker.task', MODEL_REMOTE_URL],
        timeoutMs: 12000,
      },
      {
        moduleUrl: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs',
        wasmRoot: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm',
        modelUrls: ['./vendor/mediapipe/hand_landmarker.task', MODEL_REMOTE_URL],
        timeoutMs: 14000,
      },
      {
        moduleUrl: 'https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs',
        wasmRoot: 'https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm',
        modelUrls: [MODEL_REMOTE_URL],
        timeoutMs: 14000,
      },
      {
        moduleUrl: 'https://unpkg.com/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs',
        wasmRoot: 'https://unpkg.com/@mediapipe/tasks-vision@0.10.14/wasm',
        modelUrls: [MODEL_REMOTE_URL],
        timeoutMs: 14000,
      },
    ];

    handLoadPromise = (async () => {
      let lastErr = null;
      for (const src of SOURCES) {
        try {
          const visionMod = await import(new URL(src.moduleUrl, document.baseURI).href);
          const fileset = await visionMod.FilesetResolver.forVisionTasks(src.wasmRoot);
          let modelBuffer = null;
          for (const mUrl of src.modelUrls) {
            try {
              modelBuffer = await fetchBinaryWithTimeout(mUrl, src.timeoutMs);
              break;
            } catch (e) {
              lastErr = e;
            }
          }
          if (!modelBuffer) continue;

          for (const delegate of ['GPU', 'CPU']) {
            try {
              handLandmarker = await visionMod.HandLandmarker.createFromOptions(fileset, {
                baseOptions: {
                  modelAssetBuffer: modelBuffer.slice(),
                  delegate,
                },
                runningMode: 'VIDEO',
                numHands: 2,
                minHandDetectionConfidence: 0.55,
                minHandPresenceConfidence: 0.55,
                minTrackingConfidence: 0.5,
              });
              gestureStatusEl.textContent = '比心爱心 · 伸掌五星 · 握拳回树';
              return handLandmarker;
            } catch (e) {
              lastErr = e;
            }
          }
        } catch (e) {
          lastErr = e;
        }
      }

      gestureStatusEl.textContent = '模型加载失败';
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        showToast('当前处于离线状态，手势模型加载失败');
      } else if (lastErr && lastErr.name === 'AbortError') {
        showToast('手势模型加载超时，请点击手势重试');
      } else {
        showToast('手势模型初始化失败，请点击手势重试');
      }
      return null;
    })().finally(() => {
      if (!handLandmarker) handLoadPromise = null;
    });

    return handLoadPromise;
  }

  function runGestureLoop() {
    if (!cameraActive) return;
    gestureRaf = requestAnimationFrame(runGestureLoop);
    if (!handLandmarker || camVideo.readyState < 2) return;
    if (camVideo.currentTime === lastVideoTime) return;
    lastVideoTime = camVideo.currentTime;
    if (camOverlay.width !== camVideo.videoWidth || camOverlay.height !== camVideo.videoHeight) {
      camOverlay.width = camVideo.videoWidth || 320;
      camOverlay.height = camVideo.videoHeight || 240;
    }
    const now = performance.now();
    if (now - lastDetection < (getQuality() ? 65 : 105)) return;
    lastDetection = now;
    let res;
    try {
      res = handLandmarker.detectForVideo(camVideo, now);
    } catch {
      stopCamera();
      handLandmarker?.close();
      handLandmarker = null;
      showToast('识别中断，可重新开启手势');
      return;
    }
    const hands = res && res.landmarks ? res.landmarks : [];
    let detected = classifyHands(hands);
    if (hands.length === 2 && detected !== 'heart') {
      const gap = dist2D(hands[0][9], hands[1][9]);
      if (previousGap) zoomSpring.target = clamp(zoomSpring.target + (gap - previousGap) * 2, 0.65, 1.65);
      previousGap = gap;
      detected = null;
      gestureStatusEl.textContent = '双手缩放';
    } else previousGap = 0;
    if (hands.length === 1) {
      const x = hands[0][9].x;
      if (lastPalm !== null && Math.abs(lastPalm - x) > 0.036) {
        yawSpring.target += (lastPalm - x) * 3.8;
        detected = null;
        gestureStatusEl.textContent = '挥手旋转';
      }
      lastPalm = x;
    } else lastPalm = null;
    drawHandSkeleton(hands, detected);

    if (detected && detected === gestureStableCandidate) {
      gestureStableFrames++;
      if (gestureStableFrames === 6) {
        if (detected === 'heart') {
          gestureStatusEl.textContent = '比心 -> 整树 3D 爱心';
          setShapeWithEffect('heart', '识别到比心，圣诞树已重组为 3D 爱心');
        } else if (detected === 'star') {
          gestureStatusEl.textContent = '伸掌 -> 整树五角星';
          setShapeWithEffect('star', '识别到伸出手掌，圣诞树已重组为立体五角星');
        } else if (detected === 'tree') {
          gestureStatusEl.textContent = '握拳 -> 恢复圣诞树';
          setShapeWithEffect('tree', '识别到握拳，粒子已恢复为圣诞树');
        }
      }
    } else {
      gestureStableCandidate = detected;
      gestureStableFrames = detected ? 1 : 0;
      if (!detected && hands.length === 0) gestureStatusEl.textContent = '比心爱心 · 伸掌五星 · 握拳回树';
    }
  }

  let lastPalm = null,
    previousGap = 0,
    lastDetection = 0,
    cameraToken = 0,
    opening = false;
  function stopCamera() {
    cameraToken++;
    cameraActive = opening = false;
    cancelAnimationFrame(gestureRaf);
    cameraStream?.getTracks().forEach((track) => track.stop());
    cameraStream = camVideo.srcObject = null;
    cameraPip.classList.remove('visible');
    cameraPip.setAttribute('aria-hidden', 'true');
    btnCamera.classList.remove('active');
    cameraLabel.textContent = '手势';
    lastPalm = gestureStableCandidate = null;
    previousGap = gestureStableFrames = 0;
  }
  async function toggleCamera() {
    if (cameraActive || opening) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return showToast('需要 HTTPS 或本地服务器才能使用摄像头');
    const token = ++cameraToken;
    opening = true;
    cameraLabel.textContent = '取消';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false,
      });
      if (token !== cameraToken) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      cameraStream = camVideo.srcObject = stream;
      await camVideo.play();
      if (token !== cameraToken) return;
      cameraPip.classList.add('visible');
      cameraPip.setAttribute('aria-hidden', 'false');
      btnCamera.classList.add('active');
      const model = await ensureHandLandmarker();
      if (token !== cameraToken) return;
      if (!model) {
        stopCamera();
        return;
      }
      opening = false;
      cameraActive = true;
      cameraLabel.textContent = '手势 开';
      runGestureLoop();
    } catch (err) {
      if (token !== cameraToken) return;
      stopCamera();
      showToast(err.name === 'NotAllowedError' ? '请允许摄像头访问' : '摄像头启动失败，已释放设备');
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopCamera();
  });
  window.addEventListener('pagehide', () => {
    stopCamera();
    handLandmarker?.close();
    handLandmarker = null;
  });

  return toggleCamera;
}
