export const status = {
  correct: '两题均正确',
  weak: '两题均错',
  mixed: '表现不稳',
  unknown: '证据不足',
  untested: '未测',
};

export function studyOrder(subject, goal = subject.goal) {
  const ordered = new Set();
  const visiting = new Set();
  function visit(id) {
    if (!Object.hasOwn(subject.skills, id)) throw new Error('找不到知识点 ' + id);
    if (ordered.has(id)) return;
    if (visiting.has(id)) throw new Error('先修关系存在循环');
    visiting.add(id);
    subject.skills[id].requires.forEach(visit);
    visiting.delete(id);
    ordered.add(id);
  }
  visit(goal);
  return [...ordered];
}

export function createAssessment(subject, goal = subject.goal, options = {}) {
  const targets = [...new Set(options.targets ?? [goal])];
  const order = [...new Set(targets.flatMap(id => studyOrder(subject, id)))];
  const pending = targets.slice();
  const limit = options.limit ?? Infinity;
  const results = new Map();
  const records = [];
  let attempts = [];

  function next() {
    const id = pending[0];
    if (id === undefined || records.length >= limit) return null;
    const skill = subject.skills[id];
    const [prompt, , details] = skill.items[attempts.length];
    return { id, name: skill.name, index: attempts.length + 1, count: skill.items.length,
      prompt, questionId: details?.id, choices: details?.choices, isGoal: targets.includes(id) };
  }

  function submit(value, manual) {
    const current = next();
    if (!current) throw new Error('本轮诊断已完成');
    const accepted = current.choices
      ? current.choices.some((choice) => choice.key === value)
      : Number.isFinite(value);
    if (value !== null && !accepted) throw new Error('答案格式无效');
    const skill = subject.skills[current.id];
    const [, answer, details] = skill.items[attempts.length];
    const correct = typeof manual === 'boolean' ? manual : value === null ? null : value === answer;
    records.push({ ...current, value, answer, correct, manual, explanation: details?.explanation });
    attempts.push(correct);
    if (attempts.length < skill.items.length) return;
    const outcome = attempts.includes(null) ? status.unknown
      : attempts.every(Boolean) ? status.correct
      : attempts.every((result) => !result) ? status.weak : status.mixed;
    results.set(current.id, outcome);
    pending.shift();
    attempts = [];
    if (outcome === status.weak) {
      for (const id of skill.requires.slice().reverse()) {
        if (!results.has(id) && !pending.includes(id)) pending.unshift(id);
      }
    }
  }

  function report() {
    const earliestGaps = order.filter((id) => results.get(id) === status.weak &&
      !subject.skills[id].outside?.length &&
      subject.skills[id].requires.every((parent) => results.get(parent) === status.correct));
    return { order: order.slice(), results: new Map(results), earliestGaps,
      records: records.map((record) => ({ ...record })), finished: next() === null,
      limitReached: records.length >= limit && pending.length > 0 };
  }

  return { next, submit, report };
}
