import xml from '../test/data/basic.xml?raw';
import { parseJunit, aggregateField, FIELD_NAMES } from '../lib/parser'

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const data: { name: string, passed: number, failed: number, skipped: number }[] = [
  {
    name: 'Build 1',
    passed: 4000,
    failed: 2400,
    skipped: 2400,
  },
  {
    name: 'Build 2',
    passed: 3000,
    failed: 1398,
    skipped: 2210,
  },
  {
    name: 'Build 3',
    passed: 2000,
    failed: 9800,
    skipped: 2290,
  },
  {
    name: 'Build 4',
    passed: 2780,
    failed: 3908,
    skipped: 2000,
  },
  {
    name: 'Build 5',
    passed: 1890,
    failed: 4800,
    skipped: 2181,
  },
  {
    name: 'Build 6',
    passed: 2390,
    failed: 3800,
    skipped: 2500,
  },
  {
    name: 'Build 7',
    passed: 3490,
    failed: 4300,
    skipped: 2100,
  },
];

export function App() {
  const junit = parseJunit(xml);

  return (
    <>
      <header className='border-b py-2'>
        <div className='text-xs font-mono'>reportoire</div>
      </header>
      <main className='py-8'>
        <section className='grid grid-cols-4 gap-8'>
          {FIELD_NAMES.map(n =>
            <div className='flex flex-col items-center justify-center'>
              <span className='font-bold text-2xl'>
                {junit[n] || aggregateField(junit.children, n)}
              </span>
              <span>
                {n}
              </span>
            </div>)}
          <div className='border border-slate-400 p-4 bg-slate-700 col-span-2'>
            <ResponsiveContainer width="100%" height={500}>
              <AreaChart height={500} width={500} data={data} syncId='testcases' >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Area type="step" dataKey="passed" stackId="1" stroke='inherit' fill='inherit' className='stroke-emerald-300 fill-emerald-300' />
                <Area type="step" dataKey="failed" stackId="1" stroke='inherit' fill='inherit' className='stroke-red-300 fill-red-300' />
                <Area type="step" dataKey="skipped" stackId="1" stroke='inherit' fill='inherit' className='stroke-gray-300 fill-gray-300' />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className='border border-slate-400 p-4 bg-slate-700 col-span-2'>
            <ResponsiveContainer width="100%" height={500}>
              <AreaChart height={500} width={500} data={data} syncId='testcases' >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Area type="step" dataKey="failed" stackId="1" stroke='inherit' fill='inherit' className='stroke-red-300 fill-red-300' />
              </AreaChart>
            </ResponsiveContainer>
          </div>


        </section>
      </main>
    </>
  )
}
