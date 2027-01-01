import { fileNameOf } from '../core/save';

/** Hand something to the browser as a file, which asks where to put it. */
export function saveAs(name: string, type: string, what: BlobPart): void {
  const url = URL.createObjectURL(new Blob([what], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileNameOf(name);
  link.click();
  // by then it has been read, however long somebody looks for a folder
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
