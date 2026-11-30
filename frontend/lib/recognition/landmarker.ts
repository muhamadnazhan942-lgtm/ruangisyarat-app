import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

let landmarker: HandLandmarker | null = null;
let loadingPromise: Promise<HandLandmarker> | null = null;

async function createWithDelegate(fileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>, delegate: "GPU" | "CPU") {
  return HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: "/model/hand_landmarker.task", delegate },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
}

export async function getLandmarker(): Promise<HandLandmarker> {
  if (landmarker) return landmarker;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const fileset = await FilesetResolver.forVisionTasks("/wasm");
    try {
      landmarker = await createWithDelegate(fileset, "GPU");
    } catch {
      landmarker = await createWithDelegate(fileset, "CPU");
    }
    return landmarker;
  })().finally(() => {
    loadingPromise = null;
  });

  return loadingPromise;
}
