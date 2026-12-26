import { guides } from "@/data/guides";
import { areas } from "@/data/areas";
import { SiteFrame, PageHero, SectionNav } from "@/components/SiteShell";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useInquiryDraft } from "@/context/InquiryDraft";
import { Link, useLocation } from "wouter";
import { ArrowRight } from "lucide-react";
import { projectArchive, projectType, type ProjectCategory } from "@/data/projects";

export default function WorkGuide() {
  const [location] = useLocation();
  const { setDraft } = useInquiryDraft();
  const slug = location.split("/").filter(Boolean).pop();
  const guide = guides.find(item => item.slug === slug)!;
  const item = areas.find(entry => entry.slug === slug)!;
  usePageMeta(guide.heading, guide.lead);
  const prepare = () =>
    setDraft(previous => ({
      ...previous,
      projectType: projectType[item.slug as ProjectCategory],
    }));
  return (
    <SiteFrame>
      <PageHero
        index={item.index}
        eyebrow={item.label}
        title={guide.heading}
        description="발주 범위와 검토 자료를 정리하는 프로젝트 가이드"
        image={item.image}
      />
      <SectionNav
        items={[
          { href: "/business", label: "사업영역 전체" },
          ...areas.map(area => ({ label: area.title, href: "/business/" + area.slug })),
        ]}
      />
      <article className="work-guide">
        <nav aria-label="현재 위치">
          <Link href="/">홈</Link> / <Link href="/business">사업영역</Link> /{" "}
          <span aria-current="page">{item.title}</span>
        </nav>
        <section>
          <p className="guide-label">사업 검토 · {item.index}</p>
          <h2 id={item.slug} tabIndex={-1} className="s2-section-target">
            어떤 자료가 있으면 검토하기 좋을까요?
          </h2>
          <p className="guide-lead">{guide.lead}</p>
          <ol>
            {guide.check.map((line, i) => (
              <li key={line}>
                <span aria-hidden="true">0{i + 1}</span>
                {line}
              </li>
            ))}
          </ol>
        </section>
        <section className="guide-example">
          <h2>문의 작성 예시</h2>
          <p>{guide.example}</p>
        </section>
        <section>
          <h2>공종별 검토 범위</h2>
          <ul>
            {item.scopes.map(line => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3>관련 시설과 검토 항목</h3>
          <dl>
            {projectArchive
              .filter(project => project.category === item.slug)
              .map(project => (
                <div key={project.id}>
                  <dt>{project.title}</dt>
                  <dd>{project.keyScope}</dd>
                </div>
              ))}
          </dl>
        </section>
        <section>
          <h2>자주 묻는 질문</h2>
          {guide.questions.map(([question, answer]) => (
            <div key={question} className="guide-answer">
              <h3>{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </section>
        <div className="guide-actions">
          <Link href="/contact" onClick={prepare}>
            이 분야로 문의 초안 작성 <ArrowRight size={17} />
          </Link>
          <Link href="/projects">
            프로젝트 유형별 검토 항목 <ArrowRight size={17} />
          </Link>
        </div>
        <nav aria-label="다른 분야 준비 자료" className="guide-related">
          {guides
            .filter(entry => entry.slug !== slug)
            .map(entry => (
              <Link href={"/business/" + entry.slug} key={entry.slug}>
                {entry.heading}
                <ArrowRight size={17} />
              </Link>
            ))}
        </nav>
      </article>
    </SiteFrame>
  );
}
