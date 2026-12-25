import { TUTORIAL_LESSONS } from '../data/tutorial.js';

export class LessonList {
  static for(classId) {
    const fits = ({ without }) => !without?.includes(classId);
    return TUTORIAL_LESSONS.filter(fits).map((lesson, index) => ({ ...lesson, number: index + 1, steps: lesson.steps.filter(fits) }));
  }
}
