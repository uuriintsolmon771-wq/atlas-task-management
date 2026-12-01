import { PrismaClient, Role, TaskStatus, Priority } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const day = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * day);

async function upsertUser(name: string, email: string, password: string, role: Role) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash, role },
  });
}

async function main() {
  const admin = await upsertUser('Admin', 'admin@example.com', 'Admin123!', Role.ADMIN);
  const user1 = await upsertUser('User 1', 'user@example.com', 'UserPass123!', Role.USER);
  const user2 = await upsertUser('User 2', 'user2@example.com', 'User2Pass123!', Role.USER);

  // Давтан seed хийхэд даалгавар давхардахгүй.
  if ((await prisma.task.count()) > 0) {
    console.log('Tasks already seeded, skipping.');
    return;
  }

  const rows = [
    { title: 'Login page хөгжүүлэх', status: TaskStatus.TODO, priority: Priority.HIGH, assignedTo: user1.id, createdBy: admin.id, dueDate: inDays(5), description: 'React дээр login form, validation, JWT хадгалалт.' },
    { title: 'REST API холбох', status: TaskStatus.IN_PROGRESS, priority: Priority.MEDIUM, assignedTo: user2.id, createdBy: admin.id, dueDate: inDays(3), description: 'Frontend-ийг Axios-оор NestJS API-тай холбох.' },
    { title: 'Database schema', status: TaskStatus.DONE, priority: Priority.LOW, assignedTo: user1.id, createdBy: admin.id, dueDate: inDays(-4), description: 'users, tasks хүснэгт, migration.' },
    { title: 'Swagger документ бичих', status: TaskStatus.IN_PROGRESS, priority: Priority.MEDIUM, assignedTo: user2.id, createdBy: user1.id, dueDate: inDays(7), description: null },
    { title: 'Dashboard статистик', status: TaskStatus.TODO, priority: Priority.HIGH, assignedTo: user1.id, createdBy: user2.id, dueDate: inDays(-2), description: 'Хугацаа хэтэрсэн даалгавар (overdue) жишээ.' },
    { title: 'README бичих', status: TaskStatus.TODO, priority: Priority.LOW, assignedTo: user2.id, createdBy: user2.id, dueDate: inDays(10), description: null },
    { title: 'Эрхийн шалгалтын тест', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, assignedTo: user1.id, createdBy: user1.id, dueDate: inDays(2), description: 'ADMIN / USER тохиолдол бүрийг шалгах.' },
    { title: 'Seed script бэлдэх', status: TaskStatus.DONE, priority: Priority.MEDIUM, assignedTo: user2.id, createdBy: admin.id, dueDate: inDays(-6), description: null },
    { title: 'UI responsive засвар', status: TaskStatus.TODO, priority: Priority.MEDIUM, assignedTo: null, createdBy: admin.id, dueDate: null, description: 'Хариуцагчгүй даалгаврын жишээ.' },
    { title: 'Demo бэлтгэл', status: TaskStatus.TODO, priority: Priority.HIGH, assignedTo: user1.id, createdBy: admin.id, dueDate: inDays(14), description: null },
  ];

  await prisma.task.createMany({ data: rows });
  console.log(`Seeded 3 users and ${rows.length} tasks.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
