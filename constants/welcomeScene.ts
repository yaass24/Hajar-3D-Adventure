export const WELCOME_ART_RATIO = 804 / 1748;

export const WELCOME_CAMERA = {
  position: [-1.2, 9.2, 33] as [number, number, number],
  target: [-1.2, -1, -3] as [number, number, number],
  fov: 52,
  near: 0.1,
  far: 140,
};

export const WELCOME_ACTOR_CAMERA_TARGET = WELCOME_CAMERA.target;

export const WELCOME_ACTORS = {
  boy: {
    position: [-2.9, 0, 11] as [number, number, number],
    scale: 3.0,
  },
  nakhool: {
    position: [0.9, 0, 11.4] as [number, number, number],
    scale: 4.0,
  },
};
