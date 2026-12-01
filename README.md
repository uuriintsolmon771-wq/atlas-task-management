# Atlas Flow — Task Management System

ReactJS + NestJS + MySQL дээр хийсэн даалгавар удирдах систем (JWT нэвтрэлт, ADMIN/USER эрх).

```
atlas-project/
├── atlas-api/     NestJS + TypeScript + Prisma + MySQL (REST API, Swagger)
└── atlas-react/   React + Vite + React Router + Axios + Tailwind CSS
```

## Шаардлага
- Node.js 18+ (20 LTS зөвлөнө)
- MySQL 8+ (ажиллаж байгаа, хоосон database үүсгэх эрхтэй)

## 1. Backend суулгах

```bash
cd atlas-api
npm install
cp .env.example .env          # Windows: copy .env.example .env
```

`.env` файлд өөрийн MySQL холболт, JWT secret-ээ бичнэ:

```
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/atlas_flow"
JWT_SECRET="<урт санамсаргүй тэмдэгт мөр>"      # openssl rand -base64 48
```

Database үүсгээд migration + seed ажиллуулна:

```sql
CREATE DATABASE atlas_flow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
```bash
npm run prisma:generate
npm run prisma:migrate        # = prisma migrate deploy (хүснэгт, foreign key үүсгэнэ)
npm run db:seed               # 1 ADMIN, 2 USER, 10 даалгавар
npm run start:dev
```

- API: http://localhost:3000
- Swagger: http://localhost:3000/docs  (Authorize товчоор `accessToken` оруулна)

> Prisma-д "shadow database" хэрэгтэй `migrate dev` ашиглахад MySQL хэрэглэгч DB үүсгэх эрхтэй байх ёстой. `migrate deploy` нь үүнийг шаардахгүй.

## 2. Frontend суулгах

```bash
cd atlas-react
npm install
cp .env.example .env          # VITE_API_URL=http://localhost:3000
npm run dev                   # http://localhost:5173
```

## Seed хэрэглэгчид

| Эрх   | Email               | Нууц үг         |
|-------|---------------------|-----------------|
| ADMIN | admin@example.com   | Admin123!       |
| USER  | user@example.com    | UserPass123!    |
| USER  | user2@example.com   | User2Pass123!   |

## API (бүгд JWT шаарддаг, `/auth/register` ба `/auth/login`-оос бусад)

| Method | Endpoint | Эрх |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public (минутэд 5 оролдлого) |
| GET | /auth/me | нэвтэрсэн |
| GET | /users | ADMIN |
| GET | /users/assignees | нэвтэрсэн (id, name) |
| GET | /users/:id | ADMIN / өөрөө |
| PATCH | /users/:id/role | ADMIN |
| GET | /tasks | `search, status, priority, assignedTo, sortBy, order, page, limit` |
| GET | /tasks/stats | ADMIN нийт, USER өөрийнх |
| GET | /tasks/:id | ADMIN / үүсгэгч / хариуцагч |
| POST | /tasks | нэвтэрсэн |
| PATCH | /tasks/:id | үүсгэгч / ADMIN |
| PATCH | /tasks/:id/status | ADMIN / үүсгэгч / хариуцагч |
| DELETE | /tasks/:id | үүсгэгч / ADMIN |

Алдааны код: 400 validation · 401 token байхгүй/хүчингүй · 403 эрхгүй · 404 олдсонгүй · 409 email давхцсан · 429 хэт олон хүсэлт.

## API тест

Backend асаалттай, seed хийсэн үед:

```bash
cd atlas-api
npm run test:api              # API_URL=http://localhost:3000 (өөрчлөх бол env-ээр)
```

Скрипт хүлээн авах шалгуурын 8 зүйлийг (register, login/401, эрх, CRUD, filter/pagination, dashboard) автоматаар шалгаж PASS/FAIL хэвлэнэ. Login rate limit (минутэд 5) байгаа тул скриптийг дахин ажиллуулахаас өмнө ~1 минут хүлээнэ үү. Үр дүнгээ хүлээлгэн өгөх материалд хавсаргана.

## Хүлээн авах шалгуур → хэрэгжилт

| № | Шалгуур | Хаана |
|---|---|---|
| 1 | Register, давхардсан email | `auth.service.ts` (409), `Register.jsx` |
| 2 | Login JWT, token-гүй 401 | `jwt.strategy.ts`, global `JwtAuthGuard` |
| 3 | ADMIN/USER, task эрх | `roles.guard.ts`, `tasks.service.ts` (scope, canEdit) |
| 4 | MySQL CRUD | Prisma + `tasks.service.ts` |
| 5 | Төлөв, search, filter, pagination | `query-tasks.dto.ts`, `TaskList.jsx` |
| 6 | Dashboard бодит статистик | `GET /tasks/stats`, `Dashboard.jsx` |
| 7 | Restart/refresh-д өгөгдөл хэвээр | Бүх өгөгдөл MySQL-д; refresh дээр `/auth/me` + API дахин уншина |
| 8 | Validation, error handling, README | DTO + global `ValidationPipe`, toast/error UI |

## Аюулгүй байдал (NFR)
- JWT signature + expiration шалгана, access token 1 цаг (`JWT_EXPIRES_IN`).
- Нууц үг bcrypt (`bcryptjs`, 10 round)-ээр hash; хариунд `password_hash` хэзээ ч гарахгүй.
- JWT secret, DB credential `.env`-д; `.gitignore`-д орсон, `.env.example`-д бодит утга байхгүй.
- DTO validation (`whitelist`), role guard, resource-level шалгалт backend дээр.
- Prisma (parameterized query), CORS (`CORS_ORIGIN`), login/register rate limiting.
- `createdBy`-г үргэлж JWT-ээс авна; `role`-ийг register-ээр тохируулах боломжгүй.
- Production зөвлөмж (NFR-07): HTTPS ашиглах. Одоогийн хувилбар token-ийг `localStorage`-д хадгалдаг (Axios `Authorization: Bearer`). Илүү аюулгүй болгохын тулд backend-ээс `Secure; HttpOnly; SameSite` cookie-ээр token олгож frontend-ийг `withCredentials` болгож өөрчилж болно.

## Эрхийн дүрэм (товч)
- USER: өөрийн үүсгэсэн эсвэл хуваарилагдсан даалгаврыг харна; өөрийнхөө үүсгэснийг засна/устгана; хуваарилагдсан даалгаврын зөвхөн төлвийг өөрчилнө.
- ADMIN: бүх даалгаврыг харна/засна/устгана; хэрэглэгчдийн жагсаалт, эрхийг удирдана (өөрийн эрхийг өөрчилж болохгүй).
