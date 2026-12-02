import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';
import { GUIDE_PALETTES, type GroveGuideId } from './GroveGuidePortraits';

/** Place a stitched botanical or cartographic motif along a curved garment. */
function spray(body: GroveFigureSculpt, at: Point, length: number, color: string, mirrored = 1) {
  const [x, y, z] = at;
  const pos = (u: number, v: number, d = 0): Point => [x + u * length * mirrored, y + v * length, z + d];
  body.stroke([pos(0, 0), pos(-0.02, 0.32), pos(0.14, 0.7), pos(0.1, 1)], length * 0.019, color);
  for (const [u, v, dir] of [[0, 0.23, -1], [0.06, 0.47, 1], [0.12, 0.68, -1]]) {
    body.fabric([[pos(u, v), pos(u + 0.014, v)],
      [pos(u + dir * 0.08, v + 0.09, 0.002), pos(u + dir * 0.18, v + 0.135)],
      [pos(u + dir * 0.22, v + 0.23), pos(u + dir * 0.224, v + 0.23)]], color);
  }
}

export function addGuideNeedlework(id: GroveGuideId, body: GroveFigureSculpt, boots: GroveFigureSculpt) {
  const { pale, trim } = GUIDE_PALETTES[id];
  for (const side of [-1, 1]) {
    const x = side * 0.086, z = side * 0.014;
    // The welt and crossed laces carry the shape of the toe through to the boot shaft.
    boots.stroke([[x - 0.048, 0.088, z + 0.102], [x, 0.082, z + 0.141], [x + 0.048, 0.088, z + 0.102]], 0.0034, '#997457');
    for (let i = 0; i < 3; i++) {
      const y = 0.116 + i * 0.027, toe = 0.09 - i * 0.011;
      for (const dir of [-1, 1]) boots.stroke([[x + dir * 0.033, y, z + toe], [x, y + 0.013, z + toe + 0.003],
        [x - dir * 0.028, y + 0.022, z + toe - 0.008]], 0.0028, '#bc956f');
    }
  }
  if (id === 'juniper') {
    body.shell([[1.251,0.133,0.114],[1.27,0.139,0.114],[1.293,0.107,0.098],[1.309,0.087,0.082]],'#c37964',[0,0,0],0.05);
    body.fabric([[[0.003,1.274,0.123],[0.082,1.283,0.091]],[[-0.011,1.222,0.157],[0.066,1.226,0.142]],
      [[0.02,1.168,0.159],[0.031,1.178,0.155]]],'#c47e68');
    for (const side of [-1, 1]) {
      spray(body, [side * 0.095, 0.548, 0.173], 0.115, '#a57764', side);
      body.stroke([[side * 0.078, 1.157, 0.125], [side * 0.045, 1.158, 0.148], [0, 1.157, 0.155]], 0.004, '#d29c79');
    }
    body.stroke([[-0.065,0.874,0.15],[-0.013,0.869,0.154],[0.065,0.875,0.15]],0.004,'#d8ac84');
  } else if (id === 'mira') {
    for (const side of [-1, 1]) {
      spray(body, [side * 0.084, 0.397, 0.175], 0.143, '#ba98aa', side);
      body.oval([side * 0.113, 1.214, 0.117], [0.012, 0.013, 0.006], pale);
    }
  } else if (id === 'sable') {
    for (const side of [-1, 1]) {
      spray(body, [side * 0.088, 0.453, 0.136], 0.14, '#917958', side);
      body.stroke([[side * 0.052,1.245,0.143],[side * 0.112,1.223,0.126],[side * 0.164,1.19,0.095]],0.0055,trim);
    }
  } else if (id === 'rowan') {
    for (const side of [-1, 1]) {
      body.stroke([[side * 0.141,1.224,0.11],[side * 0.12,1.182,0.136],[side * 0.078,1.167,0.151]], 0.005, '#9f9c77');
    }
    body.panel([[1.022,0.035,0.123,0.118],[1.081,0.041,0.133,0.126]], '#617965', [0.074,0,0]);
    body.oval([0.072,1.073,0.139],[0.009,0.007,0.005],trim);
  } else if (id === 'ferrin') {
    for (let line = 0; line < 3; line++) {
      const y = 0.606 + line * 0.023;
      body.stroke([[-0.109,y,0.125],[-0.072,y + 0.013,0.148],[-0.032,y,0.158],[0.025,y + 0.012,0.16],[0.079,y,0.144],[0.109,y + 0.008,0.125]],0.0035, '#a3bdae');
    }
  } else if (id === 'tavi') {
    body.stroke([[0.065,1.079,0.139],[0.095,1.066,0.134],[0.137,1.094,0.118]],0.006, '#ebc582');
    body.stroke([[0.069,1.058,0.136],[0.096,1.046,0.131],[0.134,1.07,0.118]],0.004, '#cb9e65');
  } else if (id === 'lumen') {
    for (const side of [-1, 1]) spray(body,[side * 0.084,0.485,0.171],0.177,'#8ca387',side);
  }
}
