import { parseAiResponse } from './ai-response.schema.js';

export class AIServiceError extends Error {
  constructor(message, { statusCode = 502, code = 'AI_SERVICE_ERROR' } = {}) {
    super(message);
    this.name = 'AIServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getOptionalEnv(name, fallback) {
  const rawValue = process.env[name];
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return fallback;
  }
  return String(rawValue).trim();
}

function isTimeoutError(error) {
  return error?.name === 'TimeoutError' || error?.name === 'AbortError';
}

function getAiEndpoint() {
  const baseUrl = getOptionalEnv('AI_SERVICE_URL', '');
  const endpointPath = getOptionalEnv('AI_EVALUATE_PATH', '/model/evaluate');

  if (!baseUrl) {
    throw new AIServiceError('AI_SERVICE_URL is not configured.', {
      statusCode: 500,
      code: 'AI_SERVICE_NOT_CONFIGURED',
    });
  }

  try {
    return new URL(endpointPath, baseUrl).toString();
  } catch {
    throw new AIServiceError('AI_SERVICE_URL or AI_EVALUATE_PATH is invalid.', {
      statusCode: 500,
      code: 'INVALID_AI_CONFIG',
    });
  }
}

export async function evaluateWithModel({ audioFile, lexiconKey }) {
  const endpoint = getAiEndpoint();
  const timeoutMs = Number(getOptionalEnv('AI_REQUEST_TIMEOUT_MS', '30000'));

  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new AIServiceError('AI_REQUEST_TIMEOUT_MS must be a positive number.', {
      statusCode: 500,
      code: 'INVALID_AI_CONFIG',
    });
  }

  const formData = new FormData();
  const audioBlob = new Blob([audioFile.buffer], {
    type: audioFile.mimetype || 'application/octet-stream',
  });

  formData.append('audio', audioBlob, audioFile.originalname || 'recording');
  formData.append('lexicon_key', lexiconKey);

  let response;

  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const isTimeout = isTimeoutError(error);

    throw new AIServiceError(
      isTimeout
        ? 'The pronunciation service timed out.'
        : 'Could not connect to the pronunciation service.',
      {
        statusCode: isTimeout ? 504 : 503,
        code: isTimeout ? 'AI_SERVICE_TIMEOUT' : 'AI_SERVICE_UNAVAILABLE',
      },
    );
  }

  let responseText;
  try {
    responseText = await response.text();
  } catch (error) {
    const isTimeout = isTimeoutError(error);

    throw new AIServiceError(
      isTimeout
        ? 'The pronunciation service timed out.'
        : 'Could not read response from the pronunciation service.',
      {
        statusCode: isTimeout ? 504 : 503,
        code: isTimeout ? 'AI_SERVICE_TIMEOUT' : 'AI_SERVICE_UNAVAILABLE',
      },
    );
  }

  let payload;
  try {
    payload = JSON.parse(responseText);
  } catch {
    if (!response.ok) {
      throw new AIServiceError(`Pronunciation service returned HTTP ${response.status}.`, {
        statusCode: 502,
        code: 'AI_HTTP_ERROR',
      });
    }

    throw new AIServiceError('The pronunciation service returned a non-JSON response.', {
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
    });
  }

  let parsedPayload;
  try {
    parsedPayload = parseAiResponse(payload);
  } catch {
    if (!response.ok) {
      throw new AIServiceError(`Pronunciation service returned HTTP ${response.status}.`, {
        statusCode: 502,
        code: 'AI_HTTP_ERROR',
      });
    }

    throw new AIServiceError('The pronunciation service response does not match the expected contract.', {
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
    });
  }

  // A structured AI error is returned to the service layer even when the AI
  // server uses an HTTP 4xx/5xx status. Unstructured HTTP failures are errors.
  if (!response.ok && parsedPayload.status !== 'error') {
    throw new AIServiceError(`Pronunciation service returned HTTP ${response.status}.`, {
      statusCode: 502,
      code: 'AI_HTTP_ERROR',
    });
  }

  return parsedPayload;
}
