import Footer, { type FooterProps } from './Footer'
import List, { type ListProps } from './List'

type AppProps = ListProps & FooterProps

const App = (props: AppProps) => {
  return (
    <>
      <List list={props.list} mode={props.mode} />
      <Footer
        mode={props.mode}
        title={props.title}
        user={props.user}
        search={props.search}
        origin={props.origin}
      />
    </>
  )
}

export default App
