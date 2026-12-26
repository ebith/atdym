const temportaryStyleFix = { gridAutoFlow: 'column', margin: '0 1rem' }
export type FooterProps = { mode?: string; title?: string; user: string; search: string; origin: string }

const bookmarkletHref = (origin: string, user: string) =>
  `javascript:(()=>{const utterance=new SpeechSynthesisUtterance();utterance.lang="ja-JP";(async()=>{try{const response=await fetch("${origin}/add",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({user:"${user}",url:document.location.href,title:document.title||document.location.href})});utterance.text=response.status===200?"後で読むに追加しました":"後で読むに追加できませんでした"}catch(error){console.error(error);utterance.text="後で読むに追加できませんでした"}window.speechSynthesis.speak(utterance)})()})();`

const pageHref = (user: string, params: URLSearchParams) => {
  const query = params.toString()
  return `/${user}${query ? `?${query}` : ''}`
}

const Footer = (props: FooterProps) => {
  const shareParams = new URLSearchParams(props.search)
  if (props.mode !== 'share') {
    shareParams.append('mode', 'share')
  }
  const titledParams = new URLSearchParams(props.search)
  if (!props.title) {
    titledParams.append('title', '後で読む')
  }

  return (
    <>
      <div className="divider my-10"></div>
      <footer className="footer" style={temportaryStyleFix}>
        <div>
          <span className="footer-title">使い方</span>
          <a
            className="link link-hover"
            href={bookmarkletHref(props.origin, props.user)}
          >
            Bookmarklet
          </a>
          <a
            className="link link-hover"
            href={pageHref(props.user, shareParams)}
          >
            共有向けURL
          </a>
          <a
            className="link link-hover"
            href={pageHref(props.user, titledParams)}
          >
            タイトル付き
          </a>
          <a
            className="link link-hover"
            href="https://github.com/ebith/atdym/blob/main/README.md#%E4%BD%BF%E3%81%84%E6%96%B9"
          >
            具体例
          </a>
        </div>
        <div>
          <span className="footer-title">連絡先</span>
          <a className="link link-hover" href="https://github.com/ebith/atdym">
            GitHub
          </a>
          <a className="link link-hover" href="https://twitter.com/ebith">
            Twitter
          </a>
        </div>
      </footer>
    </>
  )
}

export default Footer
