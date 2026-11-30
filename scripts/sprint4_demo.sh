#!/usr/bin/env bash

# ChatGPT was used to combine our pre-existing manual Sprint 4 testing steps
# into one script. The tests themselves were already being run manually during
# development, this just runs the same steps in order for demos and future testing.

set -u
set -o pipefail

DB="${MYSQL_DATABASE:-gpu_test}"
MYSQL=(sudo mysql)

echo
echo "-------- Sprint 4 Goal 1 Demo --------"
echo "database: $DB"
echo

# authenticate once at the start so sudo does not interrupt each test
sudo -v

# make sure the current schema/data are loaded before running the tests
request_count=$("${MYSQL[@]}" -N -B "$DB" -e "SELECT COUNT(*) FROM InferenceRequest;" 2>/dev/null) || {
    echo "err: could not read InferenceRequest from $DB"
    echo "fix: load sql/schema.sql and the project data before running this demo"
    exit 1
}

if [ "$request_count" -eq 0 ]; then
    echo "err: the InferenceRequest is empty in $DB"
    echo "fix: populate the database before running this demo"
    exit 1
fi

echo "project data found: $request_count inference requests"
echo

echo "-------- 1. Successful transaction --------"
"${MYSQL[@]}" "$DB" --table < sql/transactions/01_atomicity_success.sql
echo

echo "-------- 2. Failed transaction and rollback --------"
echo "the CHECK constraint error below is expected"
"${MYSQL[@]}" "$DB" --force --table < sql/transactions/02_atomicity_failure.sql
echo

echo "-------- 3. Existing database constraints --------"
"${MYSQL[@]}" "$DB" --table < sql/transactions/03_constraint_checks.sql
echo

echo "-------- 4. Isolation levels --------"
echo "Session A has started in the background and leaves an update uncommitted."
echo "Session B reads the same request using each isolation level."
echo

"${MYSQL[@]}" "$DB" --table < sql/isolation/01_session_a_uncommitted_update.sql &
SESSION_A_PID=$!

# the sleep gives Session A enough time to start its transaction and reach the sleep
sleep 2

"${MYSQL[@]}" "$DB" --table < sql/isolation/02_session_b_compare_levels.sql

wait "$SESSION_A_PID"
echo

echo "-------- 5. Recovery log --------"

if ./scripts/recovery_log_demo.sh; then
    echo
    if [ -f docs/transactions/results/recovery_log.txt ]; then
        cat docs/transactions/results/recovery_log.txt
    fi
else
    echo
    echo "err: recovery log demo did not complete"
    exit 1
fi

echo
echo "-------- Sprint 4 Goal 1 demo complete --------"
