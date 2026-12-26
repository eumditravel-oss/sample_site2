import { Link } from "wouter";
import { PageHero, Reveal, SiteFrame } from "@/components/SiteShell";
import { corporateNews } from "@/data/news";
import { company } from "@/config/company";
import { useArticleAnchor } from "@/hooks/useArticleAnchor";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ChevronDown } from "lucide-react";

export default function News() {
  usePageMeta("뉴스룸", "프로젝트 검토 자료와 문의 방법");
  const [openId, setOpenId, ready] = useArticleAnchor(corporateNews);

  return (
    <SiteFrame>
      <PageHero
        index="05"
        eyebrow="NEWSROOM"
        title="뉴스룸"
        description="(주)동성건설의 프로젝트 검토 자료와 문의 이용 방법을 안내합니다."
        image="/field-01.jpg"
      />
      <section className="s2-news-page">
        <header>
          <p>PROJECT GUIDES</p>
          <h2>프로젝트 안내</h2>
          <span>총 게시물 {corporateNews.length}건 · 프로젝트를 준비할 때 참고할 안내 자료입니다.</span>
        </header>

        <div className="s2-news-list">
          {corporateNews.map((article, index) => {
            const isOpen = openId === article.id;
            return (
              <Reveal key={article.id} className={`s2-news-article ${isOpen ? "is-open" : ""}`}>
                <div id={article.id} className="s2-news-article__head">
                  <div className="s2-news-article__meta">
                    <span className="s2-news-article__num">0{index + 1}</span>
                    <span className="s2-news-badge">{article.category}</span>
                    {article.date && <time dateTime={article.date}>{article.date}</time>}
                  </div>
                  <h3>
                    <button
                      type="button"
                      disabled={!ready}
                      aria-expanded={ready ? isOpen : undefined}
                      aria-controls={`news-panel-${article.id}`}
                      onClick={() => setOpenId(isOpen ? "" : article.id)}
                    >
                      <span>{article.title}</span>
                      <ChevronDown size={20} aria-hidden="true" />
                    </button>
                  </h3>
                  <p className="s2-news-article__summary">{article.summary}</p>
                </div>
                <div id={`news-panel-${article.id}`} className="s2-news-article__body" hidden={!isOpen}>
                  {article.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  <Link className="reading-link" href={"/news/" + article.slug} aria-label={article.title + " 본문과 확인 목록 보기"}>
                    본문과 확인 목록 보기 <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>
    </SiteFrame>
  );
}
