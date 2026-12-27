import { KATANA_BOOK } from './katana/book.js';
import { REAPER_BOOK } from './reaper/book.js';

const BOOKS = { katana: KATANA_BOOK, scythe: REAPER_BOOK };

export const bookOf = (classId) => BOOKS[classId] ?? KATANA_BOOK;
