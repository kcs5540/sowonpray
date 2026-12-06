// 📿 [실시간 음력 및 사찰 주요 재일 D-Day 자동 계산 엔진]
export function getTodayLunarAndJaeil() {
  const now = new Date();
  
  // 기준점: 2026-10-31 = 음력 2026-09-22
  const baseSolar = new Date(2026, 9, 31).getTime();
  const baseLunarMonth = 9;
  const baseLunarDay = 22;
  const diffDays = Math.round((now.getTime() - baseSolar) / 86400000);

  let currentLunarDay = baseLunarDay + diffDays;
  let currentLunarMonth = baseLunarMonth;

  while (currentLunarDay > 30) {
    currentLunarDay -= 30;
    currentLunarMonth = (currentLunarMonth % 12) + 1;
  }
  while (currentLunarDay < 1) {
    currentLunarDay += 30;
    currentLunarMonth = currentLunarMonth === 1 ? 12 : currentLunarMonth - 1;
  }

  // 60갑자 일진 산출
  const GAN = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const JI = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  // 2026-10-31 = 정축(丁丑)일 (ganIdx: 3, jiIdx: 1)
  const baseGan = 3;
  const baseJi = 1;
  const ganIdx = ((baseGan + diffDays) % 10 + 10) % 10;
  const jiIdx = ((baseJi + diffDays) % 12 + 12) % 12;
  const iljinStr = `${GAN[ganIdx]}${JI[jiIdx]}`;

  // 주요 5대 재일 (음력 기준)
  // 초하루(1일), 약사재일(8일), 보름/미타재일(15일), 지장재일(18일), 관음재일(24일)
  const JAEIL_LIST = [
    { day: 1, name: '초하루법회' },
    { day: 8, name: '약사여래재일' },
    { day: 15, name: '보름 미타재일' },
    { day: 18, name: '지장재일' },
    { day: 24, name: '관음재일' },
  ];

  let nextJaeil = null;
  let minDaysLeft = 999;

  for (const j of JAEIL_LIST) {
    let diff = j.day - currentLunarDay;
    if (diff < 0) diff += 30; // 다음 달 해당 재일
    if (diff < minDaysLeft) {
      minDaysLeft = diff;
      nextJaeil = j;
    }
  }

  const jaeilBadge =
    minDaysLeft === 0
      ? `📿 오늘: ${nextJaeil.name}`
      : `📿 ${nextJaeil.name} D-${minDaysLeft}`;

  // 다가오는 주요 사찰 재일 D-Day 순 정렬
  const upcomingJaeils = JAEIL_LIST.map((j) => {
    let diff = j.day - currentLunarDay;
    let targetMonth = currentLunarMonth;
    if (diff < 0) {
      diff += 30;
      targetMonth = (currentLunarMonth % 12) + 1;
    }
    return {
      ...j,
      month: targetMonth,
      dateFormatted: `${targetMonth}-${j.day}일`,
      daysLeft: diff,
      isToday: diff === 0,
      ddayText: diff === 0 ? '오늘 봉행' : `D-${diff}`,
    };
  }).sort((a, b) => a.daysLeft - b.daysLeft);

  return {
    lunarText: `음력 ${currentLunarMonth}월 ${currentLunarDay}일 (${iljinStr})`,
    jaeilBadge,
    upcomingJaeils,
  };
}
