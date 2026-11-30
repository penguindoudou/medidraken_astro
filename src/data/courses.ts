import coursesData from './courses.json';

export type Course = {
  title: string;
  /** "Helgkurs" eller "Veckokurs". */
  format: string;
  location: string;
  date: string;
  times: string;
  /** YYYY-MM-DD */
  lastDate: string;
};

export const coursesQigong: Course[] = coursesData.qigong;
export const coursesTaiChi: Course[] = coursesData.taichi;

export function coursesNotEnded(courses: Course[], format?: string): Course[] {
  const today = new Date().setHours(0, 0, 0, 0);
  return courses.filter(
    (course) =>
      new Date(course.lastDate).getTime() >= today &&
      (!format || course.format.toLowerCase() === format.toLowerCase()),
  );
}
