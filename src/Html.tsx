import React from 'react'

type HtmlProps = {
  children: React.ReactElement<{ title?: string }>
}

const Html = (props: HtmlProps) => {
  return (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="robots" content="noindex, nofollow, noarchive" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="description" content="Web app for read it later" />
        <link rel="alternate" href="https://github.com/ebith/atdym" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Atdym${props.children.props.title ? ': ' + props.children.props.title : ''}`}</title>
        <base target="_blank" />
        <link href="/style.css" rel="stylesheet" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <div className="container mx-auto py-10">
          <div id="app">{props.children}</div>
        </div>
        <template id="props" dangerouslySetInnerHTML={{ __html: JSON.stringify(props.children.props) }}></template>
        <script src="/client.js"></script>
      </body>
    </html>
  )
}

export default Html
