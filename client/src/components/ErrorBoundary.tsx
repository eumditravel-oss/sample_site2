import { Component, type ReactNode } from "react";

export default class ErrorBoundary extends Component<{children: ReactNode}, {failed:boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="site-retry" role="alert">
        <h1>화면을 불러오지 못했습니다.</h1>
        <p>연결을 확인하고 다시 시도해 주세요. 새로고침하면 작성 중인 내용은 사라집니다.</p>
        <button type="button" onClick={() => window.location.reload()}>다시 불러오기</button>
        <a href={import.meta.env.BASE_URL}>홈으로 이동</a>
      </main>
    );
  }
}
