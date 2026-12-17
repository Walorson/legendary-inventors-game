import './App.css'
import InventionCard from './components/InventionCard'

function App() {
  return (
    <>
      <h1>LEGENDARY INVENTORS</h1>
      <p>Work in progress...</p>
      <InventionCard
            name="Ogień"
            
            requirements={[2,4,1,2]}
        />
    </>
  )
}

export default App