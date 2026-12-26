import Footer, { type FooterProps } from './Footer'
import List, { type ListProps } from './List'

type AppProps = ListProps & FooterProps

const App = (props: AppProps) => {
  return (
    <>
      <List list={props.list} />
      <Footer user={props.user} origin={props.origin} />
    </>
  )
}

export default App
