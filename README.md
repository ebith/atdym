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
        user: 'ユーザーID',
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
pnpm dev
```

### Deploy

```sh
pnpm wrangler d1 create atdym
pnpm wrangler d1 execute atdym --remote --file ./data/createTable.sql
pnpm wrangler d1 execute atdym --remote --file ./data/createIndex.sql
pnpm build
pnpm wrangler deploy
```

- iOSはユーザの操作無しに読み上げが機能しないのでBookmarkletが動作したかわからない
  - ショートカット.appでHTTP POSTする手が使える
