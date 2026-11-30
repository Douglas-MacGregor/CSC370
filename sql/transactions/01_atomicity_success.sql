-- this is used to show a successful transaction. The insert and update should both be committed together

SET @region_id = (SELECT MIN(region_id) FROM Region);
SET @model_id = (SELECT MIN(model_id) FROM AIModel);
SET @machine_id = (SELECT MIN(machine_id) FROM GPUServer);

DELETE FROM InferenceRequest
WHERE request_id = 900001;

START TRANSACTION;

INSERT INTO InferenceRequest(
    request_id, submitted_at, input_size, status, response_time_ms, region_id, model_id, machine_id
)

VALUES(
    900001, 0, 128, 'Running', 100, @region_id, @model_id, @machine_id
);

UPDATE InferenceRequest
SET status = 'Terminated'
WHERE request_id = 900001;

COMMIT;

-- The row should exist and contain the updated status after COMMIT.
SELECT request_id, input_size, status
FROM InferenceRequest
WHERE request_id = 900001;

-- Remove the test row so the main project data is unchanged afterwards.
DELETE FROM InferenceRequest
WHERE request_id = 900001;
