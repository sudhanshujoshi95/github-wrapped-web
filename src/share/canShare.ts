/** Whether this browser can hand an image file to the system share sheet (phones, mostly). */
export function canShareImages() {
  try {
    const probe = new File([new Blob()], 'x.png', { type: 'image/png' });
    return Boolean(navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
}
