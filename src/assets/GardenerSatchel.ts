import { Group, MeshStandardMaterial } from 'three';
import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';

/** A field bag with an articulated spray of pressed flowers; its pivot is the top of its sling. */
export function createBotanistSatchel(material: MeshStandardMaterial) {
  const leather = new GroveFigureSculpt();
  leather.shell([[-0.166, 0.098, 0.057], [-0.147, 0.122, 0.079], [-0.103, 0.138, 0.085], [0.056, 0.145, 0.078], [0.115, 0.127, 0.061]], '#6e4834', [0, 0, 0], 0.025, 28);
  leather.shell([[0.085, 0.136, 0.071], [0.116, 0.135, 0.072], [0.131, 0.122, 0.065]], '#a4754c');
  leather.shell([[0.126, 0.117, 0.059], [0.132, 0.117, 0.059]], '#40392b');
  // The flap and its bound piping bulge around the book of pressed plants.
  leather.fabric([
    [[-0.116, 0.121, -0.025], [-0.059, 0.126, -0.065], [0, 0.127, -0.074], [0.055, 0.13, -0.07], [0.09, 0.123, -0.056]],
    [[-0.121, 0.07, -0.067], [-0.069, 0.07, -0.091], [0.005, 0.069, -0.096], [0.056, 0.073, -0.09], [0.094, 0.074, -0.076]],
    [[-0.105, 0.016, -0.078], [-0.061, -0.005, -0.094], [-0.009, -0.017, -0.098], [0.051, -0.01, -0.095], [0.09, 0.015, -0.081]],
  ], '#926145');
  leather.stroke([[-0.105, 0.015, -0.08], [-0.061, -0.007, -0.095], [-0.009, -0.018, -0.1], [0.051, -0.012, -0.097], [0.09, 0.012, -0.083]], 0.0034, '#b5895a');
  leather.fabric([[[-0.036, 0.028, -0.098], [-0.004, 0.03, -0.102]], [[-0.036, -0.018, -0.103], [-0.006, -0.017, -0.106]], [[-0.033, -0.08, -0.095], [-0.012, -0.085, -0.097]]], '#724834');
  leather.stroke([[-0.039, -0.036, -0.105], [-0.037, -0.021, -0.109], [-0.019, -0.018, -0.11], [-0.002, -0.022, -0.108], [-0.002, -0.044, -0.105], [-0.021, -0.047, -0.106], [-0.039, -0.04, -0.105]], 0.0038, '#c39b59');
  // Narrow cylindrical specimen pocket on the far side.
  leather.shell([[-0.111, 0.031, 0.041], [-0.076, 0.047, 0.047], [0.06, 0.041, 0.044], [0.073, 0.043, 0.044]], '#8c5b3a', [0.122, -0.004, -0.012]);
  leather.stroke([[0.117, 0.042, -0.051], [0.145, 0.034, -0.051], [0.163, 0.044, -0.033]], 0.005, '#bc925d');
  leather.stroke([[-0.088, -0.143, -0.05], [-0.03, -0.157, -0.073], [0.05, -0.153, -0.072], [0.108, -0.132, -0.044]], 0.004, '#9e704d');
  const body = leather.finish('Oiled leather specimen satchel', material);
  const posy = new GroveFigureSculpt();
  const blossoms: [number, number, number, number][] = [
    [-0.105, 0.197, -0.05, 0.014], [-0.077, 0.246, -0.033, 0.023], [-0.057, 0.207, -0.084, 0.018],
    [-0.021, 0.231, -0.047, 0.017], [0.014, 0.203, -0.085, 0.023], [0.029, 0.264, -0.015, 0.02],
    [0.065, 0.228, -0.058, 0.018], [0.094, 0.197, -0.04, 0.013], [0.123, 0.241, -0.026, 0.014],
  ];
  for (const [i, [x, y, z, r]] of blossoms.entries()) {
    const start: Point = [x * 0.48, 0.108, z * 0.43];
    posy.stroke([start, [x * 0.75, y - 0.048, z + 0.015], [x, y, z]], 0.0028, '#596846');
    posy.oval([x * 0.76, y - 0.043, z + 0.006], [0.011, 0.026, 0.0035], i % 2 ? '#7f8c59' : '#61794d', [0.3, 0.15, i % 2 ? 0.86 : -0.71]);
    for (let petal = 0; petal < 6; petal++) {
      const a = i * 0.51 + petal * Math.PI / 3;
      posy.oval([x + Math.sin(a) * r * 0.48, y + Math.cos(a) * r * 0.45, z + Math.cos(a) * r * 0.21],
        [r * 0.26, r * 0.54, r * 0.15], i % 3 ? '#eee2be' : '#fff4d9', [0.32, 0.05, -a]);
    }
    posy.oval([x, y, z - 0.002], [r * 0.27, r * 0.25, r * 0.17], '#e8ae4d');
  }
  const bouquet = posy.finish('Satchel oxeye daisies', material);
  const bag = new Group();
  bag.name = 'Botanist field bag';
  bag.position.set(0.104, -0.016, -0.229);
  bag.add(body, bouquet);
  return {
    bag,
    animate(elapsed: number, movement: number, stride: number) {
      bag.rotation.set(-0.032 + stride * movement * 0.075, 0.17 + stride * movement * 0.052,
        0.055 - stride * movement * 0.094);
      bouquet.rotation.z = 0.017 * Math.sin(elapsed * 2.5) + stride * movement * 0.058;
    },
  };
}
