export const catalog = {
  math: {
    name: '数学',
    unit: '比例与单价',
    goal: 'proportion',
    skills: {
      proportion: {
        name: '根据单价列比例',
        requires: ['unit-price'],
        items: [
          ['同样的笔记本，3 本共 18 元。7 本多少钱？', 42],
          ['同样的胶带，5 卷共 35 元。9 卷多少钱？', 63],
        ],
        review: '先算一份多少钱，再用份数乘以单价。换一组数字独立复测。',
      },
      'unit-price': {
        name: '用除法求单价',
        requires: [],
        items: [
          ['4 个同价杯子共 28 元。每个多少钱？', 7],
          ['6 支同价画笔共 54 元。每支多少钱？', 9],
        ],
        review: '用总价除以件数，再用乘法回验。',
      },
    },
  },
  physics: {
    name: '物理',
    unit: '密度与排水',
    goal: 'density',
    skills: {
      density: {
        name: '用质量和体积计算密度',
        requires: ['volume-difference'],
        items: [
          ['物体质量为 72 g，浸没前后量筒读数分别为 31 mL、55 mL。密度是多少 g/cm³？', 3],
          ['物体质量为 84 g，浸没前后量筒读数分别为 47 mL、68 mL。密度是多少 g/cm³？', 4],
        ],
        review: '先用排水差得到体积，再用质量除以体积，核对单位。',
      },
      'volume-difference': {
        name: '读出排水体积',
        requires: [],
        items: [
          ['浸没物体前量筒读数为 42 mL，浸没后为 59 mL。物体体积是多少 cm³？', 17],
          ['浸没物体前量筒读数为 35 mL，浸没后为 61 mL。物体体积是多少 cm³？', 26],
        ],
        review: '用末读数减初读数，确认物体完全浸没。1 mL 等于 1 cm³。',
      },
    },
  },
};
