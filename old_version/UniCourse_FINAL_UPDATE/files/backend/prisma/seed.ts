import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not configured");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const DAY = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY);

type CourseSpec = {
  title: string;
  description: string;
  coverImageUrl: string;
  passingScore: number;
  blocks: Array<{ title: string; content: string; imageUrl?: string }>;
  questions: Array<{ text: string; options: string[]; correct: number }>;
};

async function createCourse(organizationId: bigint, createdById: bigint, spec: CourseSpec) {
  const course = await prisma.course.create({
    data: {
      organizationId,
      createdById,
      title: spec.title,
      description: spec.description,
      coverImageUrl: spec.coverImageUrl,
      passingScore: spec.passingScore,
      status: "PUBLISHED",
    },
  });
  const blocks = [];
  for (let i = 0; i < spec.blocks.length; i++) {
    const b = spec.blocks[i];
    blocks.push(await prisma.courseBlock.create({ data: { courseId: course.id, title: b.title, content: b.content, imageUrl: b.imageUrl ?? null, position: i + 1 } }));
  }
  const test = await prisma.test.create({ data: { courseId: course.id } });
  const questions = [];
  for (let i = 0; i < spec.questions.length; i++) {
    const q = spec.questions[i];
    questions.push(await prisma.question.create({
      data: { testId: test.id, text: q.text, position: i + 1, options: { create: q.options.map((text, idx) => ({ text, isCorrect: idx === q.correct })) } },
      include: { options: true },
    }));
  }
  return { course, blocks, test, questions };
}

async function createCompletedAssignment(courseData: Awaited<ReturnType<typeof createCourse>>, userId: bigint, daysAgo = 2) {
  const completedAt = inDays(-daysAgo);
  const assignment = await prisma.courseAssignment.create({ data: { courseId: courseData.course.id, userId, status: "COMPLETED", completedAt, dueAt: inDays(7) } });
  for (const block of courseData.blocks) await prisma.blockProgress.create({ data: { assignmentId: assignment.id, blockId: block.id, completedAt } });
  const attempt = await prisma.testAttempt.create({ data: { assignmentId: assignment.id, testId: courseData.test.id, score: 100, status: "PASSED", completedAt } });
  for (const q of courseData.questions) {
    const correct = q.options.find(o => o.isCorrect)!;
    await prisma.attemptAnswer.create({ data: { attemptId: attempt.id, questionId: q.id, selectedOptionId: correct.id, isCorrect: true } });
  }
  return assignment;
}

