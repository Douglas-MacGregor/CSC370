-- Apply after schema.sql using a MySQL account with role/grant privileges.
-- These MySQL roles are separate from application users in Users/AppRole.
USE csc370;

CREATE ROLE IF NOT EXISTS 'admin';
CREATE ROLE IF NOT EXISTS 'analyst';
CREATE ROLE IF NOT EXISTS 'operator';
CREATE ROLE IF NOT EXISTS 'readonly';

-- Only admin receives privileges on Users or AppRole.
GRANT ALL PRIVILEGES ON csc370.* TO 'admin';

-- Analysts can read workload data, but cannot access application accounts.
GRANT SELECT ON csc370.Region TO 'analyst';
GRANT SELECT ON csc370.GPUType TO 'analyst';
GRANT SELECT ON csc370.SpecificGPUType TO 'analyst';
GRANT SELECT ON csc370.AIModel TO 'analyst';
GRANT SELECT ON csc370.GPUServer TO 'analyst';
GRANT SELECT ON csc370.InferenceRequest TO 'analyst';
GRANT SELECT ON csc370.MachineMetric TO 'analyst';
GRANT SELECT ON csc370.Hosts TO 'analyst';
GRANT SELECT ON csc370.CompatibleWith TO 'analyst';

-- Operators can manage requests and ingest machine metrics.
GRANT SELECT ON csc370.Region TO 'operator';
GRANT SELECT ON csc370.GPUType TO 'operator';
GRANT SELECT ON csc370.AIModel TO 'operator';
GRANT SELECT ON csc370.GPUServer TO 'operator';
GRANT SELECT ON csc370.Hosts TO 'operator';
GRANT SELECT ON csc370.CompatibleWith TO 'operator';
GRANT SELECT, INSERT, UPDATE ON csc370.InferenceRequest TO 'operator';
GRANT SELECT, INSERT ON csc370.MachineMetric TO 'operator';

-- Read-only users see only the summarized views, not the underlying tables.
GRANT SELECT ON csc370.RequestSummary TO 'readonly';
GRANT SELECT ON csc370.ServerSummary TO 'readonly';