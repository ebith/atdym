import Footer, { type FooterProps } from './Footer'
import List, { type ListProps } from './List'

type AppProps = ListProps & FooterProps

const App = (props: AppProps) => {
  return (
    <>
      <List {...props} />
      <Footer {...props} />
    </>
  )
}

export default App
