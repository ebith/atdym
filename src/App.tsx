import React from 'react'
import Footer from './Footer'
import List from './List'

const App = (props: React.ComponentProps<typeof List> & React.ComponentProps<typeof Footer>) => {
  return (
    <>
      <List {...props} />
      <Footer {...props} />
    </>
  )
}

export default App
