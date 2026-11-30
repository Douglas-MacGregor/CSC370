-- this creates a small committed transaction which we use to create a easy to find log entry
-- note that this is separate from our project tables such that the recovery demo does not change our primary dataset

CREATE TABLE IF NOT EXISTS Sprint4RecoveryDemo(
    demo_id INT PRIMARY KEY,
    note VARCHAR(100)
);

DELETE FROM Sprint4RecoveryDemo
WHERE demo_id = 1;



START TRANSACTION;

INSERT INTO Sprint4RecoveryDemo(demo_id, note)
VALUES (1, 'sprint four recovery demo');

UPDATE Sprint4RecoveryDemo
SET note = 'committed recovery demo'
WHERE demo_id = 1;

COMMIT;

SELECT *
FROM Sprint4RecoveryDemo;
