export type NewsArticle = {
  id: string;
  category: "운영안내" | "품질·안전" | "문의안내";
  title: string;
  date?: string; // Add YYYY-MM-DD only after publication is confirmed.
  summary: string;
  paragraphs: string[];
  slug: string;
  checkTitle: string;
  checks: [string, string, string];
  related: { href: string; label: string };
  photo: string;
};

export const corporateNews: NewsArticle[] = [
  {
    id: "website-renewal-guide",
    slug: "early-design",
    photo: "/field-01.jpg",
    checkTitle: "발주 범위를 정리하는 세 가지 질문",
    checks: [
      "사업지와 용도, 대략적인 규모 중 아직 결정되지 않은 것은 무엇인가요?",
      "검토할 도면은 어느 시점의 자료이고 이후 변경된 곳이 있나요?",
      "분야별로 누가 맡을지 정한 부분과 추가 협의할 부분은 어디인가요?",
    ],
    related: { href: "/business/architecture", label: "건축사업 검토 가이드" },
    category: "운영안내",
    title: "설계 초기 프로젝트를 문의하려면 무엇을 준비해야 하나요?",
    summary: "사업지 위치와 용도, 검토 중인 범위, 도면 작성 단계와 희망 일정을 한 장으로 정리하는 방법입니다.",
    paragraphs: [
      "시·군·구 단위의 위치, 계획 용도와 대략적인 규모, 착공 희망 시점을 먼저 적어 주세요. 확정되지 않은 수치는 예상치라고 표시합니다.",
      "현황도와 배치도, 설계도서가 있다면 도면의 작성일과 버전을 적어 주세요. 외부에 공유할 수 있는 자료인지 먼저 확인합니다.",
      "토목과 건축처럼 두 분야가 겹친다면 각각의 발주 범위를 나눠 적습니다. 문의 메뉴에서 작성한 초안은 이메일 앱이나 웹메일에서 직접 보내야 합니다.",
    ],
  },
  {
    id: "qhse-management-charter",
    slug: "drawing-records",
    photo: "/field-02.jpg",
    checkTitle: "파일 묶음마다 표시할 항목",
    checks: [
      "도면 번호, 검토할 버전과 마지막으로 변경한 날짜",
      "같은 위치를 가리키는 구역명과 층, 공정 이름",
      "사진 촬영 시점과 해당 위치에서 대조할 자재·기록",
    ],
    related: { href: "/quality", label: "품질관리 체계" },
    category: "품질·안전",
    title: "품질 검토에 쓰는 도면과 현장 기록 정리 방법",
    summary: "자재 규격, 설계 변경 사항, 공정별 확인 기록을 구분해 두면 같은 구역의 자료를 쉽게 대조할 수 있습니다.",
    paragraphs: [
      "도면 번호와 변경일, 구역·층·공정 이름을 기준으로 자료를 분류합니다. 이전 버전은 현재 검토본과 구분해 두세요.",
      "사진에는 촬영한 위치와 시점, 확인할 사항을 덧붙여 주세요. 자재 내역이나 검측 기록이 있다면 같은 구역 이름으로 표시하면 대조하기 쉽습니다.",
      "품질·안전 메뉴에서 공정별 확인 항목을 볼 수 있습니다. 실제 검측 범위는 해당 사업의 설계도서와 발주 조건에 맞춰 협의해야 합니다.",
    ],
  },
  {
    id: "privacy-and-inquiry-policy",
    slug: "webmail",
    photo: "/field-03.jpg",
    checkTitle: "웹메일로 옮길 때 빠뜨리기 쉬운 항목",
    checks: [
      "양식 아래에서 문의 초안을 복사하거나 개인 기기에 텍스트 파일로 저장합니다.",
      "긴 내용은 마지막 문장까지 옮겼는지 확인하고 첨부 자료를 따로 추가합니다.",
      "수신처를 확인한 뒤 발송하고, 보낸편지함에서 전송 여부를 확인합니다.",
    ],
    related: { href: "/privacy", label: "개인정보 처리 안내" },
    category: "문의안내",
    title: "이메일 앱이 열리지 않을 때 문의 내용을 옮기는 방법",
    summary: "문의 양식에서 내용을 복사해 웹메일에 붙여넣고 수신 주소와 첨부 자료를 확인한 뒤 직접 보내세요.",
    paragraphs: [
      "문의 화면에서 복사 버튼을 누르면 입력한 항목이 클립보드로 복사됩니다. 복사 권한이 차단된 경우 화면에 나타난 초안을 직접 선택해 복사하세요.",
      "웹메일에서 새 편지를 열고 내용을 붙여넣습니다. 확인한 수신자 주소와 필요한 첨부 파일을 추가한 후 발송하세요. 초안 작성이나 복사만으로는 접수되지 않습니다.",
      "웹사이트는 양식 내용을 서버나 브라우저 저장소에 저장하지 않습니다. 화면을 새로고침하기 전에 필요한 내용을 먼저 옮겨 두세요.",
    ],
  },
];
