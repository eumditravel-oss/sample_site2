import { FieldImage } from "@/components/FieldImage";
import { SiteFrame } from "@/components/SiteShell";
import { seoForPath } from "@/config/seo";
import { corporateNews } from "@/data/news";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ArrowRight, Link2, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";

export default function Reading() {
  const [location] = useLocation();
  const slug = location.split("/").filter(Boolean).pop();
  const post = corporateNews.find(item => item.slug === slug)!;
  const page = seoForPath(location)!;
  const [ready, setReady] = useState(false);
  const [copy, setCopy] = useState<"done" | "manual" | null>(null);
  usePageMeta(post.title, post.summary);
  useEffect(() => {
    setReady(true);
    setCopy(null);
  }, [slug]);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(page.url);
      setCopy("done");
    } catch {
      setCopy("manual");
    }
  }
  return (
    <SiteFrame>
      <article className="reading" aria-labelledby="reading-title">
        <nav aria-label="현재 위치">
          <Link href="/">홈</Link><span aria-hidden="true">/</span>
          <Link href="/news">뉴스룸</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{post.category}</span>
        </nav>
        <header>
          <div>
            <h1 id="reading-title">{post.title}</h1>
            <p>{post.summary}</p>
            {post.date && <time dateTime={post.date}>{post.date}</time>}
          </div>
          <FieldImage src={post.photo} alt="" loading="eager" sizes="(max-width: 680px) 92vw, 320px" />
        </header>
        <div className="reading-tools">
            <button type="button" disabled={!ready} onClick={copyLink}><Link2 size={17} aria-hidden="true" />링크 복사</button>
            <button type="button" disabled={!ready} onClick={() => window.print()}><Printer size={17} aria-hidden="true" />인쇄</button>
            <span role="status">
              {copy === "done" && "글 주소를 복사했습니다."}
              {copy === "manual" && "아래 주소를 직접 복사해 주세요."}
            </span>
            {copy === "manual" && <input aria-label="공유할 글 주소" readOnly value={page.url} onFocus={event => event.target.select()} />}
        </div>
        <div className="reading-body">
          {post.paragraphs.map(text => <p key={text}>{text}</p>)}
          <section>
            <h2>{post.checkTitle}</h2>
            <ol>
              {post.checks.map(text => <li key={text}>{text}</li>)}
            </ol>
          </section>
        </div>
        <nav className="reading-next" aria-label="관련 안내">
          <Link href={"/news#" + post.id}>뉴스룸 목록</Link>
          <Link href={post.related.href}>{post.related.label} <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link href="/contact">프로젝트 문의 작성 <ArrowRight size={16} aria-hidden="true" /></Link>
        </nav>
      </article>
    </SiteFrame>
  );
}
