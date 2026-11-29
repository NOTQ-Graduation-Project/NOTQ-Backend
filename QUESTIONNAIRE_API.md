# Child Questionnaire API

All endpoints require `Authorization: Bearer <parent-jwt>`. The child must belong
to the parent identified by the token; `childId` must be a UUID.

## Save a draft

`POST /api/children/:childId/questionnaire`

The body may contain any non-empty subset of the fields below. Omitted fields
are not changed; `null` clears an optional draft answer. `isCompleted`, status,
parent IDs, and timestamps are not accepted.

```json
{
  "speaksArabic": true,
  "expressionMethod": "FULL_SENTENCES",
  "initiatesConversation": "OFTEN",
  "hasSpeechDifficulties": true,
  "difficultSounds": ["S", "SH", "OTHER"],
  "otherDifficultSound": "R",
  "speechClarity": "SOMETIMES_NEEDS_REPETITION",
  "understandsSimpleInstructions": "ALWAYS",
  "followsSequentialInstructions": "INDEPENDENTLY",
  "distinguishesSounds": true,
  "respondsToName": "YES",
  "speechTherapyHistory": "NEVER_RECEIVED",
  "hasHearingAssessment": false
}
```

Creates the one questionnaire row for the child or updates it in place, so a
child can never receive a duplicate questionnaire. Saving answers changes a
skipped or previously completed record back to `IN_PROGRESS` until it is
completed again.

## Retrieve a draft or completed questionnaire

`GET /api/children/:childId/questionnaire`

Returns `404` when the child has no questionnaire. Successful responses use:

```json
{
  "success": true,
  "data": {
    "questionnaire": {
      "id": "8b32d08d-25ae-44e0-bb51-1b01c5a29231",
      "childId": "d8e5bd90-e288-4f53-858a-f399c277c484",
      "status": "IN_PROGRESS",
      "isCompleted": false,
      "completedAt": null
    }
  }
}
```

The response also includes every answer field submitted above plus `createdAt`
and `updatedAt`.

## Complete

`POST /api/children/:childId/questionnaire/complete`

Requires a saved questionnaire and verifies the stored answers on the server.
All answer fields are required except `otherDifficultSound`. `difficultSounds`
must be an explicit array: it must be non-empty when `hasSpeechDifficulties` is
true and empty when it is false. If it contains `OTHER`,
`otherDifficultSound` is required. On success the server sets `status` to
`COMPLETED`, `isCompleted` to `true`, and `completedAt` to server time.

## Skip

`POST /api/children/:childId/questionnaire/skip`

Preserves any existing answers, sets `status` to `SKIPPED`, and leaves
`isCompleted` false. It creates an otherwise empty row if no answers were saved,
making skipped distinct from both an in-progress questionnaire and no record.

## Accepted values

- `expressionMethod`: `FULL_SENTENCES`, `SINGLE_WORDS`,
  `GESTURES_OR_FACIAL_EXPRESSIONS`, `WORDS_AND_GESTURES`
- `initiatesConversation`: `OFTEN`, `SOMETIMES`, `RARELY`, `NOT_YET`
- `difficultSounds`: an array containing unique values from `S`, `SH`, `Q`,
  `K`, `L`, `OTHER`
- `speechClarity`: `EASILY_UNDERSTOOD`, `SOMETIMES_NEEDS_REPETITION`,
  `DIFFICULT_TO_UNDERSTAND`
- `understandsSimpleInstructions`: `ALWAYS`, `SOMETIMES`, `RARELY`, `NOT_YET`
- `followsSequentialInstructions`: `INDEPENDENTLY`, `WITH_HELP`, `NOT_YET`
- `respondsToName`: `YES`, `SOMETIMES`, `NO`
- `speechTherapyHistory`: `CURRENTLY_RECEIVING`, `PREVIOUSLY_RECEIVED`,
  `NEVER_RECEIVED`

Unsupported fields, enum values, malformed UUIDs, invalid data types, and
cross-parent access are rejected. Validation failures return `422`, a missing
child/questionnaire returns `404`, and an unowned child returns `403`.
