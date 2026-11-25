import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { Spinner } from './Spinner'
import { Skeleton } from './Skeleton'
import { Toaster } from './Toaster'
import { Checkbox } from './Checkbox'
import { RadioGroup, RadioGroupItem } from './RadioGroup'
import { Switch } from './Switch'
import { FilterBar } from './FilterBar'
import { DialogSubmitFooter } from './DialogSubmitFooter'
import { BrandLoaderScreen } from './BrandLoaderScreen'
import { BrandLoaderOverlay } from './BrandLoaderOverlay'
import { Avatar, AvatarFallback, AvatarImage } from './Avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './Breadcrumb'
import { MapLoadingIndicator } from './MapLoadingIndicator'
import { Textarea } from './Textarea'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './Tooltip'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { ScrollArea, ScrollBar } from './ScrollArea'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './Collapsible'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './Dialog'
import { Sheet, SheetContent, SheetTrigger } from './Sheet'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './DropdownMenu'

describe('Toaster', () => {
  it('mounts the notification region', () => {
    const { container } = render(<Toaster />)
    expect(container.querySelector('section, ol, [aria-label]')).toBeTruthy()
  })
})

describe('Spinner', () => {
  it('renders an accessible status indicator with a default label', () => {
    render(<Spinner />)
    expect(screen.getByRole('status')).toHaveAccessibleName('Loading...')
  })

  it('applies a custom label and size', () => {
    render(<Spinner label="Fetching" size={32} />)
    const spinner = screen.getByRole('status')
    expect(spinner).toHaveAccessibleName('Fetching')
    expect(spinner.firstElementChild).toHaveAttribute('width', '32')
  })
})

describe('Skeleton', () => {
  it('renders an accessible loading placeholder and merges classes', () => {
    render(<Skeleton className="h-4 w-24" data-testid="skeleton" />)
    const skeleton = screen.getByTestId('skeleton')
    expect(skeleton).toHaveAccessibleName('Loading...')
    expect(skeleton).toHaveClass('animate-pulse', 'h-4', 'w-24')
  })
})

describe('Avatar', () => {
  it('shows the fallback when the image cannot load (jsdom never loads images)', () => {
    render(
      <Avatar>
        <AvatarImage src="https://example.test/user.png" alt="User avatar" />
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>,
    )
    expect(screen.getByText('AB')).toBeInTheDocument()
  })
})

