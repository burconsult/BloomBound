interface Channels {
  kind: 'channels';
  instruction: string;
  source: string;
  destination: string;
  /** Row-major indices on a three-column board, from the west inlet to the east outlet. */
  path: number[];
  turns: number[];
}

interface Echo {
  kind: 'echo';
  instruction: string;
  notes: string[];
  phrase: number[];
}

interface Trail {
  kind: 'trail';
  instruction: string;
  waypoint: string;
  /** Walkable spots relative to the interaction site's origin. */
  stops: [number, number][];
}

export type Fieldwork = Channels | Echo | Trail;

export const fieldwork: Record<string, Fieldwork | undefined> = {
  repair_irrigation: {
    kind: 'channels', instruction: 'Turn the stone channels to lead spring water into the dry basin.',
    source: 'Spring', destination: 'Basin', path: [0, 1, 4, 5], turns: [0, 3, 0, 1],
  },
  plant_lotus_seeds: {
    kind: 'trail', instruction: 'Carry a lotus seed through each glowing planting bed.',
    waypoint: 'Planting bed', stops: [[-3.5, 1.7], [0.7, 4.3], [4.1, 1.4]],
  },
  free_pollinators: {
    kind: 'echo', instruction: 'Hum the hive’s call back to draw the bees out into the open.',
    notes: ['Low', 'Middle', 'High'], phrase: [0, 2, 1],
  },
  clear_ash_beds: {
    kind: 'channels', instruction: 'Turn the buried root channels to carry new growth beneath the ash.',
    source: 'Root', destination: 'Shoot', path: [3, 0, 1, 4, 5], turns: [0, 1, 2, 0, 3],
  },
  ring_wind_chimes: {
    kind: 'echo', instruction: 'Listen to the wind, then strike the meadow chimes in the same order.',
    notes: ['Low', 'Middle', 'High'], phrase: [1, 0, 2, 1],
  },
  guide_foxes_home: {
    kind: 'trail', instruction: 'Light the scent trail to the burrow so the foxes can follow.',
    waypoint: 'Scent mark', stops: [[2.8, 1.9], [6.1, 3.3], [9.4, 5.1]],
  },
  awaken_fungi_lanterns: {
    kind: 'channels', instruction: 'Join the mycelium threads and carry light into the lantern cap.',
    source: 'Spore', destination: 'Lantern', path: [3, 4, 1, 2], turns: [1, 2, 3, 0],
  },
  free_forest_spirit: {
    kind: 'trail', instruction: 'Walk the ring of spirit lights to loosen the roots around the cage.',
    waypoint: 'Spirit light', stops: [[-2.8, -2.1], [-5.5, 1.6], [-1.7, 3.8]],
  },
  listen_to_whisper_tree: {
    kind: 'echo', instruction: 'Echo the four notes hidden in the rustling branches.',
    notes: ['Low', 'Middle', 'High'], phrase: [2, 0, 1, 0],
  },
  restart_windmill: {
    kind: 'channels', instruction: 'Turn the air channels to feed the ridge wind into the mill.',
    source: 'Wind', destination: 'Mill', path: [0, 3, 4, 1, 2, 5], turns: [0, 3, 1, 0, 2, 3],
  },
  mend_rope_route: {
    kind: 'trail', instruction: 'Carry the loose rope around the lit pegs to lash the bridge in place.',
    waypoint: 'Rope peg', stops: [[-1.7, 2.4], [2.2, 2.7], [5.8, 2.1]],
  },
  guide_birds_skyward: {
    kind: 'echo', instruction: 'Answer the lookout bird’s call to send the flock into the updraft.',
    notes: ['Low', 'Middle', 'High'], phrase: [0, 1, 2, 1, 2],
  },
};
