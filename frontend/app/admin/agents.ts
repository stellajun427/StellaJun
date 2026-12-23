export type Agent = { name?: string; role: string; duty: string; href?: string };
export type Team = { team: string; agents: Agent[] };

// 내 팀. 사무실에서는 큰 행성 하나로 보이고, 클릭하면 팀원 위성이 나타납니다.
export const MY_TEAM = "4팀";

// 임시 에이전트 목록입니다. 캐릭터 이미지와 실제 에이전트 연결은 나중에 추가합니다.
export const TEAMS: Team[] = [
  {
    team: MY_TEAM,
    agents: [
      { name: "김현기", role: "별자리 운세", duty: "별자리 운세 담당 에이전트" },
      { name: "최승권", role: "궁합", duty: "궁합 담당 에이전트" },
      { name: "김준원", role: "꿈해몽", duty: "꿈해몽 담당 에이전트" },
      { name: "국경민", role: "성격 유형 검사", duty: "성격 유형 검사 담당 에이전트" },
    ],
  },
  { team: "안내", agents: [{ role: "리셉셔니스트", duty: "방문자 응대 · 업무 배정" }] },
  {
    team: "기획",
    agents: [
      { role: "프로젝트 매니저", duty: "작업 분배 · 진행 관리" },
      { role: "리서처", duty: "자료 조사 · 요약" },
    ],
  },
  {
    team: "개발",
    agents: [
      { role: "프론트엔드 개발자", duty: "화면 구현" },
      { role: "백엔드 개발자", duty: "API · 데이터 처리" },
      { role: "QA 엔지니어", duty: "테스트 · 검증" },
    ],
  },
  { team: "데이터", agents: [{ role: "데이터 분석가", duty: "분석 · 시각화" }] },
  { team: "상담", agents: [{ role: "사주 상담사", duty: "사주 풀이 · 페르소나 관리", href: "/admin/saju" }] },
  { team: "운영", agents: [{ role: "메일 관리자", duty: "메일 목록 확인 · 메일 쓰기", href: "/admin/mail" }] },
];

