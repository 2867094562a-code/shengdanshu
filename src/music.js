import { TAU, clamp, lerp, smootherstep } from './math.js';
import { TRACKS, config, DEFAULT_CONFIG } from './config.js';
export function player({ $, bgmAudio, btnMusic, musicLabel, bgmHint, showToast, stopHaptic }) {
  // ==================== 实时三频段 BGM 频谱分析与平滑节拍缓动引擎 ====================
  let musicEnabled = false;
  let audioFadeRaf = null;
  let loadedTrackKey = null;
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let mediaSourceBound = false;
  let smoothedBass = 0;
  let smoothedMid = 0;
  let smoothedTreble = 0;
  let smoothedBeatPulse = 0;

  function ensureAudioAnalyser() {
    if (mediaSourceBound) {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.85;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      const src = audioCtx.createMediaElementSource(bgmAudio);
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      mediaSourceBound = true;
    } catch (_) {
      analyser = null;
    }
  }

  function sampleMusicEnergy(wallTimeSec, isTreePhase = false) {
    const trackMeta = TRACKS[config.track] || TRACKS.star;
    const beatHz = trackMeta.bpm / 60;
    const barWave = 0.5 + 0.5 * Math.sin(wallTimeSec * (beatHz * 0.25) * TAU);

    if (musicEnabled && analyser && freqData && !bgmAudio.paused) {
      analyser.getByteFrequencyData(freqData);
      let bass = 0;
      for (let i = 0; i < 8; i++) bass += freqData[i];
      bass /= 8 * 255;

      let mid = 0;
      for (let i = 8; i < 28; i++) mid += freqData[i];
      mid /= 20 * 255;

      let treble = 0;
      for (let i = 28; i < 64; i++) treble += freqData[i];
      treble /= 36 * 255;

      smoothedBass = lerp(smoothedBass, bass, 0.14);
      smoothedMid = lerp(smoothedMid, mid, 0.14);
      smoothedTreble = lerp(smoothedTreble, treble, 0.12);
      const targetPulse = clamp(smoothedBass * 0.68 + smoothedMid * 0.32 + barWave * 0.14, 0, 1);
      smoothedBeatPulse = lerp(smoothedBeatPulse, targetPulse, 0.12);
    } else if (isTreePhase) {
      // 成树后未放歌时平滑归零节拍脉冲，保持自然匀速旋转与柔和静态星光
      smoothedBass = lerp(smoothedBass, 0, 0.08);
      smoothedMid = lerp(smoothedMid, 0, 0.08);
      smoothedTreble = lerp(smoothedTreble, 0, 0.08);
      smoothedBeatPulse = lerp(smoothedBeatPulse, 0, 0.08);
    } else {
      // 开场穿越阶段静音时保留轻微乐句呼吸
      const wave = 0.5 + 0.5 * Math.sin(wallTimeSec * beatHz * TAU);
      const synthBass = Math.pow(wave, 2.2) * 0.32 + barWave * 0.08;
      const synthMid = (0.5 + 0.5 * Math.sin(wallTimeSec * beatHz * Math.PI + 0.7)) * 0.22;
      const synthTreble = (0.5 + 0.5 * Math.sin(wallTimeSec * beatHz * TAU * 1.5)) * 0.18;
      smoothedBass = lerp(smoothedBass, synthBass, 0.1);
      smoothedMid = lerp(smoothedMid, synthMid, 0.1);
      smoothedTreble = lerp(smoothedTreble, synthTreble, 0.1);
      smoothedBeatPulse = lerp(smoothedBeatPulse, clamp(smoothedBass * 0.75 + smoothedMid * 0.25, 0, 1), 0.1);
    }
    return {
      bass: smoothedBass,
      mid: smoothedMid,
      treble: smoothedTreble,
      beatPulse: smoothedBeatPulse,
    };
  }

  function fadeAudioVolume(targetVol, durationMs = 680, onDone = null) {
    if (audioFadeRaf) cancelAnimationFrame(audioFadeRaf);
    const startVol = bgmAudio.volume;
    const t0 = performance.now();
    function step(now) {
      const p = clamp((now - t0) / durationMs, 0, 1);
      const eased = smootherstep(0, 1, p);
      bgmAudio.volume = clamp(lerp(startVol, targetVol, eased), 0, 1);
      if (p < 1) {
        audioFadeRaf = requestAnimationFrame(step);
      } else {
        audioFadeRaf = null;
        if (onDone) onDone();
      }
    }
    audioFadeRaf = requestAnimationFrame(step);
  }

  function updateMusicButtonUI() {
    btnMusic.classList.toggle('active', musicEnabled);
    $('song').textContent = musicEnabled ? TRACKS[config.track].title : '开启音乐';
    musicLabel.textContent = musicEnabled ? '音乐 开' : '音乐';
    bgmHint.classList.toggle('hidden', musicEnabled);
  }

  let autoplayUnlockHandler = null;
  function clearAutoplayUnlock() {
    if (!autoplayUnlockHandler) return;
    window.removeEventListener('pointerdown', autoplayUnlockHandler, true);
    window.removeEventListener('keydown', autoplayUnlockHandler, true);
    autoplayUnlockHandler = null;
  }

  function loadTrack(trackKey, autoPlay = false, fadeMs = 950, silentToast = false) {
    const key = TRACKS[trackKey] ? trackKey : DEFAULT_CONFIG.track;
    const item = TRACKS[key];
    config.track = key;

    if (!autoPlay) return Promise.resolve(false);
    if (loadedTrackKey !== key || (key === 'local' && bgmAudio.src !== item.src)) {
      loadedTrackKey = key;
      bgmAudio.src =
        window.noelPack?.audio || (item.src.startsWith('blob:') ? item.src : encodeURI(item.src));
      bgmAudio.load();
    }

    ensureAudioAnalyser();
    bgmAudio.volume = 0;
    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      return playPromise
        .then(() => {
          musicEnabled = true;
          clearAutoplayUnlock();
          updateMusicButtonUI();
          fadeAudioVolume(Number($('volume').value), fadeMs);
          if (!silentToast) showToast(`正在播放：${item.title}`);
          return true;
        })
        .catch(() => {
          musicEnabled = false;
          updateMusicButtonUI();
          if (!silentToast) showToast('请点击「音乐」按钮开启播放');
          return false;
        });
    }
    musicEnabled = true;
    clearAutoplayUnlock();
    updateMusicButtonUI();
    fadeAudioVolume(Number($('volume').value), fadeMs);
    if (!silentToast) showToast(`正在播放：${item.title}`);
    return Promise.resolve(true);
  }

  function startAutoplayBgm() {
    clearAutoplayUnlock();
    loadTrack(config.track, true, 2600, true).then((started) => {
      if (started || musicEnabled || !config.autoplay) return;
      // 浏览器拦截无交互自动播放时，首次轻触页面任意位置即平滑渐入播放
      autoplayUnlockHandler = (e) => {
        if (e.target && e.target.closest && e.target.closest('#btn-music,#bgm-hint')) {
          clearAutoplayUnlock();
          return;
        }
        clearAutoplayUnlock();
        if (!musicEnabled && config.autoplay) {
          loadTrack(config.track, true, 2600, true);
        }
      };
      window.addEventListener('pointerdown', autoplayUnlockHandler, { capture: true, passive: true });
      window.addEventListener('keydown', autoplayUnlockHandler, { capture: true });
    });
  }

  function toggleMusic() {
    clearAutoplayUnlock();
    if (!musicEnabled) {
      loadTrack(config.track, true, 900, false);
    } else {
      musicEnabled = false;
      stopHaptic();
      updateMusicButtonUI();
      fadeAudioVolume(0, 420, () => {
        if (!musicEnabled) bgmAudio.pause();
      });
      showToast('已暂停背景音乐');
    }
  }

  function volume(v) {
    cancelAnimationFrame(audioFadeRaf);
    bgmAudio.volume = v;
  }
  return {
    sampleMusicEnergy,
    toggleMusic,
    startAutoplayBgm,
    updateMusicButtonUI,
    clearAutoplayUnlock,
    loadTrack,
    fadeAudioVolume,
    volume,
    get enabled() {
      return musicEnabled;
    },
    get spectrum() {
      return freqData;
    },
  };
}
