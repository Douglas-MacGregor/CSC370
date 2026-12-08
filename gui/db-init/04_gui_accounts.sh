#!/bin/bash
# Runs once, when the MySQL container initializes an empty volume (after
# schema.sql, the insertion files and roles.sql). Creates the MySQL accounts
# the GUI connects as: one per role from roles.sql, plus a login-only account.
set -e

mysql --protocol=socket -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" <<SQL
CREATE USER IF NOT EXISTS 'gui_auth'@'%' IDENTIFIED BY '${GUI_DB_PASSWORD}';
GRANT SELECT ON ${MYSQL_DATABASE}.Users TO 'gui_auth'@'%';
GRANT SELECT ON ${MYSQL_DATABASE}.AppRole TO 'gui_auth'@'%';
SQL

for role in admin analyst operator readonly; do
  mysql --protocol=socket -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" <<SQL
CREATE USER IF NOT EXISTS 'gui_${role}'@'%' IDENTIFIED BY '${GUI_DB_PASSWORD}';
GRANT '${role}' TO 'gui_${role}'@'%';
SET DEFAULT ROLE '${role}' TO 'gui_${role}'@'%';
SQL
done
