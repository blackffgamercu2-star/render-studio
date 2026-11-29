// TEMP probe: camera path through the tunnels key2 dolly.
import {camAt} from '../../engine/camera/camera';
for (let f = 1170; f <= 1210; f += 3) {
  const cam = camAt(f / 30);
  console.log('realf', f, 'key', cam.key, 'pos', [cam.p.x, cam.p.y, cam.p.z].map((n) => n.toFixed(2)).join(','));
}
