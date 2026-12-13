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
export const stageBackdrop = (look: StageLook, povAt?: string): string =>
  look === "pov" ? POV_BACKDROP[povAt || ""] || POV_BACKDROP.house : STAGE_BACKDROP[look];

