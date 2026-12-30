import { KATANA_BOOK } from './katana/book.js';
import { REAPER_BOOK } from './reaper/book.js';
import { DAGGER_BOOK } from './dagger/book.js';

const BOOKS = { katana: KATANA_BOOK, scythe: REAPER_BOOK, dagger: DAGGER_BOOK };

export const bookOf = (classId) => BOOKS[classId] ?? KATANA_BOOK;
