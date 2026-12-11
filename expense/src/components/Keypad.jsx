import React from 'react'
import { Button } from '@/components/ui/button'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '←']

const Keypad = ({ onDigit, onBackspace }) => {
  return (
    <div className="grid grid-cols-3 gap-2">
      {KEYS.map((key) => (
        <Button
          key={key}
          type="button"
          className="h-14 text-xl font-semibold bg-neutral-900 hover:bg-neutral-800 active:bg-white active:text-neutral-950 text-neutral-100 border border-neutral-800 transition-colors"
          onClick={() => (key === '←' ? onBackspace() : onDigit(key))}
        >
          {key}
        </Button>
      ))}
    </div>
  )
}

export default Keypad