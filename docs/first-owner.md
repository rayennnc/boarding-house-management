# The first owner

## Create

The first owner and their property are created on the server, never through the web (PRD, US13).
In `backend/`:

```sh
npm run build
npm run owner:create
```

It asks for the owner's name, email and password, and for the property's name, address and time
zone. It shows them back and writes only after `yes`.

It works once: while any owner account exists, it refuses. The development seed adds an owner
(without a password), so try the command on an empty database.

## Correct a mistake

Running the command again changes nothing. Correct the one wrong value with SQL, inside a
transaction. With the local Docker database, from the repository root (use your own user and
database names if you changed them in `.env`):

```sh
docker compose exec db psql -U kost -d kost
```

```sql
BEGIN;
UPDATE users SET name = 'NEW NAME' WHERE email = 'CURRENT EMAIL';
-- go on only if the answer is UPDATE 1, otherwise type ROLLBACK;
COMMIT;
```

The other values work the same way:

```sql
-- sign-in looks for the email in lower case, without spaces around it: type it like that
UPDATE users SET email = 'NEW EMAIL' WHERE email = 'CURRENT EMAIL';

UPDATE properties SET name = 'NEW NAME' WHERE name = 'CURRENT NAME';
UPDATE properties SET address = 'NEW ADDRESS' WHERE name = 'CURRENT NAME';

-- only 'Asia/Jakarta' (WIB), 'Asia/Makassar' (WITA) or 'Asia/Jayapura' (WIT). The database
-- accepts a misspelt zone, and then the list of rooms fails for every visitor
UPDATE properties SET timezone = 'Asia/Jakarta' WHERE name = 'CURRENT NAME';
```

Inside a value, write an apostrophe twice: `'Ana''s Kost'`.

## Password

Do not set a password with SQL: only the application may hash it, and it is never stored as plain
text. Password reset is not built yet (US14). Until it is, and only while there is no real data,
start again with an empty database.
