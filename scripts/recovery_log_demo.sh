#!/usr/bin/env bash

# ChatGPT was used to convert our pre-existing manual recovery-log testing
# process used during development into this script. The testing steps themselves
# were already performed manually so this only automates the same actions so they
# are easier to repeat for demos and future testing.

set -e

DB="${MYSQL_DATABASE:-gpu_test}"
OUT="docs/transactions/results/recovery_log.txt"

# Our local MySQL setup authenticates root through sudo.
MYSQL=(sudo mysql)

log_enabled=$("${MYSQL[@]}" -N -e "SELECT @@GLOBAL.log_bin;")
if [ "$log_enabled" != "1" ]; then
    echo "err: binary logging is disabled on this MySQL server"
    echo "fix: enable the MySQL binary log before running the recovery demo"
    exit 1
fi

status=$("${MYSQL[@]}" -N -e "SHOW BINARY LOG STATUS;")

log_file=$(printf '%s\n' "$status" | awk '{print $1}')
start_pos=$(printf '%s\n' "$status" | awk '{print $2}')

"${MYSQL[@]}" "$DB" < sql/recovery/01_recovery_transaction.sql

status=$("${MYSQL[@]}" -N -e "SHOW BINARY LOG STATUS;")
end_pos=$(printf '%s\n' "$status" | awk '{print $2}')

mkdir -p "$(dirname "$OUT")"

{
    echo "Sprint Four recovery log demo"
    echo "database: $DB"
    echo "binary log: $log_file"
    echo "start position: $start_pos"
    echo "end position: $end_pos"
    echo
    echo "Note that the committed transaction below is recorded in MySQL's binary log."
    echo "The binary log can be replayed after a backup during point-in-time recovery."
    echo
    "${MYSQL[@]}" --table -e "SHOW BINLOG EVENTS IN '$log_file' FROM $start_pos LIMIT 100;"
} > "$OUT"

echo "wrote $OUT"