describe('Breadcrumb', () => {
  it('renders a labelled nav with links, separators, and a current page', () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/home">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <button type="button">Devices</button>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Cameras</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    )

    expect(screen.getByRole('navigation', { name: 'breadcrumb' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home')
    // asChild renders the child element itself instead of an anchor
    expect(screen.getByRole('button', { name: 'Devices' })).toBeInTheDocument()
    expect(screen.getByText('Cameras')).toHaveAttribute('aria-current', 'page')
  })
})

describe('MapLoadingIndicator', () => {
  it('renders an accessible loading status over the brand loader', () => {
    renderWithProviders(<MapLoadingIndicator mode="dark" />)
    expect(screen.getByRole('status')).toHaveAccessibleName('Loading...')
  })
})

describe('Textarea', () => {
  it('accepts typed input', async () => {
    const user = userEvent.setup()
    render(<Textarea placeholder="Enter notes..." />)
    const textarea = screen.getByPlaceholderText('Enter notes...')

    await user.type(textarea, 'hello')

    expect(textarea).toHaveValue('hello')
    expect(textarea).not.toHaveAttribute('aria-invalid')
  })

  it('marks itself invalid for assistive tech when invalid', () => {
    render(<Textarea placeholder="Enter notes..." invalid />)
    expect(screen.getByPlaceholderText('Enter notes...')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('Tooltip', () => {
  it('renders its content when open', () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>Hover me</TooltipTrigger>
          <TooltipContent>Helpful tip</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )
    // Radix renders the visible tooltip plus a visually-hidden aria copy.
    expect(screen.getAllByText('Helpful tip').length).toBeGreaterThan(0)
  })
})

describe('Popover', () => {
  it('opens on trigger click and shows its content', async () => {
    const user = userEvent.setup()
    render(
      <Popover>
        <PopoverTrigger>Open popover</PopoverTrigger>
        <PopoverContent>Popover body</PopoverContent>
      </Popover>,
    )

    await user.click(screen.getByRole('button', { name: 'Open popover' }))

    expect(await screen.findByText('Popover body')).toBeInTheDocument()
  })
})

describe('ScrollArea', () => {
  it('renders children inside the viewport with both scrollbars mountable', () => {
    render(
      <ScrollArea data-testid="scroll-area">
        <div>Scrollable content</div>
        <ScrollBar orientation="horizontal" forceMount />
      </ScrollArea>,
    )
    expect(screen.getByText('Scrollable content')).toBeInTheDocument()
    expect(screen.getByTestId('scroll-area')).toBeInTheDocument()
  })
})

describe('Collapsible', () => {
  it('toggles its content open and closed via the trigger', async () => {
    const user = userEvent.setup()
    render(
      <Collapsible>
        <CollapsibleTrigger>Toggle section</CollapsibleTrigger>
        <CollapsibleContent>Hidden details</CollapsibleContent>
      </Collapsible>,
    )

    expect(screen.queryByText('Hidden details')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Toggle section' }))
    expect(screen.getByText('Hidden details')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Toggle section' }))
    expect(screen.queryByText('Hidden details')).not.toBeInTheDocument()
  })
})

describe('Dialog', () => {
  it('opens from its trigger, renders all sections, and closes again', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm action</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose>Cancel</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open dialog' }))
    const dialog = await screen.findByRole('dialog', { name: 'Confirm action' })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('Sheet', () => {
  it('opens as a drawer from its trigger and closes via the X button', async () => {
    const user = userEvent.setup()
    render(
      <Sheet>
        <SheetTrigger>Open menu</SheetTrigger>
        <SheetContent aria-describedby={undefined}>
          <h2>Drawer content</h2>
        </SheetContent>
      </Sheet>,
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(await screen.findByText('Drawer content')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByText('Drawer content')).not.toBeInTheDocument()
  })
})

describe('DropdownMenu', () => {
  it('opens from its trigger and fires onSelect for a plain item', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel inset>Section</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem inset onSelect={onSelect}>
              Edit
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    )

    await user.click(screen.getByRole('button', { name: 'Actions' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('renders checkbox, radio, and submenu items when forced open', () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>Options</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuCheckboxItem checked>Show archived</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="asc">
            <DropdownMenuRadioItem value="asc">Ascending</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="desc">Descending</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSub open>
            <DropdownMenuSubTrigger inset>More tools</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Export</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    )

    expect(screen.getByRole('menuitemcheckbox', { name: 'Show archived' })).toBeChecked()
    expect(screen.getByRole('menuitemradio', { name: 'Ascending' })).toBeChecked()
    expect(screen.getByRole('menuitemradio', { name: 'Descending' })).not.toBeChecked()
    expect(screen.getByText('More tools')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Export' })).toBeInTheDocument()
  })
})

describe('Checkbox', () => {
  it('reports the toggled state via onCheckedChange', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    render(<Checkbox checked={false} onCheckedChange={onCheckedChange} aria-label="Select row" />)

    await user.click(screen.getByRole('checkbox', { name: 'Select row' }))

    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('reflects the checked prop', () => {
    render(<Checkbox checked onCheckedChange={() => {}} aria-label="Select row" />)
    expect(screen.getByRole('checkbox', { name: 'Select row' })).toBeChecked()
  })
})

describe('Switch', () => {
  it('reports the toggled state via onCheckedChange', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    render(<Switch checked={false} onCheckedChange={onCheckedChange} aria-label="Enable feature" />)

    await user.click(screen.getByRole('switch', { name: 'Enable feature' }))

    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('reflects the checked prop via aria-checked', () => {
    render(<Switch checked onCheckedChange={() => {}} aria-label="Enable feature" />)
    expect(screen.getByRole('switch', { name: 'Enable feature' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })
})

describe('RadioGroup', () => {
  it('reports the selected value via onValueChange and marks it checked', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <RadioGroup name="plan" value="basic" onValueChange={onValueChange} aria-label="Plan">
        <RadioGroupItem value="basic" id="plan-basic">
          Basic
        </RadioGroupItem>
        <RadioGroupItem value="pro" id="plan-pro">
          Pro
        </RadioGroupItem>
      </RadioGroup>,
    )

    expect(screen.getByRole('radio', { name: 'Basic' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Pro' })).not.toBeChecked()

    await user.click(screen.getByRole('radio', { name: 'Pro' }))

    expect(onValueChange).toHaveBeenCalledWith('pro')
  })

  it('throws when RadioGroupItem is rendered outside a RadioGroup', () => {
    // Swallow the expected console.error React logs for the thrown render error.
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() =>
      render(
        <RadioGroupItem value="basic" id="plan-basic">
          Basic
        </RadioGroupItem>,
      ),
    ).toThrow('RadioGroupItem must be rendered inside a RadioGroup')

    consoleErrorSpy.mockRestore()
  })
})

describe('FilterBar', () => {
  it('renders its children inside a card', () => {
    render(
      <FilterBar>
        <span>City filter</span>
      </FilterBar>,
    )
    expect(screen.getByText('City filter')).toBeInTheDocument()
  })
})

describe('DialogSubmitFooter', () => {
  it('shows the error message and disables submit while saving', () => {
    render(
      <DialogSubmitFooter
        submitError
        errorMessage="Could not save."
        isSaving
        submitLabel="Save"
        onCancel={() => {}}
      />,
    )
    expect(screen.getByText('Could not save.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
  })

  it('renders errorDetail as a second line below the curated errorMessage', () => {
    render(
      <DialogSubmitFooter
        submitError
        errorMessage="Could not save."
        errorDetail="A record with this code already exists."
        isSaving={false}
        submitLabel="Save"
        onCancel={() => {}}
      />,
    )
    const banner = screen.getByText(/could not save/i)
    expect(banner).toHaveTextContent('Could not save.')
    expect(banner).toHaveTextContent('A record with this code already exists.')
  })

  it('calls onCancel when Cancel is clicked', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(
      <DialogSubmitFooter
        submitError={false}
        errorMessage=""
        isSaving={false}
        submitLabel="Save"
        onCancel={onCancel}
      />,
    )

    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('BrandLoaderScreen', () => {
  it('renders an accessible full-surface loading region', () => {
    render(<BrandLoaderScreen mode="dark" />)
    expect(screen.getByRole('status')).toHaveAccessibleName('Loading...')
  })
})

describe('BrandLoaderOverlay', () => {
  it('renders an accessible overlay loading region', () => {
    render(<BrandLoaderOverlay mode="light" />)
    expect(screen.getByRole('status')).toHaveAccessibleName('Loading...')
  })
})
