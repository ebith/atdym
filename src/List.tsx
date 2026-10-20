import React, { useState } from 'react'
import { decode } from 'html-entities'

interface ListItem {
  id: number
  url: string
  title: string
  user: string
}

interface ListProps {
  list: ListItem[]
  mode?: string
}

const List = (props: ListProps) => {
  const [list, setList] = useState(props.list)

  const handleClick = async (id: ListItem['id'], user: ListItem['user']): Promise<void> => {
    if (props.mode === 'share') return
    await fetch('/remove', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id.toString(), user: user }),
    })
    setList(
      list.filter((v) => {
        return v.id !== id
      }),
    )
  }

  return (
    <ul className="menu w-full">
      {list.map((v) => {
        return (
          <li key={v.id} className="border-b">
            <a
              href={v.url}
              onClick={async () => {
                await handleClick(v.id, v.user)
              }}
              className="link link-primary hover:bg-stone-50 py-2 link-hover"
            >
              {decode(v.title) || v.url}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
export default List
