import { fileNameOf } from '../core/save';

/** Hand something to the browser as a file, which asks where to put it. */
export const saveAs = (name: string, type: string, what: BlobPart): void => saveBlob(name, new Blob([what], { type }));

/** The same for what is one already. */
export function saveBlob(name: string, content: Blob): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileNameOf(name);
  link.click();
  // by then it has been read, however long somebody looks for a folder
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
