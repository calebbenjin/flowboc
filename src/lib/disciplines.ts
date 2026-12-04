import type { Discipline } from "@/generated/prisma/enums";

// Labels, specialty suggestions and schema.org job titles per discipline.
// Specialties stay free-form strings on Instructor, so these lists are only
// suggestions — changing one never breaks a saved profile.
export const DISCIPLINES: Record<
  Discipline,
  { label: string; jobTitle: string; specialties: string[] }
> = {
  YOGA: {
    label: "Yoga",
    jobTitle: "Yoga Instructor",
    specialties: ["Vinyasa", "Hatha", "Yin", "Ashtanga", "Restorative", "Prenatal"],
  },
  PILATES: {
    label: "Pilates",
    jobTitle: "Pilates Instructor",
    specialties: ["Mat Pilates", "Reformer", "Clinical Pilates", "Prenatal Pilates"],
  },
  BARRE: {
    label: "Barre",
    jobTitle: "Barre Instructor",
    specialties: ["Classic Barre", "Cardio Barre", "Barre Sculpt"],
  },
  FITNESS: {
    label: "Fitness",
    jobTitle: "Fitness Instructor",
    specialties: ["HIIT", "Strength", "Bootcamp", "Personal training", "Mobility"],
  },
  DANCE: {
    label: "Dance",
    jobTitle: "Dance Instructor",
    specialties: ["Afrobeats", "Salsa", "Ballet", "Hip hop", "Dance fitness"],
  },
  OTHER: {
    label: "Something else",
    jobTitle: "Instructor",
    specialties: ["Meditation", "Breathwork", "Martial arts"],
  },
};

export const DISCIPLINE_ORDER = Object.keys(DISCIPLINES) as Discipline[];

// Shown whatever was picked: cross-discipline tags most teachers use.
const SHARED_SPECIALTIES = ["Beginners", "Breathwork"];

export function specialtiesFor(disciplines: Discipline[]): string[] {
  return [
    ...new Set([...disciplines.flatMap((d) => DISCIPLINES[d].specialties), ...SHARED_SPECIALTIES]),
  ];
}

// One discipline gets its own title ("Pilates Instructor"); a mix, or only
// OTHER, falls back to the neutral "Instructor".
export function jobTitleFor(disciplines: Discipline[]): string {
  return disciplines.length === 1 ? DISCIPLINES[disciplines[0]!].jobTitle : "Instructor";
}

// "Pilates classes", for page titles and descriptions. A mix, or OTHER,
// reads as just "classes" rather than guessing.
export function classesLabel(disciplines: Discipline[]): string {
  const only = disciplines.length === 1 ? disciplines[0] : undefined;
  return only && only !== "OTHER" ? `${DISCIPLINES[only].label} classes` : "Classes";
}
