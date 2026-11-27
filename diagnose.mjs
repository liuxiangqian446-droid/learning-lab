import { createInterface } from 'node:readline';
import { catalog } from './catalog.mjs';
import { createAssessment } from './assessment.mjs';

async function assess(subject, readAnswer) {
  const assessment = createAssessment(subject);
  let item;
  while ((item = assessment.next())) {
    const input = (await readAnswer(item.prompt)).trim();
    const number = Number(input);
    assessment.submit(!input || input.toLowerCase() === 's' || !Number.isFinite(number) ? null : number);
  }
  return assessment.report();
}

function printReport(subject, { results, earliestGaps }) {
  console.log('\n' + subject.name + '诊断小结');
  for (const [id, skill] of Object.entries(subject.skills)) {
    console.log('  ' + skill.name + ' · ' + (results.get(id) ?? '未测'));
  }
  if (earliestGaps.length) {
    for (const id of earliestGaps) {
      console.log('建议先补 ' + subject.skills[id].name + '。' + subject.skills[id].review);
    }
  } else if ([...results.values()].some((status) => status !== '两题均正确')) {
    console.log('本轮还不足以定位更早的薄弱点。建议先完成缺失题目或用一道变式题复测。');
  } else {
    console.log('本轮目标题通过。结果只覆盖本次实测题目。');
  }
}

const [subjectId, mode] = process.argv.slice(2);
const subject = catalog[subjectId];
if (!subject || (mode !== undefined && mode !== '--demo')) {
  console.error('用法：node diagnose.mjs math|physics [--demo]');
  process.exitCode = 1;
} else if (mode === '--demo') {
  printReport(subject, await assess(subject, async (prompt) => {
    console.log(prompt + ' [模拟作答 0]');
    return '0';
  }));
} else {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const lines = rl[Symbol.asyncIterator]();
  console.log(subject.name + '模拟诊断。输入数字，输入 s 跳过。');
  try {
    printReport(subject, await assess(subject, async (prompt) => {
      process.stdout.write(prompt + '\n> ');
      const line = await lines.next();
      return line.done ? '' : line.value;
    }));
  } finally {
    rl.close();
  }
}
