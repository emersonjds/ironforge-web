import { HttpResponse, http } from "msw";
import {
  CreateMeasurementInputSchema,
  CreatePhotoUploadInputSchema,
  type Measurement,
  type ProgressPhoto,
  UpdateMeasurementInputSchema,
} from "@/entities/measurement";
import { API_BASE } from "@/shared/lib/api/client";

const COACH_ID = "coach-1";
const ATHLETE_WITH_HISTORY = "ath_1";

/** O aluno suspenso ou de outro personal: a API responde 404, nunca 403. */
const ATHLETE_OUT_OF_REACH = "ath_outsider";

function errorBody(code: string, message: string) {
  return { error: { code, message, details: {} } };
}

function emptyMeasurement(over: Partial<Measurement> = {}): Measurement {
  return {
    id: "m1",
    athleteId: ATHLETE_WITH_HISTORY,
    recordedBy: COACH_ID,
    measuredAt: "2026-08-01T07:00:00.000Z",
    weightKg: null,
    bodyFatPercent: null,
    chestCm: null,
    waistCm: null,
    hipCm: null,
    rightArmCm: null,
    leftArmCm: null,
    rightThighCm: null,
    leftThighCm: null,
    calfCm: null,
    notes: null,
    version: 1,
    createdAt: "2026-08-01T07:00:00.000Z",
    updatedAt: "2026-08-01T07:00:00.000Z",
    ...over,
  };
}

function seedMeasurements(): Measurement[] {
  return [
    emptyMeasurement({
      id: "m2",
      measuredAt: "2026-08-22T07:00:00.000Z",
      weightKg: 83.2,
      bodyFatPercent: 16.2,
      waistCm: 85,
      rightArmCm: 37.3,
      createdAt: "2026-08-22T07:00:00.000Z",
      updatedAt: "2026-08-22T07:00:00.000Z",
    }),
    emptyMeasurement({
      id: "m1",
      measuredAt: "2026-08-01T07:00:00.000Z",
      weightKg: 82,
      bodyFatPercent: 16,
      waistCm: 83.7,
      rightArmCm: 36.9,
      notes: "Avaliação inicial.",
    }),
  ];
}

function seedPhotos(): ProgressPhoto[] {
  return [
    {
      id: "p1",
      athleteId: ATHLETE_WITH_HISTORY,
      measurementId: "m2",
      angle: "front",
      status: "ready",
      takenAt: "2026-08-22T07:00:00.000Z",
      url: "https://storage.local/signed/p1.jpg",
      createdAt: "2026-08-22T07:00:00.000Z",
    },
    {
      id: "p2",
      athleteId: ATHLETE_WITH_HISTORY,
      measurementId: "m2",
      angle: "back",
      status: "pending",
      takenAt: "2026-08-22T07:00:00.000Z",
      url: null,
      createdAt: "2026-08-22T07:00:00.000Z",
    },
  ];
}

let measurements = seedMeasurements();
let photos = seedPhotos();
let nextId = 3;

export function resetMeasurements(): void {
  measurements = seedMeasurements();
  photos = seedPhotos();
  nextId = 3;
}

/** Deixa um aluno sem medida nenhuma — o estado vazio é o caso comum. */
export function clearMeasurements(): void {
  measurements = [];
  photos = [];
}

const notFound = () =>
  HttpResponse.json(errorBody("ATHLETE_NOT_FOUND", "Athlete not found."), {
    status: 404,
  });

