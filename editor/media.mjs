// Makes an uploaded file web weight, with the same settings as optimise.mjs.
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';

const exec = (cmd, args) => new Promise((ok, no) => execFile(cmd, args, { windowsHide: true, maxBuffer: 1 << 24 },
  (e, out, err) => e ? no(new Error(e.code === 'ENOENT' ? cmd + ' is not installed' : (String(err).trim().split('\n').pop() || e.message))) : ok(String(out))));

export async function poster(video, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  // a second in, so it isn't a fade-up from black; the first frame if the clip is shorter
  for (const at of ['1', '0']) {
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-ss', at, '-i', video, '-frames:v', '1', '-vf', "scale='min(1400,iw)':-2", '-q:v', '4', '-y', dest]);
    if (fs.existsSync(dest)) return;
  }
  throw new Error('could not take a still from the video');
}

// src: the raw upload. stem: final path without extension. Returns { file, kind, w, h }
export async function prepare(src, ext, stem, keepGif) {
  const video = ['mp4', 'mov', 'webm', 'm4v'].includes(ext) || (ext === 'gif' && !keepGif && fs.statSync(src).size > 1024 * 1024);
  if (video) {
    const out = stem + '.mp4';
    try {
      await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', src,
        '-vf', "scale='if(gt(iw,ih),min(1280,iw),min(720,iw))':-2", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', '-y', out]);
      const [w, h] = (await exec('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', out])).trim().split(',').map(Number);
      await poster(out, path.join(path.dirname(out), 'posters', path.basename(stem) + '.jpg'));
      return { file: path.basename(out), kind: 'video', w, h };
    } catch (e) { fs.rmSync(out, { force: true }); throw e; }
  }
  const out = stem + '.' + ext, sharp = (await import('sharp')).default;
  const input = fs.readFileSync(src), meta = await sharp(input, { failOn: 'none' }).metadata();
  if (ext === 'gif') fs.writeFileSync(out, input);
  else {
    let s = sharp(input, { failOn: 'none' }).rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true });
    s = ext === 'png' ? s.png({ compressionLevel: 9, palette: input.length > 900 * 1024 }) : ext === 'webp' ? s.webp({ quality: 84 }) : s.jpeg({ quality: 84, mozjpeg: true });
    const big = Math.max(meta.width, meta.height) > 1800, buf = await s.toBuffer();
    fs.writeFileSync(out, big || meta.orientation > 1 || buf.length < input.length ? buf : input);
  }
  const m = await sharp(fs.readFileSync(out)).metadata();
  return { file: path.basename(out), kind: 'img', w: m.width, h: m.pageHeight || m.height };
}
