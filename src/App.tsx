import { useState } from 'react'
import xml from '../test/data/basic.xml?raw';
import { parseJunit } from '../lib/parser'
function App() {
  const junit = parseJunit(xml);
  
  return (
    <>
      <header className='border-b py-2'>
        <div className='text-xs font-mono'>reportoire</div>
      </header>
      <main className='py-4'>
        <section className='grid grid-cols-4'>

        </section>
      </main>
    </>
  )
}

export default App
