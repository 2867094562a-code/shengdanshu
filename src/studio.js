const readData = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
function download(blob, name) {
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
async function shrink(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, image.width * scale);
  canvas.height = Math.max(1, image.height * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

// A single portable webpage. Remap the local module graph to Blob URLs;
// the exported greeting never needs to contact the photo owner's device.
async function portable(config, images, url, track) {
  async function get(path) {
    const res = await fetch(path);
    if (!res.ok) throw Error(path);
    return res;
  }
  const files = [
    'vendor/three.module.min.js',
    'src/math.js',
    'src/config.js',
    'src/music.js',
    'src/hands.js',
    'src/shaders.js',
    'src/particles.js',
    'src/light.js',
    'src/effects.js',
    'src/studio.js',
    'app.js',
  ];
  const sources = await Promise.all(files.map(async (path) => [path, await (await get(path)).text()]));
  const font = await readData(await (await get('vendor/GreatVibes.ttf')).blob());
  const license = await (await get('vendor/GreatVibes-OFL.txt')).text();
  const css = (await (await get('style.css')).text()).replace('vendor/GreatVibes.ttf', font);
  const audio = await readData(await (await get(track.src)).blob());
  const data = JSON.stringify({ config, images, url, audio, sources, license }).replaceAll('<', '\\u003c');
  const code = `window.noelPack=${data};
    const urls={};
    for(const [path,src] of noelPack.sources){
      const code=src.replace(/from '([^']+)'/g,(whole,name)=>{
        const key=name.replace(/^\\.\\.?\\//,'');
        if(!urls[key]&&urls['src/'+key])return "from '"+urls['src/'+key]+"'";
        return urls[key]?"from '"+urls[key]+"'":whole;
      });
      urls[path]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    }
    import(urls['app.js']).catch(e=>{console.error(e);noelError()});`;
  const html = (await (await get('index.html')).text())
    .replace('<link rel="stylesheet" href="style.css" />', () => '<style>' + css + '</style>')
    .replace(
      '<script id="entry" type="module" src="app.js"></script>',
      () => '<script type="module">' + code + '</script>',
    );
  download(new Blob([html], { type: 'text/html;charset=utf-8' }), 'Noel.html');
}

export function studio({
  config,
  TRACKS,
  $,
  showToast,
  buildShareUrl,
  persistConfig,
  switchMusic,
  readFormIntoConfig,
  cloud,
  clock,
  setQuality,
  capture,
  volume,
}) {
  let list = [],
    nameTimer,
    localAudio;
  const images = () => list.map((el) => el.firstChild.src);
  function add(src) {
    const button = document.createElement('button'),
      image = new Image();
    image.alt = '回忆照片 ' + (list.length + 1);
    image.src = src;
    button.append(image);
    button.onclick = () => {
      $('photo').querySelector('img').src = src;
      $('photo').showModal();
    };
    $('album').append(button);
    list.push(button);
  }
  $('photo').onclick = () => $('photo').close();
  $('photos').onchange = async (e) => {
    const files = Array.from(e.target.files);
    e.target.value = '';
    for (const file of files) {
      if (list.length >= 12) {
        showToast('最多保留 12 张照片');
        break;
      }
      try {
        add(await shrink(file));
      } catch {
        showToast('有照片无法读取，请使用 JPEG 或 PNG');
      }
    }
    $('clear-photos').textContent = '清空照片（' + list.length + '）';
  };
  $('clear-photos').onclick = () => {
    list = [];
    $('album').replaceChildren();
    $('clear-photos').textContent = '清空照片';
  };
  $('quality').onchange = (e) => setQuality(e.target.value);
  $('volume').oninput = (e) => volume(Number(e.target.value));
  $('song-file').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (localAudio) URL.revokeObjectURL(localAudio);
    localAudio = URL.createObjectURL(file);
    TRACKS.local = { ...TRACKS.star, src: localAudio, title: file.name };
    switchMusic('local');
    document.querySelectorAll('[data-track]').forEach((b) => b.classList.remove('active'));
  };
  $('particle-name').oninput = (e) => {
    config.name = e.target.value.trim() || 'Noël';
    clearTimeout(nameTimer);
    nameTimer = setTimeout(() => {
      if (config.shape === 'text') cloud.target('text', config.name, clock());
      persistConfig();
    }, 180);
  };
  $('share').onclick = () => $('btn-copy-link').click();
  $('wall').onclick = () => {
    const scene = capture(),
      out = document.createElement('canvas');
    out.width = scene.width;
    out.height = scene.height;
    const g = out.getContext('2d');
    g.drawImage(scene, 0, 0);
    g.drawImage($('sparks'), 0, 0, out.width, out.height);
    out.toBlob((blob) => {
      if (blob) download(blob, 'Noel.png');
    });
  };
  $('fullscreen').onclick = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    document.body.classList.toggle('clean');
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      showToast('轻触画面恢复控件');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) document.body.classList.remove('clean');
  });
  $('reset').onclick = () => {
    if (!confirm('恢复默认配色、祝福与音乐？当前照片也会清空。')) return;
    try {
      localStorage.removeItem('noel_config_v6');
      localStorage.removeItem('noel_config_v5');
    } catch {}
    location.replace(location.pathname + '?v=2');
  };
  $('pack').onclick = async () => {
    readFormIntoConfig();
    persistConfig();
    $('pack').disabled = true;
    $('pack').textContent = '正在打包…';
    try {
      await portable(
        { ...config, track: config.track === 'local' ? 'star' : config.track },
        images(),
        buildShareUrl(),
        TRACKS[config.track],
      );
      showToast('离线贺卡已生成');
    } catch (err) {
      console.error(err);
      showToast('导出失败，请检查网络和音频文件后重试');
    } finally {
      $('pack').disabled = false;
      $('pack').textContent = '导出离线贺卡';
    }
  };
  if (window.noelPack) {
    window.noelPack.images.forEach(add);
    for (const id of ['btn-camera', 'pack', 'reset', 'music-segment', 'share', 'btn-copy-link'])
      $(id).hidden = true;
    $('song-file').parentElement.hidden = true;
    $('photos').parentElement.hidden = true;
    $('clear-photos').hidden = true;
    document.querySelector('.extra p').textContent = '离线贺卡包含选定的音乐与照片。';
  }
  $('settings-sheet').addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const all = Array.from($('settings-sheet').querySelectorAll('button,input,textarea,select')).filter(
      (el) => el.offsetWidth && !el.disabled,
    );
    if (e.shiftKey && document.activeElement === all[0]) {
      e.preventDefault();
      all.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === all.at(-1)) {
      e.preventDefault();
      all[0].focus();
    }
  });
  return {
    frame(visible, time) {
      $('album').hidden = !visible;
      if (!visible) return;
      list.forEach((el, i) => {
        const a = time * 0.23 + (i * Math.PI * 2) / list.length,
          z = Math.cos(a);
        const x = Math.sin(a) * Math.min(innerWidth * 0.36, innerHeight * 0.31);
        const y = (innerWidth > innerHeight ? 0.14 : 0.11) * innerHeight * z;
        el.style.transform =
          'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) scale(' + (0.83 + 0.27 * z) + ')';
        el.style.opacity = 0.73 + 0.27 * z;
        el.style.zIndex = Math.round(20 + z * 10);
      });
    },
  };
}
