export const STUDENT_TOUR_STORAGE_KEY = "ceed-student-portal-tour-v1";

export function shouldShowStudentTour(storedValue: string | null) {
  return storedValue !== "seen";
}
