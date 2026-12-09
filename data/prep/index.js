// prep/index.js: interview-prep tracks. Each track is one company or field: an overview (role, facts with
// sources, self-introduction, STAR stories, questions to ask, checklist, study plan) and subtopics in the
// same format as data/*.js. To add a track: create data/prep/<id>.js like amat.js, import it here, add it to
// sw.js, and run the tests (tests/prep-cases.mjs checks the structure and every worked example).
import amat from './amat.js';
import iai from './iai.js';

export const tracks = [amat, iai];
