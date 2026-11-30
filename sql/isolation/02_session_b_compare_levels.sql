-- Isolation test using Session B
-- we run this sql while Session A is sleeping after its uncommitted UPDATE

SET @request_id = (SELECT MIN(request_id) FROM InferenceRequest);



-- READ UNCOMMITTED allows for dirty reads, which means this may see Session A's uncommitted value
SET SESSION TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;

START TRANSACTION;

--@@transaction_isolation is used as a MySQL system variable to confirm which isolation level is currently active
--https://dev.mysql.com/doc/refman/8.4/en/using-system-variables.html
SELECT @@transaction_isolation AS isolation_level;

SELECT request_id, status AS read_uncommitted_status
FROM InferenceRequest
WHERE request_id = @request_id;

COMMIT;



-- READ COMMITTED will only see committed data
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;

START TRANSACTION;

SELECT @@transaction_isolation AS isolation_level;

SELECT request_id, status AS read_committed_status
FROM InferenceRequest
WHERE request_id = @request_id;

COMMIT;



-- REPEATABLE READ is the default isolation level for MySQL InnoDB
SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ;

START TRANSACTION;

SELECT @@transaction_isolation AS isolation_level;

SELECT request_id, status AS repeatable_read_status
FROM InferenceRequest
WHERE request_id = @request_id;

COMMIT;



-- SERIALIZABLE gives us the strongest isolation level of the four used here
SET SESSION TRANSACTION ISOLATION LEVEL SERIALIZABLE;

START TRANSACTION;

SELECT @@transaction_isolation AS isolation_level;

SELECT request_id, status AS serializable_status
FROM InferenceRequest
WHERE request_id = @request_id;

COMMIT;