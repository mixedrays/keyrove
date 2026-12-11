import {
  KEYROVE_ATTR_END_KEY,
  KEYROVE_ATTR_END_ROW_KEY,
  KEYROVE_ATTR_ENTER_KEY,
  KEYROVE_ATTR_EXIT_KEY,
  KEYROVE_ATTR_HOME_KEY,
  KEYROVE_ATTR_HOME_ROW_KEY,
  KEYROVE_ATTR_NEXT_KEY,
  KEYROVE_ATTR_NEXT_ROW_KEY,
  KEYROVE_ATTR_PAGE_DOWN_KEY,
  KEYROVE_ATTR_PAGE_UP_KEY,
  KEYROVE_ATTR_PREV_KEY,
  KEYROVE_ATTR_PREV_ROW_KEY,
} from './attributes.js';
import type { GroupOptions, KeyAttributeName } from './types.js';

/** The same move-to-attribute spelling for readers and builders. */
export const keyAttributes = {
  next: KEYROVE_ATTR_NEXT_KEY,
  prev: KEYROVE_ATTR_PREV_KEY,
  nextRow: KEYROVE_ATTR_NEXT_ROW_KEY,
  prevRow: KEYROVE_ATTR_PREV_ROW_KEY,
  home: KEYROVE_ATTR_HOME_KEY,
  end: KEYROVE_ATTR_END_KEY,
  homeRow: KEYROVE_ATTR_HOME_ROW_KEY,
  endRow: KEYROVE_ATTR_END_ROW_KEY,
  pageUp: KEYROVE_ATTR_PAGE_UP_KEY,
  pageDown: KEYROVE_ATTR_PAGE_DOWN_KEY,
  exit: KEYROVE_ATTR_EXIT_KEY,
  enter: KEYROVE_ATTR_ENTER_KEY,
} satisfies Record<keyof NonNullable<GroupOptions['keys']>, KeyAttributeName>;
