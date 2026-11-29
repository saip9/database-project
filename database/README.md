# Clash Royale Database

Issue #2 creates the five Phase 3 tables and loads sample data.

Use a fresh local MySQL 8.4 instance with `local_infile` enabled on the server. From the `database` folder, open the MySQL client:

```powershell
mysql --local-infile=1 --show-warnings -u YOUR_USER -p
```

At the MySQL prompt, run:

```sql
SOURCE create.sql;
SOURCE load.sql;
```

Expected rows: 2 clans, 3 cards, 3 players, 3 battles, and 5 player-card links.
Don't forget to save the CSV files with LF line endings before running load.sql