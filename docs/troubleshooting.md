# Troubleshooting

## The server said service had ended during the day

The timetable used the server's local time, which is UTC in the container. At 08:42 KST it saw 23:42. It now formats the current instant in `Asia/Seoul`; `test/lastBusContract.test.js` covers it.

## Old data looked current

Bus rows had no age limit. Status responses now drop position and passenger count after `BUS_STALE_SECONDS`. Age is computed in the database from UTC, and tests were run with different database and Node time zones.

## Anyone could change data

Write endpoints had no authentication. They now require an API key and are disabled without one.

## Compose backend starting before the database

The MySQL health check used the local socket, which can answer during first-time initialization. It now checks over TCP.
