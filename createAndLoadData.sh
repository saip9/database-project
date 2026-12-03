# Run this after docker compose up -d
docker compose exec -T db sh -c "cd docker-entrypoint-initdb.d && mysql --local-infile=1 -u root -ppassword clash_royale < /docker-entrypoint-initdb.d/create.sql"
docker compose exec -T db sh -c "cd docker-entrypoint-initdb.d && mysql --local-infile=1 -u root -ppassword clash_royale < /docker-entrypoint-initdb.d/load.sql"

