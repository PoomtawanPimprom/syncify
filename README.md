# Syncify

A Trello-like board for teams. A team has workspaces, a workspace has projects,
and a project has lists of cards with comments and deadlines.

| Folder | Contents |
|---|---|
| `backend/` | REST API: Go 1.19, Gin, GORM, SQLite |
| `frontend/` | Web app: React 18, TypeScript, Ant Design, Tailwind |
| `UAT/` | Recorded user acceptance tests |

## Run it locally

You need Go 1.19 or later with a C compiler (SQLite uses cgo), and Node 18 or later.

**Backend**, on http://localhost:8080. Set `JWT_SECRET_KEY` first: the server
refuses to start without at least 32 characters. It reads environment variables
and does not load `.env` files.

```bash
cd backend
export JWT_SECRET_KEY=$(openssl rand -hex 32)
go run .
```

In PowerShell:

```powershell
cd backend
$env:JWT_SECRET_KEY = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
go run .
```

The first start creates `TaskManager.db` with the reference data. A new secret
signs everyone out, so keep the same one if you want to stay logged in.

**Frontend**, on http://localhost:3000:

```bash
cd frontend
npm ci
npm start
```

## Configuration

| Variable | Used by | Meaning |
|---|---|---|
| `JWT_SECRET_KEY` | backend | Signs login tokens. Required, 32 characters or more. |
| `TIME_OUT` | backend | Token lifetime in minutes. Defaults to 60. |
| `REACT_APP_API_URL` | frontend, at build time | Base URL of the backend. Defaults to `http://localhost:8080` in development. Set it for production builds: the built-in production address no longer resolves. |

## Tests

```bash
cd backend && go vet ./... && go test ./...
cd frontend && npx tsc --noEmit && npm test -- --watchAll=false
```

## Branches and releases

Open pull requests against `develop`. Tests run on every pull request into
`develop` or `main`. A push to
`main` also builds both Docker images and deploys them. The release needs these
repository settings:

- Secrets: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `SSH_HOST`, `SSH_USER`, `SSH_KEY`
- Variable: `REACT_APP_API_URL`

`JWT_SECRET_KEY` must be set for the backend container on the server.

## Access rules

Every route needs a login unless it is listed as public in `backend/main.go`.
The rules for a team's records are in `backend/access`, and `main.go` names the
rule next to the route. Payment routes check the owner in
`backend/controller/payment.go` instead. Give every new route that takes an ID a
rule: a login alone does not protect the record.

## Plans

In Thai:

- [Redesign plan](docs/ux-redesign.md)
- [Feature ideas](docs/feature-ideas.md)

## Team

- B6424046 นางสาวภัชฎาทอง แดนอินทร์
- B6412128 นายภูมิตะวัน พิมพ์พรหม
- B6407926 นายกิตติพัทธ์ กิ่งพุดซา
- B6400309 นายสิรภพ เศรษศรี
- B6408565 นายภรัณยู ลิ้มกุล
