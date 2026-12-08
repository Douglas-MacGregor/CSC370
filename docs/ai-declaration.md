# AI Usage Declaration

We used AI tools as development and review aids: an AI coding assistant
(Claude) for environment setup, Python tooling, documentation and review, and
ChatGPT (GPT-5.6 Sol) for SQL syntax verification and dataset review. This
declaration lists what each tool did and what we wrote by hand, so that the
AI's contribution is clearly separated from our own work on the course
competencies.

## What We Did by Hand

### Project design

- Chose the project topic, defined its scope, and framed it around
  routing inference requests.
- Designed the conceptual ERD: entities, attributes, relationships and
  multiplicity, including which attributes to track.
- Identified functional dependencies and normalized the schema to BCNF.
- Wrote and maintained the sprint goals and acceptance criteria.

### Dataset analysis

- Reviewed the Alibaba PAI dataset and decided which parts fit our
  requirements.
- Produced the field-by-field mapping from the dataset to the ERD (the source
  table behind `docs/design/data-mapping.md`). This included deciding which attributes
  come from real data, which must be simulated, and how.

### SQL

- Wrote the relational schema and DDL (`sql/schema.sql`): tables, primary
  keys, foreign keys, and composite keys for the many-to-many relationship
  tables, all derived from our ERD before any AI syntax check.
- Wrote every SQL insertion template (`sql/data-insertion/templates/`). These
  define the `INSERT` statement for each table: the target table, the column
  list and column order, and the placeholder for each value.
- Wrote the demonstration queries (`sql/queries.sql`).
- Ran and evaluated the Sprint 3 SQL queries and `EXPLAIN` statements ourselves,
  including comparing the actual query execution plans produced by MySQL.

### Direction and decisions

- Decided how work was split between ourselves and AI. In particular, we chose
  to write all SQL ourselves and limit AI to Python tooling.
- Decided which suggested improvements to adopt as future goals (staging tables
  to move data transformation into SQL, multi-row inserts, and schema
  constraints), and what each goal should achieve.

## What AI Did

### Coding assistant (Claude)

- Installed and configured a local MySQL server (via Homebrew) for development
  and testing.
- Moved the raw Kaggle CSVs into `data/raw/` and updated `.gitignore` so the
  multi-GB raw dataset isn't committed.
- Wrote the Python data-population code (`src/etl.py`, `src/data-population/`, now
  `src/csc370/etl.py` and `src/csc370/generate/`)
  that follows our dataset mapping. It reads and samples the raw CSVs, joins them
  to derive the `Hosts` and `CompatibleWith` rows, generates the simulated values
  described in `docs/design/data-mapping.md`, and fills our hand-written SQL templates
  with those values. Claude chose the sample sizes (400 sampled jobs, at most 5
  metrics per machine).
- Reviewed our insertion templates against `sql/schema.sql` and the Python
  output, checking column names, column order and number of placeholders.
  No changes were needed.
- Suggested ways to show more SQL in the project: staging tables with
  `INSERT ... SELECT`, looking up foreign keys inside the templates, and adding
  `NOT NULL`/`CHECK` constraints. Claude described these approaches in words
  only and did not write the SQL. We chose which ones to pursue.
- Drafted `docs/design/data-mapping.md` from the field-mapping table we had already
  produced.
- Wrote the README section explaining how the insertion files are generated,
  and corrected the setup and load instructions. Claude also tested those
  instructions against a temporary database.
- For the Sprint 2 constraints goal, Claude checked which rows in the generated
  data that various insertion statements would deliberately break to demonstrate
  the constraints functioning correctly.
- For the Sprint 3 refactoring goal, Claude carried out the index
  (`docs/README.md`), turned the Python scripts into the `csc370` package with
  a `pyproject.toml`, and added the `csc370` command (`generate`, `load`,
  `populate`, `benchmark`, `plot`, `explain`) plus the matching README updates.
  `csc370 load` only sends our existing `schema.sql` and insertion files to the
  `mysql` client. Claude wrote and changed no schema, query or template SQL.

- For the Sprint 4 GUI goal, at our request, Claude built the web interface in
  `gui/` (Express and React in TypeScript), `docker-compose.yml`, and
  `gui/db-init/04_gui_accounts.sh`. This DOES NOT include the application-level SQL the
  GUI sends: paginated `SELECT`s over our existing tables and views, the status
  `UPDATE`, and `INSERT`/`UPDATE`/`DELETE` on `Users`, plus the script that
  creates one MySQL login per role and grants it the matching role from our
  `roles.sql`. The schema, the `Users`/`AppRole` tables, the roles, their
  grants and the views were also ours. Claude did not change them.

### ChatGPT (GPT-5.6 Sol)

- Used to review and verify our work, not to design the database. After we
  had derived the tables, keys and relationship tables from our ERD using the
  syntax taught in class, it checked our SQL and helped convert that syntax to
  what MySQL expects. For example, where foreign keys and composite primary
  keys go did not change; only the syntax used to declare them did.
- Helped us read through the large, multi-table Kaggle dataset and its
  documentation to find potentially useful parts (machine information, GPU
  type, resource capacity, utilization, timing data). We reviewed the dataset
  ourselves, decided which parts matched our requirements, and identified what
  was missing and would need to be added or simulated.
- used to convert fd analysis and projections done by hand into a latex document
- For Sprint 3, used to help organize and reword our notes into
  `docs/performance/sprint3-query-analysis.md`.
- Helped us understand the use of MySQL `EXPLAIN`, which was required by the
  Sprint 3 acceptance criteria but was not covered in the lecture slides we
  reviewed. We ran the queries ourselves and used the actual MySQL output to
  compare the execution plans. The `EXPLAIN` syntax was also checked against
  the official MySQL documentation.
- For Sprint 4, ChatGPT was used to help verify some MySQL-specific transaction and
  isolation syntax used in our testing.
- ChatGPT was also used to convert our existing manual Sprint 4 testing steps
  into `scripts/sprint4_demo.sh`, and the manual recovery-log test into
  `scripts/recovery_log_demo.sh`. The SQL tests themselves were already being
  run manually during development, the scripts were simply used to automate the same steps for
  repeatable demos and repeated testing.

## Why This Does Not Undermine Course Competencies

The competencies being assessed are conceptual and relational schema design,
normalization to BCNF, FD analysis and projection, and turning a design into working SQL. We did all of
that by hand: the ERD, the normalization, the DDL with its keys and
constraints, the `INSERT` templates and the queries. Where AI wrote code, it was
Python that reads data and fills our SQL with values. It made no
database-design decisions and wrote no SQL for us. Its other work was setting
up tools, writing documentation, checking syntax, and reviewing SQL we had
already written.

For Sprint 3, AI was also used to help organize our notes and explain the use of
`EXPLAIN`. We still ran the SQL ourselves, examined the actual MySQL output, and
compared the execution plans ourselves, so it did not replace our understanding
or application of the course concepts.

For Sprint 4, we still created and ran the transactions, constraint failures, concurrent isolation tests,
and recovery-log checks on our own project database. Note that AI assistance was mainly used for
checking MySQL-specific syntax and automating the manual test sequence, rather than replacing
the database design or the interpretation of the results.

Our future goals move even more of the project into SQL. Data transformation
that the Python currently performs (filtering, joins, deduplication, sampling)
will be reimplemented by us in SQL using staging tables, so that this logic is
also our own work.
