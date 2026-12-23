import * as humps from 'humps';

export class StatusError extends Error {
  status?: number;

  constructor(message = 'Error', s?: number) {
    super(message);
    this.status = s;
  }
}

export enum Method {
  Get = 'get',
  Post = 'post',
  Put = 'put',
  Patch = 'PATCH', // Unlike the others, fetch does not convert this to upper case
  Delete = 'delete',
}

interface ErrorBody {
  message: string;
}

export const camelize = <T>(obj: Object | Object[]) =>
  humps.camelizeKeys<Object, T>(obj, {
    separator: '_',
  });

export const snakeCase = <T>(obj: Object | Object[]): T =>
  humps.decamelizeKeys(obj, {
    split: /(?=[A-Z])/,
  });

export interface TypedResponse<T, U = undefined> extends Response {
  data: T;
  json(): Promise<T>;
  error: U;
}

export interface ErrorResponse extends TypedResponse<ErrorBody, StatusError> {
  ok: false;
}

export interface SuccessResponse<T> extends OptionalProps<TypedResponse<T>, 'error'> {
  ok: true;
}

export type APIResponse<T> = SuccessResponse<T> | ErrorResponse;

const MAX_ERROR_BODY_LENGTH = 200;

const nonEmptyString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value : undefined;

const status = async <T>(r: Response, skipCamelize = false): Promise<APIResponse<T>> => {
  const response = r as APIResponse<T>;
  let text: string | undefined;
  let fallbackMessage: string | undefined;
  try {
    text = await r.text();
    response.data = JSON.parse(text);
  } catch {
    fallbackMessage = text;
  }

  if (response.ok) {
    response.data = response.data && !skipCamelize ? camelize<T>(response.data) : response.data;
  } else {
    const contentType = r.headers?.get('content-type') ?? '';
    const isPlainText = contentType.split(';')[0].trim().toLowerCase() === 'text/plain';
    const trimmedFallback = typeof fallbackMessage === 'string' ? fallbackMessage.trim() : '';
    const rawMessage =
      isPlainText && trimmedFallback.length > 0 && trimmedFallback.length <= MAX_ERROR_BODY_LENGTH
        ? trimmedFallback
        : undefined;

    response.error = new StatusError(
      nonEmptyString(response.data?.message) ?? rawMessage ?? nonEmptyString(response.statusText),
      response.status,
    );
  }
  return response;
};

export const request = async <PayloadType, BodyType = undefined>(
  resource: string,
  method: Method,
  rawBody: BodyType,
  opts: RequestInit = {},
  skipCamelize = false,
): Promise<APIResponse<PayloadType>> => {
  const options: RequestInit = { method };

  const headers: Record<string, string> = {
    ...(opts.headers as Record<string, string> | undefined),
    Accept: 'application/json',
  };

  if (method !== Method.Get && rawBody) {
    headers['Content-Type'] = 'application/json';
  }

  options.body = rawBody ? JSON.stringify(snakeCase(rawBody)) : undefined;
  options.credentials = 'same-origin';

  const response: Response = await fetch(resource, { ...options, ...opts, headers });
  return status<PayloadType>(response, skipCamelize);
};
