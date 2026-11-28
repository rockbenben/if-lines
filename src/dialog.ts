export const dialogLightDismiss = { closedby: 'any' } as const;

/**
 * Fallback light-dismiss for modal `<dialog>` elements in browsers lacking `closedby`.
 */
export function attachDialogLightDismiss(dialog: HTMLDialogElement): () => void {
  if ('closedBy' in HTMLDialogElement.prototype) return () => {};

  const outside = (event: PointerEvent) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left
      || event.clientX > rect.right
      || event.clientY < rect.top
      || event.clientY > rect.bottom
    );
  };

  let pressedOutside = false;
  const onPointerDown = (event: PointerEvent) => {
    pressedOutside = event.isPrimary && outside(event);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (pressedOutside && event.isPrimary && outside(event) && dialog.open) {
      dialog.close();
    }
    pressedOutside = false;
  };

  dialog.addEventListener('pointerdown', onPointerDown);
  dialog.addEventListener('pointerup', onPointerUp);
  return () => {
    dialog.removeEventListener('pointerdown', onPointerDown);
    dialog.removeEventListener('pointerup', onPointerUp);
  };
}
