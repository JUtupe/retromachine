/** Clicks from a keyboard; the gestures take care of the pointer. */
export const isKeyboardClick = ({ detail }: { detail: number }) => detail === 0;
