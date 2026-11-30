-- Table creation code
-- Note on foreign keys:
--   Many-to-one: the ONE side's primary key is stored as a foreign key in the MANY side

CREATE TABLE Region(
    region_id INT PRIMARY KEY,

    region_name VARCHAR(100),
    country VARCHAR(100)
);

CREATE TABLE GPUType(
    gpu_type_name VARCHAR(100) PRIMARY KEY
);

-- Inheritance:
-- SpecificGPUType is a subset of GPUType and stores extra GPU-specific information such as memory size
CREATE TABLE SpecificGPUType(
    -- PK and FK to represent inheritance relationship
    gpu_type_name VARCHAR(100) PRIMARY KEY,

    memory_gb INT,

    FOREIGN KEY(gpu_type_name) REFERENCES GPUType(gpu_type_name) ON DELETE CASCADE,
    CONSTRAINT check_memory_gb CHECK (memory_gb > 0)
);

CREATE TABLE AIModel(
    model_id INT PRIMARY KEY,

    model_name VARCHAR(100)
);

CREATE TABLE GPUServer(
    machine_id VARCHAR(100) PRIMARY KEY,

    cpu_capacity INT,
    memory_capacity INT,
    gpu_capacity INT,

    region_id INT NOT NULL,
    gpu_type_name VARCHAR(100) NOT NULL,
    FOREIGN KEY(region_id) REFERENCES Region(region_id),
    FOREIGN KEY(gpu_type_name) REFERENCES GPUType(gpu_type_name),
    CONSTRAINT check_server_capacity CHECK (cpu_capacity > 0 AND memory_capacity > 0 AND gpu_capacity > 0)
);

CREATE TABLE InferenceRequest(
    request_id INT PRIMARY KEY,

    submitted_at DOUBLE,
    input_size INT,
    status VARCHAR(100),
    response_time_ms DOUBLE,

    region_id INT NOT NULL,
    model_id INT NOT NULL,
    machine_id VARCHAR(100) NOT NULL,
    FOREIGN KEY(region_id) REFERENCES Region(region_id),
    FOREIGN KEY(model_id) REFERENCES AIModel(model_id),
    FOREIGN KEY(machine_id) REFERENCES GPUServer(machine_id),
    CONSTRAINT check_response_time CHECK (response_time_ms >= 0),
    CONSTRAINT check_input_size CHECK (input_size > 0),
    CONSTRAINT check_status CHECK (status IN ('Failed', 'Running', 'Terminated'))
);

-- Weak entity:
-- MachineMetric uses the owner key and local metric_id as a composite primary key
CREATE TABLE MachineMetric(
    metric_id INT, -- local primary key

    start_time DOUBLE,
    end_time DOUBLE,
    worker_load DOUBLE,
    gpu_utilization DOUBLE,
    cpu_utilization DOUBLE,

    machine_id VARCHAR(100), -- FK and PK representing the owner relationship
    PRIMARY KEY(machine_id, metric_id),
    FOREIGN KEY(machine_id) REFERENCES GPUServer(machine_id) ON DELETE CASCADE,
    CONSTRAINT check_metric_time CHECK (end_time >= start_time),
    CONSTRAINT check_metric_nonneg CHECK (worker_load >= 0 AND gpu_utilization >= 0 AND cpu_utilization >= 0)
);

-- Many-to-many relationship:
-- Both entity primary keys are stored here as foreign keys
-- The foreign keys then form the composite primary keys
CREATE TABLE Hosts(
    -- composite primary keys
    model_id INT,
    machine_id VARCHAR(100),
    PRIMARY KEY (model_id, machine_id),
    FOREIGN KEY(machine_id) REFERENCES GPUServer(machine_id) ON DELETE CASCADE,
    FOREIGN KEY(model_id) REFERENCES AIModel(model_id) ON DELETE CASCADE
);

CREATE TABLE CompatibleWith(
    -- composite primary keys
    model_id INT,
    gpu_type_name VARCHAR(100),
    PRIMARY KEY(model_id, gpu_type_name),
    FOREIGN KEY(model_id) REFERENCES AIModel(model_id) ON DELETE CASCADE,
    FOREIGN KEY(gpu_type_name) REFERENCES GPUType(gpu_type_name) ON DELETE CASCADE
);

-- Query-supporting indexes used by the benchmark and data-analysis queries.
CREATE INDEX idx_inference_status
    ON InferenceRequest(status);

CREATE INDEX idx_inference_machine_region
    ON InferenceRequest(machine_id, region_id);

CREATE INDEX idx_inference_response_region
    ON InferenceRequest(response_time_ms, region_id);

CREATE INDEX idx_metric_machine_gpu
    ON MachineMetric(machine_id, gpu_utilization);


-- Below are the views and tables used to support the application user management system (From D4) 

CREATE OR REPLACE SQL SECURITY DEFINER VIEW RequestSummary AS
SELECT
    ir.request_id,
    ir.submitted_at,
    ir.status,
    ir.response_time_ms,
    r.region_name,
    m.model_name
FROM InferenceRequest AS ir
JOIN Region AS r ON r.region_id = ir.region_id
JOIN AIModel AS m ON m.model_id = ir.model_id;

CREATE OR REPLACE SQL SECURITY DEFINER VIEW ServerSummary AS
SELECT
    s.machine_id,
    s.gpu_capacity,
    r.region_name,
    g.gpu_type_name
FROM GPUServer AS s
JOIN Region AS r ON r.region_id = s.region_id
JOIN GPUType AS g ON g.gpu_type_name = s.gpu_type_name;

CREATE TABLE IF NOT EXISTS AppRole(
    role_id INT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO AppRole (role_id, role_name) VALUES
    (1, 'admin'),
    (2, 'analyst'),
    (3, 'operator'),
    (4, 'readonly')
ON DUPLICATE KEY UPDATE role_name = VALUES(role_name);

CREATE TABLE IF NOT EXISTS Users(
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    FOREIGN KEY (role_id) REFERENCES AppRole(role_id)
);