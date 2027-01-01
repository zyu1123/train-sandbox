import { type ReactNode, useRef } from 'react';
import type { OwnWords } from '../../core/own/model';
import { USEFUL, takeFiles } from './drop';

/** A button to choose the files of a model with. */
export function Files({ className, what, title, children }: { className: string; what?: OwnWords['what']; title?: string; children: ReactNode }) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <button className={className} onClick={() => picker.current?.click()} title={title}>
        {children}
      </button>
      <input
        ref={picker}
        type="file"
        accept={USEFUL.join()}
        multiple
        hidden
        onChange={(e) => {
          void takeFiles([...(e.currentTarget.files ?? [])], what);
          e.currentTarget.value = ''; // or the same file could not be picked again
        }}
      />
    </>
  );
}
