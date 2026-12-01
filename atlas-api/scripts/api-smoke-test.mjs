// Ажиллуулах: backend асаалттай, seed хийсэн үед `npm run test:api`
// API_URL (default http://localhost:3000). Node 18+ (fetch).
const BASE = process.env.API_URL || 'http://localhost:3000';
const results = [];
let failed = 0;

function check(group, name, cond, extra = '') {
  results.push({ group, name, ok: !!cond });
  if (!cond) failed++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  [${group}] ${name}${!cond && extra ? '  -> ' + extra : ''}`);
}

async function req(method, path, { body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}
const login = async (email, password) => (await req('POST', '/auth/login', { body: { email, password } })).data?.accessToken;

async function main() {
  const rnd = Math.random().toString(36).slice(2, 8);
  const email = `tester_${rnd}@example.com`;

  // 1. Register
  let r = await req('POST', '/auth/register', { body: { name: 'Tester', email, password: 'Secret123!', confirmPassword: 'Secret123!' } });
  check('1 Register', 'шинэ хэрэглэгч 201', r.status === 201, r.status);
  check('1 Register', 'анхны эрх USER', r.data?.role === 'USER');
  check('1 Register', 'response-д password_hash байхгүй', r.data && !('passwordHash' in r.data) && !('password_hash' in r.data) && !('password' in r.data));
  r = await req('POST', '/auth/register', { body: { name: 'Tester', email, password: 'Secret123!', confirmPassword: 'Secret123!' } });
  check('1 Register', 'давхардсан email -> 409', r.status === 409, r.status);
  r = await req('POST', '/auth/register', { body: { name: 'X', email: `s_${rnd}@example.com`, password: 'short', confirmPassword: 'short' } });
  check('1 Register', '8-аас богино нууц үг -> 400', r.status === 400, r.status);
  r = await req('POST', '/auth/register', { body: { name: 'X', email: `m_${rnd}@example.com`, password: 'Secret123!', confirmPassword: 'Other1234!' } });
  check('1 Register', 'confirmPassword таарахгүй -> 400', r.status === 400, r.status);
  r = await req('POST', '/auth/register', { body: { name: 'X', email: `a_${rnd}@example.com`, password: 'Secret123!', confirmPassword: 'Secret123!', role: 'ADMIN' } });
  check('1 Register', 'body-д role өгсөн ч USER', r.status === 201 && r.data?.role === 'USER', JSON.stringify(r.data));

  // 2. Login / JWT
  const adminT = await login('admin@example.com', 'Admin123!');
  const u1T = await login('user@example.com', 'UserPass123!');
  const u2T = await login('user2@example.com', 'User2Pass123!');
  const newT = await login(email, 'Secret123!');
  check('2 Login', 'seed хэрэглэгчид нэвтэрнэ (JWT авна)', adminT && u1T && u2T && newT);
  r = await req('POST', '/auth/login', { body: { email: 'user@example.com', password: 'wrong-password' } });
  check('2 Login', 'буруу нууц үг -> 401', r.status === 401, r.status);
  r = await req('GET', '/tasks');
  check('2 Login', 'token-гүй хүсэлт -> 401', r.status === 401, r.status);
  r = await req('GET', '/tasks', { token: 'abc.def.ghi' });
  check('2 Login', 'хүчингүй token -> 401', r.status === 401, r.status);
  r = await req('GET', '/auth/me', { token: u1T });
  check('2 Login', 'GET /auth/me', r.status === 200 && r.data?.email === 'user@example.com');

  // 3. Authorization
  r = await req('GET', '/users', { token: u1T });
  check('3 Authz', 'USER GET /users -> 403', r.status === 403, r.status);
  r = await req('GET', '/users', { token: adminT });
  check('3 Authz', 'ADMIN GET /users -> 200, hash байхгүй', r.status === 200 && Array.isArray(r.data) && !JSON.stringify(r.data).includes('passwordHash'));
  r = await req('GET', '/users/assignees', { token: u1T });
  check('3 Authz', 'USER GET /users/assignees (id, name)', r.status === 200 && r.data.every((u) => Object.keys(u).sort().join() === 'id,name'));
  const me2 = (await req('GET', '/auth/me', { token: u2T })).data;
  r = await req('GET', `/users/${me2.id}`, { token: u1T });
  check('3 Authz', 'USER бусдын профайл -> 403', r.status === 403, r.status);
  r = await req('PATCH', `/users/${me2.id}/role`, { token: u1T, body: { role: 'ADMIN' } });
  check('3 Authz', 'USER эрх өөрчлөх -> 403', r.status === 403, r.status);

  const assignees = (await req('GET', '/users/assignees', { token: u1T })).data;
  const u2id = assignees.find((u) => u.name === 'User 2')?.id ?? me2.id;

  r = await req('POST', '/tasks', { token: u1T, body: { title: `T-${rnd}`, priority: 'HIGH', assignedTo: u2id, createdBy: 1, status: 'DONE' } });
  const task = r.data;
  check('3 Authz', 'task үүсгэнэ 201, status=TODO', r.status === 201 && task?.status === 'TODO', JSON.stringify(r.data));
  check('3 Authz', 'createdBy нь JWT-ээс (body-н createdBy үл тооно)', task?.createdBy !== 1 && task?.creator?.name === 'User 1');
  r = await req('GET', `/tasks/${task.id}`, { token: u2T });
  check('3 Authz', 'хариуцагч харна', r.status === 200, r.status);
  r = await req('GET', `/tasks/${task.id}`, { token: newT });
  check('3 Authz', 'хамааралгүй USER харахад -> 403', r.status === 403, r.status);
  r = await req('PATCH', `/tasks/${task.id}`, { token: u2T, body: { title: 'hack' } });
  check('3 Authz', 'хариуцагч title засахад -> 403', r.status === 403, r.status);
  r = await req('PATCH', `/tasks/${task.id}/status`, { token: u2T, body: { status: 'IN_PROGRESS' } });
  check('3 Authz', 'хариуцагч төлөв өөрчилнө', r.status === 200 && r.data.status === 'IN_PROGRESS', r.status);
  r = await req('PATCH', `/tasks/${task.id}/status`, { token: newT, body: { status: 'DONE' } });
  check('3 Authz', 'хамааралгүй USER төлөв өөрчлөхөд -> 403', r.status === 403, r.status);
  r = await req('DELETE', `/tasks/${task.id}`, { token: u2T });
  check('3 Authz', 'хариуцагч устгахад -> 403', r.status === 403, r.status);
  r = await req('PATCH', `/tasks/${task.id}`, { token: adminT, body: { priority: 'LOW' } });
  check('3 Authz', 'ADMIN бусдынх нь даалгаврыг засна', r.status === 200 && r.data.priority === 'LOW', r.status);

  // 4. CRUD
  r = await req('PATCH', `/tasks/${task.id}`, { token: u1T, body: { title: `T-${rnd}-edited`, description: 'd', dueDate: new Date(Date.now() - 86400000).toISOString() } });
  check('4 CRUD', 'үүсгэгч засна (Update)', r.status === 200 && r.data.title.endsWith('edited'), r.status);
  r = await req('GET', `/tasks/${task.id}`, { token: u1T });
  check('4 CRUD', 'засвар DB-д хадгалагдсан (Read)', r.data?.title === `T-${rnd}-edited` && r.data?.status === 'IN_PROGRESS');
  r = await req('POST', '/tasks', { token: u1T, body: { title: 'bad', assignedTo: 999999 } });
  check('4 CRUD', 'байхгүй хариуцагч -> 400', r.status === 400, r.status);
  r = await req('POST', '/tasks', { token: u1T, body: { description: 'no title' } });
  check('4 CRUD', 'нэргүй -> 400', r.status === 400, r.status);
  r = await req('GET', '/tasks/999999', { token: adminT });
  check('4 CRUD', 'байхгүй id -> 404', r.status === 404, r.status);
  r = await req('DELETE', `/tasks/${task.id}`, { token: u1T });
  check('4 CRUD', 'үүсгэгч устгана (Delete)', r.status === 200, r.status);
  r = await req('GET', `/tasks/${task.id}`, { token: u1T });
  check('4 CRUD', 'устгасны дараа -> 404', r.status === 404, r.status);

  // 5. Search / filter / pagination
  r = await req('GET', '/tasks?limit=3&page=1&sortBy=title&order=asc', { token: adminT });
  check('5 List', 'pagination: limit=3', r.status === 200 && r.data.items.length <= 3 && r.data.limit === 3 && r.data.totalPages >= 1);
  const t = r.data.total;
  r = await req('GET', '/tasks?limit=3&page=2', { token: adminT });
  check('5 List', 'page=2 өөр өгөгдөл', r.status === 200 && (t <= 3 || r.data.items.length > 0));
  r = await req('GET', '/tasks?status=DONE', { token: adminT });
  check('5 List', 'status шүүлт', r.status === 200 && r.data.items.every((x) => x.status === 'DONE'));
  r = await req('GET', '/tasks?priority=HIGH', { token: adminT });
  check('5 List', 'priority шүүлт', r.status === 200 && r.data.items.every((x) => x.priority === 'HIGH'));
  r = await req('GET', `/tasks?assignedTo=${u2id}`, { token: adminT });
  check('5 List', 'assignedTo шүүлт', r.status === 200 && r.data.items.every((x) => x.assignedTo === u2id));
  r = await req('GET', '/tasks?search=login', { token: adminT });
  check('5 List', 'нэрээр хайх', r.status === 200 && r.data.items.length > 0 && r.data.items.every((x) => x.title.toLowerCase().includes('login')));
  r = await req('GET', '/tasks?sortBy=dueDate&order=asc&limit=100', { token: adminT });
  check('5 List', 'огноогоор эрэмбэлэх', r.status === 200);
  r = await req('GET', '/tasks?limit=1000', { token: adminT });
  check('5 List', 'буруу query -> 400', r.status === 400, r.status);
  r = await req('GET', '/tasks?limit=100', { token: newT });
  check('5 List', 'USER зөвхөн өөрийн (шинэ хэрэглэгч 0)', r.status === 200 && r.data.total === 0, JSON.stringify(r.data?.total));

  // 6. Dashboard
  const sAdmin = (await req('GET', '/tasks/stats', { token: adminT })).data;
  const allAdmin = (await req('GET', '/tasks?limit=100', { token: adminT })).data;
  check('6 Stats', 'ADMIN total = жагсаалтын total', sAdmin.total === allAdmin.total);
  check('6 Stats', 'todo+inProgress+done = total', sAdmin.todo + sAdmin.inProgress + sAdmin.done === sAdmin.total);
  const overdueCalc = allAdmin.items.filter((x) => x.status !== 'DONE' && x.dueDate && new Date(x.dueDate) < new Date()).length;
  check('6 Stats', 'overdue зөв (дуусаагүй + хугацаа өнгөрсөн)', sAdmin.overdue === overdueCalc, `${sAdmin.overdue} vs ${overdueCalc}`);
  const sNew = (await req('GET', '/tasks/stats', { token: newT })).data;
  check('6 Stats', 'USER stats зөвхөн өөрийнх', sNew.total === 0);

  // 7. Бусад
  r = await req('PATCH', `/users/${me2.id}/role`, { token: adminT, body: { role: 'ADMIN' } });
  check('7 Other', 'ADMIN эрх өөрчилнө', r.status === 200 && r.data.role === 'ADMIN', r.status);
  await req('PATCH', `/users/${me2.id}/role`, { token: adminT, body: { role: 'USER' } });
  r = await req('GET', '/docs-json');
  check('7 Other', 'Swagger JSON (/docs-json)', r.status === 200 && r.data?.paths);

  // Rate limit: хамгийн сүүлд (өөр IP-ээс биш тул дараагийн тестийг нөлөөлнө)
  let got429 = false;
  for (let i = 0; i < 8; i++) {
    const x = await req('POST', '/auth/login', { body: { email: 'user@example.com', password: 'bad' } });
    if (x.status === 429) { got429 = true; break; }
  }
  check('7 Other', 'login rate limit -> 429', got429);

  const pass = results.filter((x) => x.ok).length;
  console.log(`\n${pass}/${results.length} passed${failed ? `, ${failed} FAILED` : ''}`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error('Test runner error (backend асаалттай эсэхийг шалгана уу):', e.message);
  process.exit(2);
});
