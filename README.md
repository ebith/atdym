# Atdym

## 使い方

### [tridactyl](https://github.com/tridactyl/tridactyl)
```javascript
;(async () => {
  const title = document.getSelection().toString() || document.title || document.location.href
  try {
    const response = await fetch('https://atdym.feelmy.net/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: 'ユーザID',
        url: document.location.href,
        title,
      }),
    })
    if (response.status === 200) {
      fillcmdline_nofocus(`Added: ${title}`)
    } else {
      fillcmdline_nofocus('Request failed')
    }
  } catch (error) {
    fillcmdline_nofocus(`Request failed: ${error}`)
  }
})()
```

## メモ 
### Local development
```sh
pnpm install
pnpm wrangler d1 execute atdym --local --file ./data/createTable.sql
pnpm wrangler d1 execute atdym --local --file ./data/createIndex.sql
pnpm wrangler d1 execute atdym --local --file ./data/insertData.sql
pnpm dev
```
open http://localhost:8787/00000000-0000-4000-8000-000000000000

### Deploy
初回はD1データベースの作成とスキーマ投入を行う。

```sh
pnpm wrangler d1 create atdym
pnpm wrangler d1 execute atdym --remote --file ./data/createTable.sql
pnpm wrangler d1 execute atdym --remote --file ./data/createIndex.sql
```

以降はGitHubにプッシュすると、ビルドとデプロイが自動で走る。

- RSS出力モードがあっても良いかもしれない
- iOSはユーザの操作無しに読み上げが機能しないのでBookmarkletが動作したかわからない
  - ショートカット.appでHTTP POSTする手が使える
