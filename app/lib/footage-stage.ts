/* THROUGH THE VIEWFINDER — which cameras open on a stage, and each one's place (components/film/FootageStage.tsx). */
/** The cameras that open on a stage (the More-horror cards: iPhone, Camcorder, House camera, Doorbell, Creepy VHS,
 *  Horror POV). The body cam and the bare camera keep the page as it was. */
export const STAGE_LOOKS = ["phone", "camcorder", "house", "doorbell", "vhs", "pov"] as const;
export type StageLook = (typeof STAGE_LOOKS)[number];
export const stageLookOf = (camera: string, door: boolean): StageLook | null => {
  const k = door && camera === "house" ? "doorbell" : camera;
  return (STAGE_LOOKS as readonly string[]).includes(k) ? (k as StageLook) : null;
};

/** Each camera's place. REUSED: frames of earlier films, their overlays cropped off (house — the upstairs hall in night
 *  vision; doorbell — the porch; vhs — the bedroom on tape; camcorder — the hallway and stairs; pov hospital — the old
 *  corridor). DRAWN for the stage: the phone's hallway and the POV's other five places. */
export const STAGE_BACKDROP: Readonly<Record<Exclude<StageLook, "pov">, string>> = {
  phone: "/landing/ff-stage-phone.jpg",
  camcorder: "/landing/ff-stage-camcorder.jpg",
  house: "/landing/ff-stage-house.jpg",
  doorbell: "/landing/ff-stage-doorbell.jpg",
  vhs: "/landing/ff-stage-vhs.jpg",
};
/** The POV's places (horror-pov.ts → POV_PLACES keys): the backdrop changes when one is tapped. */
export const POV_BACKDROP: Readonly<Record<string, string>> = {
  house: "/landing/ff-stage-pov-house.jpg",
  basement: "/landing/ff-stage-pov-basement.jpg",
  woods: "/landing/ff-stage-pov-woods.jpg",
  hospital: "/landing/ff-stage-pov-hospital.jpg",
  school: "/landing/ff-stage-pov-school.jpg",
  garage: "/landing/ff-stage-pov-garage.jpg",
};
/** A HAND-HELD CAMERA'S WHERE (2026-12-13 — the owner asked for a live preview on every choice): the phone's, the
 *  camcorder's and the tape's place when one is picked — the POV's six places as a hand-held camera stands in them,
 *  drawn for the stage (empty, night, the camera's own small lamp). Anywhere: the camera's own backdrop. */
export const HAND_WHERE_BACKDROP: Readonly<Record<string, string>> = {
  house: "/landing/ff-stage-hand-house.jpg",
  basement: "/landing/ff-stage-hand-basement.jpg",
  woods: "/landing/ff-stage-hand-woods.jpg",
  hospital: "/landing/ff-stage-hand-hospital.jpg",
  school: "/landing/ff-stage-hand-school.jpg",
  garage: "/landing/ff-stage-hand-garage.jpg",
};
/** The plate a hand camera's Where shows — null for Anywhere, a fixed camera or the POV (they keep their own). */
export const handWherePlate = (look: StageLook | null, where: string): string | null =>
  look === "phone" || look === "camcorder" || look === "vhs" ? HAND_WHERE_BACKDROP[where] || null : null;
export const stageBackdrop = (look: StageLook, povAt?: string): string =>
  look === "pov" ? POV_BACKDROP[povAt || ""] || POV_BACKDROP.house : STAGE_BACKDROP[look];


/* ---- THE OPTIONS, LIVE ON THE STAGE (2026-12-13 — footage-options.ts) ---- */
/** What the stage shows of the options picked (components/film/FootageStage.tsx). */
export type StageOpts = {
  tod?: "day" | "evening" | "night";
  phone?: "apple" | "android";
  orient?: "upright" | "horizontal";
  view?: "screen" | "hand";
  tone?: string;
  shape?: "wide" | "square";
  camLook?: "tape" | "digital";
  /** the VHS tape's year (its date on the screen) and wear */
  tapeYear?: number;
  tapeWear?: "worn" | "chewed";
  cams?: ReadonlyArray<{ room: string; name: string }>;
  seconds?: number;
  scary?: number;
  /** THE JUMPSCARE switched on (scare-dial.ts) — the viewfinder shows it, still */
  jump?: boolean;
};
/** A fixed camera's place BY DAY and AT DUSK: the same porch and the same upstairs hall in colour — drawn from the
 *  night-vision frames themselves (the grey picture graded would be a fake day). Night: the night-vision frame. */
export const STAGE_TOD_PLATE: Readonly<Partial<Record<StageLook, Readonly<Record<"day" | "evening", string>>>>> = {
  house: { day: "/landing/ff-stage-house-day.jpg", evening: "/landing/ff-stage-house-evening.jpg" },
  doorbell: { day: "/landing/ff-stage-doorbell-day.jpg", evening: "/landing/ff-stage-doorbell-evening.jpg" },
};
export const stagePlate = (look: StageLook, tod: string | undefined, povAt?: string): string =>
  (tod === "day" || tod === "evening" ? STAGE_TOD_PLATE[look]?.[tod] : undefined) || stageBackdrop(look, povAt);
/** The hand holding the phone, small enough for the stage (public/overlays/phone-hand-<tone>.png, made smaller). */
export const HAND_TONE_PLATE: Readonly<Record<string, string>> = {
  light: "/landing/ff-hand-light.webp", tan: "/landing/ff-hand-tan.webp", brown: "/landing/ff-hand-brown.webp", deep: "/landing/ff-hand-deep.webp",
};
