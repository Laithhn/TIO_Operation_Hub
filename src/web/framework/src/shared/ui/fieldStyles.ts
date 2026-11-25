/**
 * The one focus treatment every form field shares (Input, Textarea, and the Select / Combobox /
 * TreeSelect / date-picker triggers), per the Form component design (Components / Light and Dark):
 * the field sits on its surface with no fill, hovering changes nothing, and focus only strengthens
 * its 1px border (`--input-focus`) - no background change, no ring, no glow. Invalid-state colours
 * are added by each field on top of this (attention-high, with its own focus variant so it isn't
 * replaced - states add up, they don't rank).
 */
export const FIELD_INTERACTION_CLASS =
  'border border-input bg-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:border-input-focus'

/** Select-like triggers keep the default border while their popup is open and after a pick (the
 * design's Open state): only keyboard focus strengthens it, so the trigger doesn't stay outlined
 * once a mouse selection returns focus to it. */
export const TRIGGER_INTERACTION_CLASS = `${FIELD_INTERACTION_CLASS} focus:outline-none`