export const measurementHandlers = [
  http.get(`${API_BASE}/athletes/:id/measurements`, ({ params }) => {
    if (params.id === ATHLETE_OUT_OF_REACH) return notFound();

    return HttpResponse.json(measurements);
  }),

  http.post(
    `${API_BASE}/athletes/:id/measurements`,
    async ({ params, request }) => {
      if (params.id === ATHLETE_OUT_OF_REACH) return notFound();

      const parsed = CreateMeasurementInputSchema.safeParse(
        await request.json(),
      );

      if (!parsed.success) {
        return HttpResponse.json(
          errorBody("VALIDATION_ERROR", "Request payload is invalid."),
          {
            status: 422,
          },
        );
      }

      const now = new Date().toISOString();
      const created = emptyMeasurement({
        ...parsed.data,
        id: `m${nextId++}`,
        athleteId: String(params.id),
        createdAt: now,
        updatedAt: now,
      });
      measurements = [created, ...measurements];

      return HttpResponse.json(created, { status: 201 });
    },
  ),

  http.patch(`${API_BASE}/measurements/:id`, async ({ params, request }) => {
    const index = measurements.findIndex((item) => item.id === params.id);

    if (index === -1) {
      return HttpResponse.json(
        errorBody("MEASUREMENT_NOT_FOUND", "Measurement not found."),
        {
          status: 404,
        },
      );
    }

    const parsed = UpdateMeasurementInputSchema.safeParse(await request.json());

    if (!parsed.success) {
      return HttpResponse.json(
        errorBody("VALIDATION_ERROR", "Request payload is invalid."),
        {
          status: 422,
        },
      );
    }

    const updated = {
      ...measurements[index]!,
      ...parsed.data,
      version: measurements[index]!.version + 1,
    };
    measurements = measurements.map((item) =>
      item.id === params.id ? updated : item,
    );

    return HttpResponse.json(updated);
  }),

  http.delete(`${API_BASE}/measurements/:id`, ({ params }) => {
    const exists = measurements.some((item) => item.id === params.id);

    if (!exists) {
      return HttpResponse.json(
        errorBody("MEASUREMENT_NOT_FOUND", "Measurement not found."),
        {
          status: 404,
        },
      );
    }

    measurements = measurements.filter((item) => item.id !== params.id);
    photos = photos.filter((item) => item.measurementId !== params.id);

    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE}/measurements/:id/photos`, ({ params }) => {
    const exists = measurements.some((item) => item.id === params.id);

    if (!exists) {
      return HttpResponse.json(
        errorBody("MEASUREMENT_NOT_FOUND", "Measurement not found."),
        {
          status: 404,
        },
      );
    }

    return HttpResponse.json(
      photos.filter((item) => item.measurementId === params.id),
    );
  }),

  http.post(
    `${API_BASE}/measurements/:id/photos/uploads`,
    async ({ params, request }) => {
      const parsed = CreatePhotoUploadInputSchema.safeParse(
        await request.json(),
      );

      if (!parsed.success) {
        return HttpResponse.json(
          errorBody("VALIDATION_ERROR", "Request payload is invalid."),
          {
            status: 422,
          },
        );
      }

      const photoId = `p${nextId++}`;
      photos = [
        ...photos,
        {
          id: photoId,
          athleteId: ATHLETE_WITH_HISTORY,
          measurementId: String(params.id),
          angle: parsed.data.angle,
          status: "pending",
          takenAt: parsed.data.takenAt,
          url: null,
          createdAt: new Date().toISOString(),
        },
      ];

      return HttpResponse.json(
        {
          photoId,
          uploadUrl: `https://storage.local/upload/${photoId}`,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        },
        { status: 201 },
      );
    },
  ),

  http.put(
    "https://storage.local/upload/:id",
    () => new HttpResponse(null, { status: 200 }),
  ),

  http.post(`${API_BASE}/photos/:id/complete`, ({ params }) => {
    const photo = photos.find((item) => item.id === params.id);

    if (!photo) {
      return HttpResponse.json(
        errorBody("PHOTO_NOT_FOUND", "Photo not found."),
        { status: 404 },
      );
    }

    const ready: ProgressPhoto = {
      ...photo,
      status: "ready",
      url: `https://storage.local/signed/${photo.id}.jpg`,
    };
    photos = photos.map((item) => (item.id === params.id ? ready : item));

    return HttpResponse.json(ready);
  }),
];
