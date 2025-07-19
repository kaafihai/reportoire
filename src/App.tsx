import xml from '../test/data/basic.xml?raw';
import { parseJunit, aggregateField, FIELD_NAMES } from '../lib/parser'
function App() {
  const junit = parseJunit(xml);

  return (
    <>
      <header className='border-b py-2'>
        <div className='text-xs font-mono'>reportoire</div>
      </header>
      <main className='py-8'>
        <section className='grid grid-cols-4'>
          {FIELD_NAMES.map(n =>
            <div className='flex flex-col items-center justify-center'>
              <span className='font-bold text-2xl'>
                {junit[n] || aggregateField(junit.children, n)}
              </span>
              <span>
                {n}
              </span>
            </div>)}
        </section>
      </main>
    </>
  )
}

export default App
