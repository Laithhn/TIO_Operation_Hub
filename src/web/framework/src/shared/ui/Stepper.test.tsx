import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Stepper } from './Stepper'

const pipeline = ['draft', 'review', 'approved'] as const
const labelFor = (step: string) => step.charAt(0).toUpperCase() + step.slice(1)

describe('Stepper', () => {
  it('renders a checkmark for every step before the current one', () => {
    const { container } = render(
      <Stepper pipeline={pipeline} current="review" labelFor={labelFor} />,
    )

    // 1 checkmark (draft, done) + 2 step-number digits (review = active "2", approved = upcoming "3")
    expect(container.querySelectorAll('svg')).toHaveLength(1)
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('renders every step upcoming when current matches nothing in the pipeline', () => {
    const { container } = render(<Stepper pipeline={pipeline} current={null} labelFor={labelFor} />)

    expect(container.querySelectorAll('svg')).toHaveLength(0)
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('matches the current step case-insensitively', () => {
    const { container } = render(
      <Stepper pipeline={pipeline} current="APPROVED" labelFor={labelFor} />,
    )

    // Both draft and review are now done (before the case-insensitively-matched "approved").
    expect(container.querySelectorAll('svg')).toHaveLength(2)
  })

  it('renders every step label via labelFor', () => {
    render(<Stepper pipeline={pipeline} current="draft" labelFor={labelFor} />)

    expect(screen.getByText('Draft')).toBeInTheDocument()
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByText('Approved')).toBeInTheDocument()
  })
})
