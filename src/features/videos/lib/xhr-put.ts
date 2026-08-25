export interface XhrPutHandle {
  promise: Promise<void>;
  abort: () => void;
}

/**
 * PUT do binário direto para a URL pré-assinada — fora do contrato da API.
 * `fetch` não expõe progresso de upload; por isso XHR (ver docs/specs/video-library-ux.md §3).
 */
export function xhrPut(
  url: string,
  file: File,
  contentType: string,
  onProgress: (loadedBytes: number, totalBytes: number) => void,
): XhrPutHandle {
  const xhr = new XMLHttpRequest();

  const promise = new Promise<void>((resolve, reject) => {
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded, event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`upload_failed_${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("network"));
    xhr.onabort = () => reject(new Error("aborted"));
    xhr.send(file);
  });

  return { promise, abort: () => xhr.abort() };
}
