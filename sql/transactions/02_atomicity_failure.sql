-- this is used to showcase a failed transaction example
-- note: for this to work we need to run this with mysql --force such that the client continues to ROLLBACK
-- even after the CHECK constraint rejects the UPDATE which is intended by design

SET @region_id = (SELECT MIN(region_id) FROM Region);
SET @model_id = (SELECT MIN(model_id) FROM AIModel);
SET @machine_id = (SELECT MIN(machine_id) FROM GPUServer);

DELETE FROM InferenceRequest
WHERE request_id = 900002;



START TRANSACTION;

INSERT INTO InferenceRequest(
    request_id, submitted_at, input_size, status, response_time_ms, region_id, model_id, machine_id
)
VALUES(
    900002, 0, 128, 'Running', 100, @region_id, @model_id, @machine_id
);

-- this should fail check_input_size because input_size must be greater than 0
UPDATE InferenceRequest
SET input_size = 0
WHERE request_id = 900002;

ROLLBACK;

-- based on Atomicity the earlier INSERT completed should be gone after the rollback as well
SELECT COUNT(*) AS rows_after_rollback
FROM InferenceRequest
WHERE request_id = 900002;
