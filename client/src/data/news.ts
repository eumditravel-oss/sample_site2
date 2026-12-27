import { delivery } from "@/config/company";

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
      "토목과 건축처럼 두 분야가 겹친다면 각각의 발주 범위를 나눠 적습니다. 문의 메뉴에 표시되는 안내에 따라 전달 방법을 확인하세요.",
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
    checkTitle: "작성한 내용을 옮길 때 확인할 항목",
    checks: [
      "양식 아래에서 문의 초안을 복사하거나 개인 기기에 텍스트 파일로 저장합니다.",
      "긴 내용은 마지막 문장까지 옮겼는지 확인하고 첨부 자료를 따로 추가합니다.",
      "공용 기기에서는 파일 저장을 피하고 클립보드에 복사한 내용을 지웁니다.",
    ],
    related: { href: "/privacy", label: "개인정보 처리 안내" },
    category: "문의안내",
    title: delivery === "mail" ? "이메일 앱이 열리지 않을 때 문의 내용을 옮기는 방법" : "프로젝트 문의 내용을 확인하고 복사하는 방법",
    summary: "작성한 문의를 개인 기기로 옮기고 복사한 내용이 잘리지 않았는지 확인하는 방법과 주의할 점을 살펴보세요.",
    paragraphs: [
      "문의 화면에서 복사 버튼을 누르면 입력한 항목이 클립보드로 복사됩니다. 복사 권한이 차단된 경우 화면에 나타난 초안을 직접 선택해 복사하세요.",
      delivery === "preview" ? "검토용 시안에서는 실제로 문의할 수 없습니다. 예시로 작성한 초안을 확인해 보세요." : delivery === "inbox" ? "문의 접수 버튼을 누른 뒤 접수번호를 확인하세요. 내용을 복사하거나 저장하는 것만으로는 문의가 접수되지 않습니다." : "웹메일에서 새 편지를 열고 내용을 붙여넣으세요. 수신자 주소와 첨부 파일을 확인한 뒤 발송하세요.",
      "전송하기 전의 초안은 현재 탭의 메모리에만 유지됩니다. 새로고침하기 전에 필요한 내용을 먼저 옮겨 두세요.",
    ],
  },
];
