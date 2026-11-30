-- Isolation test using Session A
-- for this test we run this sql in one terminal while on another terminal we run 02_session_b_compare_levels.sql while this transaction is sleeping

SET @request_id = (SELECT MIN(request_id) FROM InferenceRequest);



SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
SET TRANSACTION READ WRITE;

START TRANSACTION;

-- this is responsible for changing the row but leaving the transaction uncommitted for 20 seconds
UPDATE InferenceRequest
SET status = CASE
    WHEN status = 'Running'
    THEN 'Terminated'
    ELSE 'Running'
END
WHERE request_id = @request_id;

SELECT request_id, status AS session_a_uncommitted_status
FROM InferenceRequest
WHERE request_id = @request_id;

SELECT SLEEP(20);

-- once done we leave the actual project data unchanged after the test is completed
ROLLBACK;
