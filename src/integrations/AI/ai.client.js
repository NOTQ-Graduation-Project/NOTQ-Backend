import { parseAiResponse } from './ai-response.schema.js';

export class AIServiceError extends Error {
  constructor(message, { statusCode = 502, code = 'AI_SERVICE_ERROR' } = {}) {
    super(message);
    this.name = 'AIServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getAiEndpoint() {
  const baseUrl = process.env.AI_SERVICE_URL;
  const endpointPath = process.env.AI_EVALUATE_PATH ?? '/model/evaluate';

  if (!baseUrl) {
    throw new AIServiceError('AI_SERVICE_URL is not configured.', {
      statusCode: 500,
      code: 'AI_SERVICE_NOT_CONFIGURED',
    });
  }

  return new URL(endpointPath, baseUrl).toString();
}

export async function evaluateWithModel({ audioFile, lexiconKey, passThreshold }) {
  const endpoint = getAiEndpoint();
  const timeoutMs = Number(process.env.AI_REQUEST_TIMEOUT_MS ?? 30000);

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
  formData.append('pass_threshold', String(passThreshold));

  let response;

  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const isTimeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';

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

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AIServiceError('The pronunciation service returned a non-JSON response.', {
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
    });
  }

  let parsedPayload;
  try {
    parsedPayload = parseAiResponse(payload);
  } catch {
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
