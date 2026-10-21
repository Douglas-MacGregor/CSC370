-- existing row-level CHECK constraints used by our project
SHOW CREATE TABLE SpecificGPUType;
SHOW CREATE TABLE GPUServer;
SHOW CREATE TABLE InferenceRequest;
SHOW CREATE TABLE MachineMetric;

-- SQL assertions could be used for database-wide constraints in systems that support them
-- MySQL does not support CREATE ASSERTION, so our project uses CHECK constraints for
-- row-level rules and foreign keys for referential integrity instead