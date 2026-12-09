import { ApiRequestError, type ApiFetchOptions } from "@/lib/api-client";
import { env } from "@/lib/env";

export function withUploadProgress(report: (percent: number) => void) {
  return function upload<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", env.apiBaseUrl + path);
      xhr.timeout = options.timeoutMs ?? 60000;
      new Headers(options.headers).forEach((value, name) => xhr.setRequestHeader(name, value));
      xhr.responseType = "json";
      xhr.upload.onprogress = event => {
        if (event.lengthComputable && event.total) report(Math.round(100 * event.loaded / event.total));
      };
      xhr.onerror = () => reject(new ApiRequestError("Unable to reach FollowTrace API.", { isNetworkError: true }));
      xhr.ontimeout = () => reject(new ApiRequestError("Processing timed out.", { isTimeout: true }));
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300 && xhr.response) resolve(xhr.response as T);
        else reject(new ApiRequestError(xhr.response?.error?.message ?? "Export processing failed.", { statusCode: xhr.status }));
      };
      xhr.send(options.body as Blob | string);
    });
  };
}