async function main() {
  await prisma.attemptAnswer.deleteMany();
  await prisma.testAttempt.deleteMany();
  await prisma.blockProgress.deleteMany();
  await prisma.courseAssignment.deleteMany();
  await prisma.answerOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.test.deleteMany();
  await prisma.courseBlock.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const passwordHash = await bcrypt.hash("Demo123!", 12);
  const myaso = await prisma.organization.create({ data: { name: "МЯСОВСЕМ" } });
  const coffee = await prisma.organization.create({ data: { name: "ТВОЙКОФЕ" } });

  const myasoManagers = [
    ["Мария Власова", "manager@demo.local"],
    ["Алексей Орлов", "chef.manager@myasovsem.demo"],
    ["Екатерина Миронова", "training@myasovsem.demo"],
  ];
  const myasoEmployees = [
    ["Иван Иванов", "employee@demo.local"], ["Алина Крылова", "alina@myasovsem.demo"], ["Дмитрий Соколов", "dmitry@myasovsem.demo"],
    ["Полина Романова", "polina@myasovsem.demo"], ["Никита Волков", "nikita@myasovsem.demo"], ["София Морозова", "sofia@myasovsem.demo"],
    ["Максим Лебедев", "maxim@myasovsem.demo"], ["Дарья Кузнецова", "daria@myasovsem.demo"], ["Артём Фёдоров", "artem@myasovsem.demo"],
    ["Виктория Павлова", "vika@myasovsem.demo"], ["Илья Новиков", "ilya@myasovsem.demo"], ["Елена Белова", "elena@myasovsem.demo"],
  ];
  const coffeeManagers = [["Анна Смирнова", "manager@tvoykofe.demo"]];
  const coffeeEmployees = [
    ["Мария Петрова", "maria@tvoykofe.demo"], ["Кирилл Егоров", "kirill@tvoykofe.demo"], ["Ольга Макарова", "olga@tvoykofe.demo"],
    ["Роман Григорьев", "roman@tvoykofe.demo"], ["Лиза Захарова", "liza@tvoykofe.demo"],
  ];

  const myasoManagerRows = [];
  for (const [fullName, email] of myasoManagers) myasoManagerRows.push(await prisma.user.create({ data: { organizationId: myaso.id, fullName, email, passwordHash, role: "MANAGER" } }));
  const myasoEmployeeRows = [];
  for (const [fullName, email] of myasoEmployees) myasoEmployeeRows.push(await prisma.user.create({ data: { organizationId: myaso.id, fullName, email, passwordHash, role: "EMPLOYEE" } }));
  const coffeeManagerRows = [];
  for (const [fullName, email] of coffeeManagers) coffeeManagerRows.push(await prisma.user.create({ data: { organizationId: coffee.id, fullName, email, passwordHash, role: "MANAGER" } }));
  const coffeeEmployeeRows = [];
  for (const [fullName, email] of coffeeEmployees) coffeeEmployeeRows.push(await prisma.user.create({ data: { organizationId: coffee.id, fullName, email, passwordHash, role: "EMPLOYEE" } }));

  const steak = await createCourse(myaso.id, myasoManagerRows[0].id, {
    title: "Стейки: степени прожарки",
    description: "Базовый курс для официантов и кухни: температуры, внешний вид и корректное описание прожарки гостю.",
    coverImageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=85",
    passingScore: 80,
    blocks: [
      { title: "Rare", content: "Красная прохладная середина, выраженная корочка снаружи. Рекомендуем только гостям, которые осознанно выбирают слабую прожарку." },
      { title: "Medium Rare", content: "Тёплая красно-розовая середина и сочная текстура. Одна из базовых рекомендаций для стейков из мраморной говядины." },
      { title: "Medium", content: "Розовая середина, мясо остаётся сочным, но прогрето сильнее. Универсальный вариант для большинства гостей." },
      { title: "Well Done", content: "Полная прожарка без розовой середины. При подаче важно предупредить, что мясо будет плотнее и менее сочным." },
    ],
    questions: [
      { text: "Какая прожарка имеет тёплую красно-розовую середину?", options: ["Medium Rare", "Well Done", "Blue"], correct: 0 },
      { text: "Что важно сообщить гостю при заказе Well Done?", options: ["Мясо будет плотнее и менее сочным", "Стейк останется полностью сырым", "Его подают только холодным"], correct: 0 },
    ],
  });

  const plating = await createCourse(myaso.id, myasoManagerRows[1].id, {
    title: "Ресторанная подача мясных блюд",
    description: "Финальная проверка тарелки, соусы, гарнир и подача мясного блюда гостю без потери качества.",
    coverImageUrl: "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=1200&q=85",
    passingScore: 75,
    blocks: [
      { title: "Чистая тарелка", content: "Перед выносом проверяем край тарелки: никаких капель соуса, отпечатков и случайных крошек." },
      { title: "Положение мяса", content: "Главный продукт остаётся визуальным центром блюда. Гарнир и соус не должны полностью закрывать стейк." },
      { title: "Соус и гарнир", content: "Соус добавляем по стандарту блюда: рядом, под мясом или отдельно. Гарнир должен сохранять аккуратную форму." },
      { title: "Подача гостю", content: "Официант называет блюдо, уточняет заказанную прожарку и ставит тарелку так, чтобы основная часть композиции была обращена к гостю." },
    ],
    questions: [
      { text: "Что проверяется непосредственно перед выносом тарелки?", options: ["Чистота края тарелки", "Только вес блюда", "Музыка в зале", "Цвет меню"], correct: 0 },
      { text: "Что является визуальным центром мясного блюда?", options: ["Главный мясной продукт", "Салфетка", "Соусник", "Любой гарнир"], correct: 0 },
      { text: "Что официант уточняет при подаче стейка?", options: ["Заказанную прожарку", "Пароль от Wi‑Fi", "Возраст гостя"], correct: 0 },
    ],
  });

  const coffeeBasics = await createCourse(coffee.id, coffeeManagerRows[0].id, {
    title: "Кофейная карта: база",
    description: "Основные напитки ТВОЙКОФЕ: состав, объём и различия, которые нужно быстро объяснить гостю.",
    coverImageUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85",
    passingScore: 80,
    blocks: [
      { title: "Эспрессо", content: "Концентрированный кофейный напиток, который является основой большинства позиций кофейной карты." },
      { title: "Капучино", content: "Эспрессо, молоко и плотная молочная пена. Важно сохранить баланс кофе и молочной текстуры." },
      { title: "Латте", content: "Более молочный напиток с тонким слоем пены. Вкус кофе мягче, чем у капучино." },
      { title: "Флэт уайт", content: "Более насыщенный кофейный вкус за счёт двойной порции эспрессо и меньшего количества молока." },
    ],
    questions: [
      { text: "Какой напиток более молочный: латте или флэт уайт?", options: ["Латте", "Флэт уайт"], correct: 0 },
      { text: "Что является основой капучино?", options: ["Эспрессо", "Чёрный чай", "Сок"], correct: 0 },
      { text: "Почему флэт уайт ощущается насыщеннее?", options: ["Больше эспрессо и меньше молока", "В нём нет кофе", "Его всегда подают со льдом"], correct: 0 },
    ],
  });

  const coffeeService = await createCourse(coffee.id, coffeeManagerRows[0].id, {
    title: "Стандарты сервиса кофейни",
    description: "Короткий сценарий общения с гостем от приветствия до выдачи готового заказа.",
    coverImageUrl: "https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1200&q=85",
    passingScore: 75,
    blocks: [
      { title: "Приветствие", content: "Поздоровайтесь с гостем, установите зрительный контакт и дайте понять, что готовы принять заказ." },
      { title: "Уточнение", content: "Повторите заказ и уточните размер, тип молока и дополнительные пожелания." },
      { title: "Выдача", content: "Назовите напиток, поблагодарите гостя и убедитесь, что заказ выдан полностью." },
    ],
    questions: [
      { text: "Что нужно сделать после получения заказа?", options: ["Повторить и уточнить детали", "Сразу уйти", "Не подтверждать заказ"], correct: 0 },
      { text: "Что важно при выдаче?", options: ["Назвать напиток и проверить комплектность", "Поставить заказ молча"], correct: 0 },
    ],
  });

  // МЯСОВСЕМ: разные состояния для демонстрации.
  await createCompletedAssignment(steak, myasoEmployeeRows[0].id, 2);
  const overdue = await prisma.courseAssignment.create({ data: { courseId: steak.course.id, userId: myasoEmployeeRows[1].id, dueAt: inDays(-1), status: "IN_PROGRESS" } });
  await prisma.blockProgress.create({ data: { assignmentId: overdue.id, blockId: steak.blocks[0].id } });
  await prisma.courseAssignment.create({ data: { courseId: plating.course.id, userId: myasoEmployeeRows[0].id, dueAt: null } });
  await prisma.courseAssignment.create({ data: { courseId: plating.course.id, userId: myasoEmployeeRows[2].id, dueAt: inDays(5) } });
  for (let i = 3; i < myasoEmployeeRows.length; i++) {
    await prisma.courseAssignment.create({ data: { courseId: i % 2 ? steak.course.id : plating.course.id, userId: myasoEmployeeRows[i].id, dueAt: i % 3 === 0 ? null : inDays(7 + i) } });
  }

  // ТВОЙКОФЕ: отдельный контур данных.
  await createCompletedAssignment(coffeeBasics, coffeeEmployeeRows[0].id, 3);
  await prisma.courseAssignment.create({ data: { courseId: coffeeService.course.id, userId: coffeeEmployeeRows[0].id, dueAt: null } });
  for (let i = 1; i < coffeeEmployeeRows.length; i++) {
    await prisma.courseAssignment.create({ data: { courseId: i % 2 ? coffeeBasics.course.id : coffeeService.course.id, userId: coffeeEmployeeRows[i].id, dueAt: inDays(10) } });
  }

  console.log("Seed complete — final demo dataset");
  console.log("МЯСОВСЕМ manager: manager@demo.local / Demo123!");
  console.log("МЯСОВСЕМ employee: employee@demo.local / Demo123!");
  console.log("ТВОЙКОФЕ manager: manager@tvoykofe.demo / Demo123!");
  console.log("ТВОЙКОФЕ employee: maria@tvoykofe.demo / Demo123!");
}

main().finally(() => prisma.$disconnect());
