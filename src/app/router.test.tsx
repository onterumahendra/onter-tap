import { render, screen } from '@testing-library/react'
import { RouterProvider } from 'react-router'
import { expect, it } from 'vitest'
import { createAppRouter } from './router'

it('renders the Home heading at the root hash route', async () => {
  window.location.hash = '#/'
  render(<RouterProvider router={createAppRouter()} />)
  expect(await screen.findByRole('heading', { name: 'Onter Tap' })).toBeTruthy()
  expect(screen.getByRole('img', { name: 'Onter Tap' })).toBeTruthy()
})
