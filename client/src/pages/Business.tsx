import { PageHero, Reveal, SectionNav, SiteFrame } from "@/components/SiteShell";
import { usePageMeta } from "@/hooks/usePageMeta";
import { FieldImage } from "@/components/FieldImage";
import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";

import { areas } from "@/data/areas";

export default function Business() {
  usePageMeta("사업영역", "토목·건축·외부 인프라를 하나의 실행 체계로 연결하는 (주)동성건설의 핵심 사업영역");
  return (
    <SiteFrame>
      <PageHero
        index="02"
        eyebrow="BUSINESS"
        title="사업영역"
        description="분리된 공정이 아닌 하나의 통합 프로젝트로 현장의 시작과 완성을 책임집니다."
        image="/field-02.jpg"
      />
      <SectionNav items={areas.map((area) => ({ label: area.title, href: `/business/${area.slug}#${area.slug}` }))} />
      <section className="s2-business-page">
        <header>
          <p>CORE BUSINESS DIVISIONS</p>
          <h2>
            공간과 도시를 이루는
            <br />세 가지 핵심 실행 부문
          </h2>
          <span>발주 목적과 대지 여건에 맞춰 단독 공종 수행부터 토목·건축·외부시설 통합 도급까지 유연하게 대응합니다.</span>
        </header>
        {areas.map((area) => (
          <article className="s2-business-landing" key={area.slug}>
            <figure>
              <FieldImage src={area.image} alt={`${area.title} 사업부문 대표 현장 이미지`} loading="lazy" decoding="async" />
              <span>{area.index}</span>
            </figure>
            <Reveal>
              <p>{area.label}</p>
              <h3 id={area.slug} className="s2-section-target" tabIndex={-1}>
                {area.title}
              </h3>
              <strong>{area.copy}</strong>
              <ul>
                {area.scopes.map((scope) => (
                  <li key={scope}>{scope}</li>
                ))}
              </ul>
              <div className="s2-business-landing__standard">
                <span>중점 관리 기준</span>
                <p>{area.standards}</p>
              </div>
              <Link href={"/business/" + area.slug}>
                {area.title} 공사 범위와 문의 준비 자료 <ArrowUpRight />
              </Link>
            </Reveal>
          </article>
        ))}
      </section>
    </SiteFrame>
  );
}
